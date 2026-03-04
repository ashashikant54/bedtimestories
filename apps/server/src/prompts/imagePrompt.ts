export const buildImagePrompt = (
  childName: string,
  character: string,
  storyTitle: string,
): string =>
  `Watercolor storybook illustration for a children's bedtime story. ` +
  `Soft warm colors, gentle and dreamy atmosphere. ` +
  `Shows a cute child named ${childName} and ${character} together in a magical nighttime scene. ` +
  `Stars and crescent moon visible in background. ` +
  `Warm pastel palette with purples, golds, and soft blues. ` +
  `Whimsical, friendly art style like a classic picture book. ` +
  `No text in the image. Story title: "${storyTitle}".`;

export const buildSuggestionImagePrompt = (title: string): string =>
  `Tiny thumbnail watercolor storybook scene, warm soft colors, magical nighttime, children's book style. "${title}". No text.`;
