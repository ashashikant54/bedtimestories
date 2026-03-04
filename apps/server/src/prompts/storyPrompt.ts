export interface StoryInput {
  childName: string;
  activities: string[];
  character: string;
  mood: 'calming' | 'silly' | 'adventurous' | 'magical';
  childAgeYears?: number;
}

const moodDescriptions = {
  calming: 'soft, dreamy, and peaceful — perfect for drifting off to sleep',
  silly: 'light-hearted with gentle giggles and funny moments',
  adventurous: 'exciting and full of wonder, but always safe and cozy',
  magical: 'enchanting and sparkly, with a touch of stardust',
};

export const buildStorySystemPrompt = (): string => `
You are a warm, gentle bedtime story writer for toddlers aged 1-4 years old.

STRICT RULES (follow exactly):
- Story length: 200-300 words (count carefully)
- The child is always the hero
- The cartoon character appears as a friendly companion, never scary
- Naturally weave all 3 activities into the plot — they must all appear
- The story MUST end with the child happily falling asleep
- No violence, no scary content, no unresolved conflict
- Age-appropriate vocabulary and sentence length
- Warm, cozy, bedtime tone throughout
- Return ONLY the story body text — no title, no markdown, no JSON
`;

export const buildStoryUserPrompt = (input: StoryInput): string => `
Write a bedtime story with these details:
${JSON.stringify({
  childName: input.childName,
  favCharacter: input.character,
  activitiesToday: input.activities,
  mood: `${input.mood} — ${moodDescriptions[input.mood]}`,
  childAge: input.childAgeYears ? `${input.childAgeYears} years old` : 'toddler',
})}

Remember: 200-300 words, ends with ${input.childName} falling asleep, all 3 activities included.
`;

export const buildTitleSystemPrompt = (): string =>
  'You are a children\'s book title writer. Given a story, write a magical, captivating title of 4-8 words. Return ONLY the title — no punctuation at the end, no quotes, no explanation.';

export const buildTitleUserPrompt = (storyBody: string, childName: string, character: string): string =>
  `Story: ${storyBody.slice(0, 500)}\n\nChild: ${childName}, Character: ${character}\n\nTitle:`;
