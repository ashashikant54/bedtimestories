import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { stories, users } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { storyService } from '../services/storyService';
import { quotaService } from '../services/quotaService';
import { recorder } from '../telemetry/recorder';
import { v4 as uuid } from 'uuid';

const router = Router();
router.use(requireAuth);

const generateSchema = z.object({
  childProfileId: z.string().uuid().optional(),
  childName: z.string().min(1).max(50),
  activities: z.array(z.string().min(1).max(100)).length(3),
  character: z.string().min(1).max(50),
  mood: z.enum(['calming', 'silly', 'adventurous', 'magical']).default('calming'),
});

router.post('/generate', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = generateSchema.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: 'VALIDATION_ERROR', details: parse.error.flatten() }); return; }

  try {
    await quotaService.checkCanGenerate(req.userId!);
  } catch {
    recorder.track('quota_limit_hit', req.userId);
    res.status(429).json({ error: 'QUOTA_EXCEEDED' });
    return;
  }

  const jobId = await storyService.createJob({ ...parse.data, userId: req.userId! });
  res.status(202).json({ jobId });
});

router.get('/job/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const job = await storyService.getJob(req.params.id);
  if (!job || job.userId !== req.userId) { res.status(404).json({ error: 'NOT_FOUND' }); return; }
  res.json(job);
});

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const profileId = req.query.profileId as string | undefined;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const offset = parseInt(req.query.offset as string) || 0;

  const userRows = await db.select({ tier: users.subscriptionTier }).from(users).where(eq(users.id, req.userId!));
  const isFree = userRows[0]?.tier === 'free';

  let allStories = await db.select().from(stories)
    .where(and(eq(stories.userId, req.userId!), eq(stories.isDeleted, false)))
    .orderBy(desc(stories.createdAt));

  if (profileId) allStories = allStories.filter(s => s.childProfileId === profileId);
  if (isFree) allStories = allStories.slice(0, quotaService.FREE_HISTORY_LIMIT);

  const paginated = allStories.slice(offset, offset + limit);
  res.json({ stories: paginated, total: allStories.length, hasMore: offset + limit < allStories.length });
});

router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select().from(stories)
    .where(and(eq(stories.id, req.params.id), eq(stories.userId, req.userId!), eq(stories.isDeleted, false)));
  if (!rows[0]) { res.status(404).json({ error: 'NOT_FOUND' }); return; }

  recorder.track('story_viewed', req.userId, { storyId: rows[0].id, source: 'direct' });
  res.json(rows[0]);
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select().from(stories)
    .where(and(eq(stories.id, req.params.id), eq(stories.userId, req.userId!)));
  if (!rows[0]) { res.status(404).json({ error: 'NOT_FOUND' }); return; }

  await db.update(stories).set({ isDeleted: true }).where(eq(stories.id, req.params.id));
  recorder.track('story_deleted', req.userId, { storyId: rows[0].id });
  res.json({ success: true });
});

router.post('/:id/share', async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select().from(stories)
    .where(and(eq(stories.id, req.params.id), eq(stories.userId, req.userId!), eq(stories.isDeleted, false)));
  if (!rows[0]) { res.status(404).json({ error: 'NOT_FOUND' }); return; }

  const story = rows[0];
  const shareToken = story.shareToken ?? uuid();
  const shareExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await db.update(stories).set({ shareToken, shareExpiresAt }).where(eq(stories.id, story.id));
  recorder.track('story_shared', req.userId, { storyId: story.id });

  const port = process.env.PORT || 3000;
  res.json({ shareUrl: `http://localhost:${port}/s/${shareToken}` });
});

export default router;
