import { Router, Request, Response } from 'express';
import { db } from '../db';
import { stories } from '../db/schema';
import { eq } from 'drizzle-orm';

const router = Router();

router.get('/:token', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.select().from(stories).where(eq(stories.shareToken, req.params.token));
  const story = rows[0];

  if (!story) {
    res.status(404).send(errorPage('Story Not Found', "This story link doesn't exist."));
    return;
  }

  if (story.shareExpiresAt && new Date(story.shareExpiresAt).getTime() < Date.now()) {
    res.status(410).send(errorPage('Link Expired', 'This story link has expired (30 days). Ask the parent to share it again.'));
    return;
  }

  const illustrationHtml = story.illustrationPath
    ? `<img src="${story.illustrationPath}" alt="Story illustration" class="illustration" />`
    : `<div class="illustration-placeholder">🌙</div>`;

  const escapedBody = (story.body || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .split('\n\n').filter(Boolean).map(p => `<p>${p}</p>`).join('');

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${story.title} — Moonlit</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,400&family=Lato:wght@300;400&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;}
body{background:#0B0C2A;color:#F0E6FF;font-family:'Lato',sans-serif;min-height:100vh;
  background-image:radial-gradient(ellipse 60% 40% at 20% 20%,rgba(61,44,141,.35) 0%,transparent 70%),
  radial-gradient(ellipse 50% 60% at 80% 70%,rgba(107,72,200,.2) 0%,transparent 70%);}
.container{max-width:680px;margin:0 auto;padding:40px 24px 80px;}
.badge{display:inline-block;background:rgba(107,72,200,.3);border:1px solid rgba(107,72,200,.5);
  color:#B09EFF;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;
  padding:4px 12px;border-radius:20px;margin-bottom:16px;}
.illustration{width:100%;border-radius:20px;margin-bottom:28px;box-shadow:0 8px 40px rgba(0,0,0,.5);}
.illustration-placeholder{width:100%;aspect-ratio:4/3;border-radius:20px;
  background:linear-gradient(135deg,#1E2060,#3D2C8D);display:flex;align-items:center;
  justify-content:center;font-size:80px;margin-bottom:28px;}
h1{font-family:'Playfair Display',serif;font-size:32px;font-weight:700;line-height:1.25;margin-bottom:24px;}
.story p{font-size:18px;line-height:1.8;font-weight:300;color:rgba(255,255,255,.82);margin-bottom:18px;}
.footer{margin-top:48px;padding-top:24px;border-top:1px solid rgba(255,255,255,.1);
  font-size:13px;color:rgba(255,255,255,.3);text-align:center;}
.footer span{color:#F5C842;}
</style>
</head>
<body>
<div class="container">
  <div class="badge">✦ Moonlit Bedtime Story</div>
  ${illustrationHtml}
  <h1>${story.title}</h1>
  <div class="story">${escapedBody}</div>
  <div class="footer">Shared with ❤️ via <span>Moonlit</span> — AI Bedtime Stories for Toddlers</div>
</div>
</body>
</html>`);
});

const errorPage = (title: string, message: string) => `
<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title>
<style>body{background:#0B0C2A;color:#F0E6FF;font-family:sans-serif;display:flex;
  align-items:center;justify-content:center;min-height:100vh;text-align:center;}
h1{font-size:24px;margin-bottom:12px;}p{color:rgba(255,255,255,.5);}</style>
</head><body><div><div style="font-size:48px;margin-bottom:20px">🌙</div>
<h1>${title}</h1><p>${message}</p></div></body></html>`;

export default router;
