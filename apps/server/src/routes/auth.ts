import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/authService';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { recorder } from '../telemetry/recorder';

const router = Router();

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  const parse = credentialsSchema.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: 'VALIDATION_ERROR', details: parse.error.flatten() }); return; }

  try {
    const result = await authService.signup(parse.data.email, parse.data.password);
    recorder.track('signup', result.user.id, { method: 'email' });
    res.status(201).json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNKNOWN';
    res.status(msg === 'EMAIL_TAKEN' ? 409 : 500).json({ error: msg });
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const parse = credentialsSchema.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: 'VALIDATION_ERROR' }); return; }

  try {
    const result = await authService.login(parse.data.email, parse.data.password);
    recorder.track('login', result.user.id, { method: 'email' });
    res.json(result);
  } catch {
    res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }
});

router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (!refreshToken) { res.status(400).json({ error: 'MISSING_REFRESH_TOKEN' }); return; }
  try {
    const tokens = await authService.refresh(refreshToken);
    res.json(tokens);
  } catch {
    res.status(401).json({ error: 'INVALID_REFRESH_TOKEN' });
  }
});

router.post('/logout', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  await authService.logout(req.userId!);
  recorder.track('logout', req.userId);
  res.json({ success: true });
});

export default router;
