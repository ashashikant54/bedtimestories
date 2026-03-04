import PQueue from 'p-queue';

// Two lanes: premium (priority 1) jumps ahead of free (priority 0)
// Concurrency 3 to respect OpenAI rate limits
export const storyQueue = new PQueue({ concurrency: 3 });

export const enqueue = <T>(
  fn: () => Promise<T>,
  priority: number = 0,
): Promise<T> => {
  return storyQueue.add(fn, { priority }) as Promise<T>;
};
