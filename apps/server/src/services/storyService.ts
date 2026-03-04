import OpenAI from 'openai';
import { db } from '../db';
import { stories, storyJobs } from '../db/schema';
import { eq } from 'drizzle-orm';
import { imageService } from './imageService';
import { buildStorySystemPrompt, buildStoryUserPrompt, buildTitleSystemPrompt, buildTitleUserPrompt, StoryInput } from '../prompts/storyPrompt';
import { buildImagePrompt } from '../prompts/imagePrompt';
import { enqueue } from '../queue/storyQueue';
import { quotaService } from './quotaService';
import { recorder } from '../telemetry/recorder';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface GenerateStoryInput extends StoryInput {
  userId: string;
  childProfileId?: string;
}

export const storyService = {
  async createJob(input: GenerateStoryInput): Promise<string> {
    const result = await db.insert(storyJobs).values({
      userId: input.userId,
      inputData: JSON.stringify(input),
    }).returning();
    const job = result[0];

    const usage = await quotaService.getUsage(input.userId);
    const isPremium = usage.tier === 'premium';

    enqueue(async () => {
      await storyService.processJob(job.id, input);
    }, isPremium ? 1 : 0);

    return job.id;
  },

  async processJob(jobId: string, input: GenerateStoryInput): Promise<void> {
    const start = Date.now();
    recorder.track('story_generation_started', input.userId, {
      profileId: input.childProfileId,
      mood: input.mood,
      character: input.character,
    });

    try {
      await db.update(storyJobs).set({ status: 'generating_text', updatedAt: new Date() }).where(eq(storyJobs.id, jobId));

      const textResponse = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: buildStorySystemPrompt() },
          { role: 'user', content: buildStoryUserPrompt(input) },
        ],
        max_tokens: 500,
        temperature: 0.8,
      });

      const storyBody = textResponse.choices[0]?.message?.content?.trim() ?? '';
      const promptTokens = textResponse.usage?.prompt_tokens ?? 0;
      const completionTokens = textResponse.usage?.completion_tokens ?? 0;
      const wordCount = storyBody.split(/\s+/).length;

      await db.update(storyJobs).set({ status: 'generating_image', updatedAt: new Date() }).where(eq(storyJobs.id, jobId));

      const [titleResponse, illustrationPath] = await Promise.all([
        openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: buildTitleSystemPrompt() },
            { role: 'user', content: buildTitleUserPrompt(storyBody, input.childName, input.character) },
          ],
          max_tokens: 30,
          temperature: 0.7,
        }),
        imageService.generate(buildImagePrompt(input.childName, input.character, `${input.childName}'s Adventure`)),
      ]);

      const title = titleResponse.choices[0]?.message?.content?.trim() ?? `${input.childName}'s Bedtime Adventure`;
      const generationMs = Date.now() - start;
      const costEstimateUsd = (promptTokens * 0.0000025) + (completionTokens * 0.00001) + 0.04;

      const storyResult = await db.insert(stories).values({
        userId: input.userId,
        childProfileId: input.childProfileId,
        title,
        body: storyBody,
        illustrationPath,
        mood: input.mood,
        activities: JSON.stringify(input.activities),
        character: input.character,
        childName: input.childName,
        wordCount,
        generationMs,
        promptTokens,
        completionTokens,
      }).returning();
      const story = storyResult[0];

      await db.update(storyJobs).set({ status: 'done', storyId: story.id, updatedAt: new Date() }).where(eq(storyJobs.id, jobId));
      await quotaService.incrementUsage(input.userId);

      recorder.track('story_generation_complete', input.userId, {
        storyId: story.id,
        durationMs: generationMs,
        wordCount,
        promptTokens,
        completionTokens,
        costEstimateUsd,
      }, generationMs);

    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      await db.update(storyJobs).set({ status: 'failed', error, updatedAt: new Date() }).where(eq(storyJobs.id, jobId));
      recorder.track('story_generation_failed', input.userId, { reason: error, durationMs: Date.now() - start });
    }
  },

  async getJob(jobId: string) {
    const rows = await db.select().from(storyJobs).where(eq(storyJobs.id, jobId));
    return rows[0] ?? null;
  },

  async getStory(storyId: string) {
    const rows = await db.select().from(stories).where(eq(stories.id, storyId));
    return rows[0] ?? null;
  },
};
