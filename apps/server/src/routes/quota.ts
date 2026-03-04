import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { quotaService } from '../services/quotaService';
import { recorder } from '../telemetry/recorder';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const usage = await quotaService.getUsage(req.userId!);
  res.json(usage);
});

router.post('/mock-upgrade', async (req: AuthRequest, res: Response): Promise<void> => {
  await quotaService.mockUpgrade(req.userId!);
  recorder.track('upgrade_tapped', req.userId, { source: 'mock' });
  res.json({ success: true, message: 'Upgraded to premium (local dev mock)' });
});

export default router;
