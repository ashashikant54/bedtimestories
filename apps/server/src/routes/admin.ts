import { Router, Request, Response } from 'express';
import { db } from '../db';
import { telemetryEvents, users, stories } from '../db/schema';
import { eq, sql } from 'drizzle-orm';

const router = Router();

router.get('/metrics', async (_req: Request, res: Response): Promise<void> => {
  try {
    const totalUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
    const totalStories = await db.select({ count: sql<number>`count(*)` }).from(stories)
      .where(eq(stories.isDeleted, false));

    const events = await db.select().from(telemetryEvents);

    const signupCount = events.filter(e => e.eventName === 'signup').length;
    const storyCompleteEvents = events.filter(e => e.eventName === 'story_generation_complete');
    const failedEvents = events.filter(e => e.eventName === 'story_generation_failed');
    const paywallShown = events.filter(e => e.eventName === 'paywall_shown').length;
    const upgradeTapped = events.filter(e => e.eventName === 'upgrade_tapped').length;

    const avgLatency = storyCompleteEvents.length > 0
      ? Math.round(storyCompleteEvents.reduce((acc, e) => acc + (e.durationMs || 0), 0) / storyCompleteEvents.length)
      : 0;

    const totalCost = storyCompleteEvents.reduce((acc, e) => {
      if (!e.properties) return acc;
      try {
        const p = JSON.parse(e.properties);
        return acc + (p.costEstimateUsd || 0);
      } catch { return acc; }
    }, 0);

    res.json({
      summary: {
        totalUsers: totalUsers[0]?.count ?? 0,
        totalStories: totalStories[0]?.count ?? 0,
        totalSignups: signupCount,
        storiesGenerated: storyCompleteEvents.length,
        storiesFailed: failedEvents.length,
        totalCostUsd: Math.round(totalCost * 10000) / 10000,
      },
      performance: {
        avgGenerationMs: avgLatency,
      },
      funnel: {
        paywallShown,
        upgradeTapped,
        conversionPct: paywallShown > 0 ? Math.round((upgradeTapped / paywallShown) * 100) : 0,
      },
      recentEvents: events.slice(-20).reverse().map(e => ({
        event: e.eventName,
        userId: e.userId?.slice(0, 8),
        ms: e.durationMs,
        at: e.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
