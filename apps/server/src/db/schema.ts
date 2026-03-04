import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { v4 as uuid } from 'uuid';

export const users = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  subscriptionTier: text('subscription_tier', { enum: ['free', 'premium'] }).notNull().default('free'),
  premiumExpiresAt: integer('premium_expires_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const childProfiles = sqliteTable('child_profiles', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  dateOfBirth: integer('date_of_birth', { mode: 'timestamp' }),
  favCharacter: text('fav_character'),
  avatarColor: text('avatar_color').notNull().default('#6B48C8'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const stories = sqliteTable('stories', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  childProfileId: text('child_profile_id').references(() => childProfiles.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  illustrationPath: text('illustration_path'),
  mood: text('mood', { enum: ['calming', 'silly', 'adventurous', 'magical'] }).notNull().default('calming'),
  activities: text('activities').notNull(), // JSON array
  character: text('character').notNull(),
  childName: text('child_name').notNull(),
  wordCount: integer('word_count'),
  generationMs: integer('generation_ms'),
  promptTokens: integer('prompt_tokens'),
  completionTokens: integer('completion_tokens'),
  shareToken: text('share_token').unique(),
  shareExpiresAt: integer('share_expires_at', { mode: 'timestamp' }),
  isDeleted: integer('is_deleted', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const storySuggestions = sqliteTable('story_suggestions', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  childProfileId: text('child_profile_id').notNull().references(() => childProfiles.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  teaser: text('teaser').notNull(),
  themeTag: text('theme_tag').notNull(),
  suggestedDate: text('suggested_date').notNull(), // "2026-03-03"
  wasTapped: integer('was_tapped', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const storyJobs = sqliteTable('story_jobs', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  userId: text('user_id').notNull(),
  status: text('status', { enum: ['queued', 'generating_text', 'generating_image', 'done', 'failed'] }).notNull().default('queued'),
  storyId: text('story_id').references(() => stories.id),
  error: text('error'),
  inputData: text('input_data'), // JSON - store inputs for retry
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const refreshTokens = sqliteTable('refresh_tokens', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const telemetryEvents = sqliteTable('telemetry_events', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  userId: text('user_id'),
  sessionId: text('session_id'),
  eventName: text('event_name').notNull(),
  properties: text('properties'), // JSON
  durationMs: integer('duration_ms'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const dailyQuota = sqliteTable('daily_quota', {
  id: text('id').primaryKey().$defaultFn(() => uuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: text('date').notNull(), // "2026-03-03"
  storiesUsed: integer('stories_used').notNull().default(0),
}, (table) => [
  uniqueIndex('user_date_idx').on(table.userId, table.date),
]);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type ChildProfile = typeof childProfiles.$inferSelect;
export type Story = typeof stories.$inferSelect;
export type StorySuggestion = typeof storySuggestions.$inferSelect;
export type StoryJob = typeof storyJobs.$inferSelect;
export type TelemetryEvent = typeof telemetryEvents.$inferSelect;
