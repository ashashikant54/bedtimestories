import { db } from '../db';
import { dailyQuota, users, childProfiles } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { memCache } from '../cache/memCache';

const FREE_DAILY_LIMIT = 3;
const FREE_PROFILE_LIMIT = 1;
const FREE_HISTORY_LIMIT = 10;

const todayStr = () => new Date().toISOString().split('T')[0];

export const quotaService = {
  async getUsage(userId: string) {
    const rows = await db.select({ tier: users.subscriptionTier }).from(users).where(eq(users.id, userId));
    const user = rows[0];
    if (!user) throw new Error('USER_NOT_FOUND');
    if (user.tier === 'premium') return { storiesUsed: 0, storiesLimit: 999, tier: 'premium' };

    const date = todayStr();
    const cacheKey = memCache.quotaKey(userId, date);
    const cached = memCache.get<number>(cacheKey);
    if (cached !== undefined) return { storiesUsed: cached, storiesLimit: FREE_DAILY_LIMIT, tier: 'free' };

    const rows2 = await db.select().from(dailyQuota).where(and(eq(dailyQuota.userId, userId), eq(dailyQuota.date, date)));
    const storiesUsed = rows2[0]?.storiesUsed ?? 0;
    memCache.set(cacheKey, storiesUsed, 300);
    return { storiesUsed, storiesLimit: FREE_DAILY_LIMIT, tier: 'free' };
  },

  async checkCanGenerate(userId: string): Promise<void> {
    const usage = await this.getUsage(userId);
    if (usage.tier === 'premium') return;
    if (usage.storiesUsed >= FREE_DAILY_LIMIT) throw new Error('QUOTA_EXCEEDED');
  },

  async incrementUsage(userId: string): Promise<void> {
    const rows = await db.select({ tier: users.subscriptionTier }).from(users).where(eq(users.id, userId));
    if (rows[0]?.tier === 'premium') return;

    const date = todayStr();
    const existing = await db.select().from(dailyQuota).where(and(eq(dailyQuota.userId, userId), eq(dailyQuota.date, date)));

    if (existing[0]) {
      await db.update(dailyQuota).set({ storiesUsed: existing[0].storiesUsed + 1 }).where(eq(dailyQuota.id, existing[0].id));
    } else {
      await db.insert(dailyQuota).values({ userId, date, storiesUsed: 1 });
    }
    memCache.del(memCache.quotaKey(userId, date));
  },

  async canAddProfile(userId: string): Promise<boolean> {
    const rows = await db.select({ tier: users.subscriptionTier }).from(users).where(eq(users.id, userId));
    if (rows[0]?.tier === 'premium') return true;
    const profiles = await db.select().from(childProfiles).where(eq(childProfiles.userId, userId));
    return profiles.length < FREE_PROFILE_LIMIT;
  },

  async mockUpgrade(userId: string): Promise<void> {
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.update(users).set({ subscriptionTier: 'premium', premiumExpiresAt: expiresAt }).where(eq(users.id, userId));
  },

  FREE_HISTORY_LIMIT,
};
