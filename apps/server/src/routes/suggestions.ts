import { Router, Response } from 'express';
import { db } from '../db';
import { storySuggestions, childProfiles } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { suggestionService } from '../services/suggestionService';
import { recorder } from '../telemetry/recorder';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  let profileId = req.query.profileId as string;

  if (!profileId) {
    const rows = await db.select().from(childProfiles)
      .where(and(eq(childProfiles.userId, req.userId!), eq(childProfiles.isActive, true)));
    if (!rows[0]) { res.json([]); return; }
    profileId = rows[0].id;
  }

  const profileRows = await db.select().from(childProfiles)
    .where(and(eq(childProfiles.id, profileId), eq(childProfiles.userId, req.userId!)));
  if (!profileRows[0]) { res.status(404).json({ error: 'PROFILE_NOT_FOUND' }); return; }

  const suggestions = await suggestionService.getSuggestions(profileId);
  res.json(suggestions);
});

router.post('/refresh', async (req: AuthRequest, res: Response): Promise<void> => {
  const { profileId } = req.body;
  if (!profileId) { res.status(400).json({ error: 'MISSING_PROFILE_ID' }); return; }

  recorder.track('suggestions_refreshed', req.userId, { profileId });
  const suggestions = await suggestionService.generateSuggestions(profileId as string);
  res.json(suggestions);
});

router.post('/:id/tap', async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select().from(storySuggestions).where(eq(storySuggestions.id, req.params.id));
  if (!rows[0]) { res.status(404).json({ error: 'NOT_FOUND' }); return; }

  await db.update(storySuggestions).set({ wasTapped: true }).where(eq(storySuggestions.id, req.params.id));
  recorder.track('suggestion_tapped', req.userId, { suggestionId: req.params.id, themeTag: rows[0].themeTag });
  res.json({ success: true });
});

export default router;
