import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { childProfiles } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { quotaService } from '../services/quotaService';
import { recorder } from '../telemetry/recorder';

const router = Router();
router.use(requireAuth);

const profileSchema = z.object({
  name: z.string().min(1).max(50),
  dateOfBirth: z.string().optional(),
  favCharacter: z.string().max(50).optional(),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const profiles = await db.select().from(childProfiles).where(eq(childProfiles.userId, req.userId!));
  res.json(profiles);
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = profileSchema.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: 'VALIDATION_ERROR', details: parse.error.flatten() }); return; }

  const canAdd = await quotaService.canAddProfile(req.userId!);
  if (!canAdd) { res.status(403).json({ error: 'PROFILE_LIMIT_REACHED' }); return; }

  const existing = await db.select().from(childProfiles).where(eq(childProfiles.userId, req.userId!));
  const isFirst = existing.length === 0;

  const result = await db.insert(childProfiles).values({
    userId: req.userId!,
    name: parse.data.name,
    dateOfBirth: parse.data.dateOfBirth ? new Date(parse.data.dateOfBirth) : undefined,
    favCharacter: parse.data.favCharacter,
    avatarColor: parse.data.avatarColor ?? '#6B48C8',
    isActive: isFirst,
  }).returning();

  recorder.track('profile_created', req.userId, { profileCount: existing.length + 1 });
  res.status(201).json(result[0]);
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = profileSchema.partial().safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: 'VALIDATION_ERROR' }); return; }

  const rows = await db.select().from(childProfiles)
    .where(and(eq(childProfiles.id, req.params.id), eq(childProfiles.userId, req.userId!)));
  if (!rows[0]) { res.status(404).json({ error: 'NOT_FOUND' }); return; }

  const updates: Record<string, unknown> = {};
  if (parse.data.name) updates.name = parse.data.name;
  if (parse.data.favCharacter !== undefined) updates.favCharacter = parse.data.favCharacter;
  if (parse.data.avatarColor) updates.avatarColor = parse.data.avatarColor;
  if (parse.data.dateOfBirth) updates.dateOfBirth = new Date(parse.data.dateOfBirth);

  const updated = await db.update(childProfiles).set(updates)
    .where(eq(childProfiles.id, req.params.id)).returning();
  res.json(updated[0]);
});

router.put('/:id/activate', async (req: AuthRequest, res: Response): Promise<void> => {
  await db.update(childProfiles).set({ isActive: false }).where(eq(childProfiles.userId, req.userId!));
  await db.update(childProfiles).set({ isActive: true })
    .where(and(eq(childProfiles.id, req.params.id), eq(childProfiles.userId, req.userId!)));
  res.json({ success: true });
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select().from(childProfiles)
    .where(and(eq(childProfiles.id, req.params.id), eq(childProfiles.userId, req.userId!)));
  if (!rows[0]) { res.status(404).json({ error: 'NOT_FOUND' }); return; }

  await db.delete(childProfiles).where(eq(childProfiles.id, req.params.id));
  res.json({ success: true });
});

export default router;
