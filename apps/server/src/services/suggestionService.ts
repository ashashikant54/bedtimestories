import OpenAI from 'openai';
import { db } from '../db';
import { storySuggestions, childProfiles, stories } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { memCache } from '../cache/memCache';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const THEMES = ['Adventure', 'Friendship', 'Magic', 'Silly', 'Calming', 'Nature', 'Space', 'Ocean'];

const getSeason = (): string => {
  const m = new Date().getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
};

const getDayType = () => {
  const d = new Date().getDay();
  return d === 0 || d === 6 ? 'weekend' : 'weekday';
};

const todayStr = () => new Date().toISOString().split('T')[0];

export const suggestionService = {
  async getSuggestions(profileId: string) {
    const date = todayStr();
    const cacheKey = memCache.suggestionsKey(profileId, date);
    const cached = memCache.get<typeof storySuggestions.$inferSelect[]>(cacheKey);
    if (cached) return cached;

    const existing = await db.select().from(storySuggestions)
      .where(and(eq(storySuggestions.childProfileId, profileId), eq(storySuggestions.suggestedDate, date)));

    if (existing.length >= 5) {
      memCache.set(cacheKey, existing);
      return existing;
    }
    return this.generateSuggestions(profileId);
  },

  async generateSuggestions(profileId: string) {
    const date = todayStr();
    const profileRows = await db.select().from(childProfiles).where(eq(childProfiles.id, profileId));
    const profile = profileRows[0];
    if (!profile) return [];

    const recentStories = await db.select({ title: stories.title })
      .from(stories).where(eq(stories.childProfileId, profileId))
      .orderBy(desc(stories.createdAt)).limit(7);

    const childAgeYears = profile.dateOfBirth
      ? Math.floor((Date.now() - new Date(profile.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
      : 3;

    const prompt = `Generate exactly 5 bedtime story title suggestions for a ${childAgeYears}-year-old child named ${profile.name}.
Their favourite character: ${profile.favCharacter || 'any friendly character'}.
Season: ${getSeason()}, Day type: ${getDayType()}.
Recent story themes to AVOID: ${recentStories.map(s => s.title).join(', ') || 'none'}.

Return valid JSON with this exact structure:
{"suggestions": [{"title": "...", "teaser": "one sentence under 15 words", "theme": "one of: ${THEMES.join('|')}"}]}

Make titles magical and include the child's name.`;

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 600,
        temperature: 0.9,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content ?? '{"suggestions":[]}';
      const parsed = JSON.parse(content);
      const suggestions: Array<{ title: string; teaser: string; theme: string }> = parsed.suggestions || [];

      await db.delete(storySuggestions)
        .where(and(eq(storySuggestions.childProfileId, profileId), eq(storySuggestions.suggestedDate, date)));

      const inserted = [];
      for (const s of suggestions.slice(0, 5)) {
        const result = await db.insert(storySuggestions).values({
          childProfileId: profileId,
          title: s.title,
          teaser: s.teaser,
          themeTag: s.theme,
          suggestedDate: date,
        }).returning();
        inserted.push(result[0]);
      }

      memCache.set(memCache.suggestionsKey(profileId, date), inserted);
      return inserted;
    } catch (err) {
      console.error('Suggestion generation failed:', err);
      return [];
    }
  },

  scheduleMidnightRefresh(): void {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setDate(midnight.getDate() + 1);
    midnight.setHours(0, 1, 0, 0);
    const ms = midnight.getTime() - now.getTime();

    setTimeout(() => {
      this.refreshAllProfiles();
      setInterval(() => this.refreshAllProfiles(), 24 * 60 * 60 * 1000);
    }, ms);

    console.log(`📅 Next suggestion refresh in ${Math.round(ms / 3600000)}h`);
  },

  async refreshAllProfiles(): Promise<void> {
    const profiles = await db.select().from(childProfiles);
    for (const p of profiles) {
      await this.generateSuggestions(p.id).catch(console.error);
    }
    console.log(`🌙 Refreshed suggestions for ${profiles.length} profiles`);
  },
};
