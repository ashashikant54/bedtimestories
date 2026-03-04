import NodeCache from 'node-cache';

// TTL: 24 hours for suggestions, 60s for quota
const cache = new NodeCache({ stdTTL: 86400, checkperiod: 3600 });

export const memCache = {
  get: <T>(key: string): T | undefined => cache.get<T>(key),
  set: (key: string, value: unknown, ttlSeconds?: number): void => {
    if (ttlSeconds !== undefined) {
      cache.set(key, value, ttlSeconds);
    } else {
      cache.set(key, value);
    }
  },
  del: (key: string): void => { cache.del(key); },
  flush: (): void => { cache.flushAll(); },
  suggestionsKey: (profileId: string, date: string) => `suggestions:${profileId}:${date}`,
  quotaKey: (userId: string, date: string) => `quota:${userId}:${date}`,
};
