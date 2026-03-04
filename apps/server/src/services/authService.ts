import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import { db } from '../db';
import { users, refreshTokens } from '../db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import dotenv from 'dotenv';
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET!;
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
const REFRESH_EXPIRES_MS = 30 * 24 * 60 * 60 * 1000;

export interface TokenPair { accessToken: string; refreshToken: string; }

export const authService = {
  async signup(email: string, password: string) {
    const existing = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (existing.length > 0) throw new Error('EMAIL_TAKEN');

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.insert(users).values({ email: email.toLowerCase(), passwordHash }).returning();
    const user = result[0];
    const tokens = await this.issueTokens(user.id);
    return { user: { id: user.id, email: user.email, subscriptionTier: user.subscriptionTier }, tokens };
  },

  async login(email: string, password: string) {
    const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (!rows[0]) throw new Error('INVALID_CREDENTIALS');
    const user = rows[0];
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new Error('INVALID_CREDENTIALS');
    const tokens = await this.issueTokens(user.id);
    return { user: { id: user.id, email: user.email, subscriptionTier: user.subscriptionTier }, tokens };
  },

  async refresh(rawToken: string): Promise<TokenPair> {
    const allActive = await db.select().from(refreshTokens).where(isNull(refreshTokens.revokedAt));
    let found = null;
    for (const t of allActive) {
      if (new Date(t.expiresAt).getTime() > Date.now() && await bcrypt.compare(rawToken, t.tokenHash)) {
        found = t; break;
      }
    }
    if (!found) throw new Error('INVALID_REFRESH_TOKEN');
    await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.id, found.id));
    return this.issueTokens(found.userId);
  },

  async logout(userId: string): Promise<void> {
    await db.update(refreshTokens).set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  },

  async issueTokens(userId: string): Promise<TokenPair> {
    const accessToken = jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: ACCESS_EXPIRES } as jwt.SignOptions);
    const rawRefresh = uuid() + '-' + uuid();
    const tokenHash = await bcrypt.hash(rawRefresh, 8);
    const expiresAt = new Date(Date.now() + REFRESH_EXPIRES_MS);
    await db.insert(refreshTokens).values({ userId, tokenHash, expiresAt });
    return { accessToken, refreshToken: rawRefresh };
  },

  verifyAccessToken(token: string): { sub: string } {
    return jwt.verify(token, JWT_SECRET) as { sub: string };
  },
};
