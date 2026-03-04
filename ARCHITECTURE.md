# BedtimeStories — Architecture Design & Implementation Plan

**Version:** 1.0
**Date:** 2026-03-03
**Scope:** Local development only — fully functional with live AI API connections
**Design:** Prototype 1 "Moonlit" night-sky aesthetic

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Tech Stack](#2-tech-stack)
3. [Repository Structure](#3-repository-structure)
4. [Architecture Deep Dive](#4-architecture-deep-dive)
5. [Data Modeling](#5-data-modeling)
6. [Performance Design](#6-performance-design)
7. [Scalability Design](#7-scalability-design)
8. [Security Design](#8-security-design)
9. [Observability & Telemetry](#9-observability--telemetry)
10. [AI Integration](#10-ai-integration)
11. [Implementation Plan](#11-implementation-plan)

---

## 1. System Overview

### 1.1 Scope Constraint

This session builds a **fully functional local app**:
- No cloud deployment, no managed hosting
- All services run on `localhost`
- Live OpenAI API connections (GPT-4o + DALL-E 3)
- Data persists in a local SQLite file
- Images stored on local filesystem
- Designed so migration to cloud (Supabase, Cloudflare, etc.) requires only config changes, not architectural rewrites

### 1.2 High-Level Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    MOBILE CLIENT                         │
│           React Native + Expo (iOS Simulator)            │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │  Screens │  │  State   │  │  Cache   │  │  Auth  │  │
│  │  (NightSky│  │  Zustand │  │  MMKV    │  │  JWT   │  │
│  │   theme) │  │          │  │          │  │        │  │
│  └────┬─────┘  └────┬─────┘  └──────────┘  └────────┘  │
│       └─────────────┴──────────────────────             │
│                      │ HTTP/REST                         │
└──────────────────────┼──────────────────────────────────┘
                        │ localhost:3000
┌──────────────────────┼──────────────────────────────────┐
│                    API SERVER                            │
│               Node.js + Express + TypeScript             │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │  Routes  │  │ Services │  │  Queue   │  │Telemetry│ │
│  │  /auth   │  │  Story   │  │  Story   │  │ Events │  │
│  │  /stories│  │  Profile │  │  Gen     │  │        │  │
│  │  /profiles│  │  Suggest │  │  (async) │  │        │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────┘  │
│       └─────────────┴─────────────┘                      │
│                      │                                    │
│  ┌──────────────────────────────────────────────────┐   │
│  │               Data Layer (Drizzle ORM)            │   │
│  └──────────────┬──────────────────────┬────────────┘   │
│                 │                       │                 │
│         ┌───────┴──────┐      ┌────────┴───────┐        │
│         │  SQLite DB   │      │  Local FS      │        │
│         │  (data.db)   │      │  /uploads/     │        │
│         └──────────────┘      └────────────────┘        │
└──────────────────────────────────────────────────────────┘
                        │
                        │ HTTPS
┌──────────────────────┼──────────────────────────────────┐
│                  OPENAI APIs                             │
│         GPT-4o (story text)  DALL-E 3 (images)          │
└──────────────────────────────────────────────────────────┘
```

### 1.3 Key Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Backend runtime | Node.js + Express + TypeScript | Familiar, fast to iterate, typed |
| Database | SQLite via Drizzle ORM | Zero-setup, single file, ACID, easy to migrate to Postgres |
| ORM | Drizzle | Type-safe, minimal overhead, SQL-like syntax, migration support |
| Mobile state | Zustand | Lightweight, no boilerplate vs Redux |
| Mobile cache | MMKV | Fastest key-value store for React Native (C++ bindings) |
| Auth | JWT (access + refresh tokens) | Stateless, portable, industry standard |
| Story generation | Server-side (not client-side) | API key never exposed to mobile client |
| Image storage | Local filesystem | Simplest for local scope; swap to S3/Supabase Storage for cloud |
| Story queue | In-process async queue (p-queue) | Manages concurrency, priority lanes (free vs premium) |
| In-memory cache | node-cache | Daily story suggestions cached in memory, no Redis needed locally |

---

## 2. Tech Stack

### 2.1 Mobile (React Native)

| Package | Version | Purpose |
|---|---|---|
| expo | ~52.x | Build toolchain, dev server |
| expo-router | ~4.x | File-based navigation |
| react-native | 0.76.x | Core framework |
| zustand | ^5.x | Global state management |
| react-native-mmkv | ^3.x | Fast local cache / offline storage |
| @tanstack/react-query | ^5.x | Server state, caching, refetching |
| expo-secure-store | ^14.x | Secure JWT token storage (Keychain/Keystore) |
| expo-image | ^2.x | Optimized image loading with caching |
| react-native-reanimated | ~3.x | Smooth animations (star twinkle, loading) |
| expo-linear-gradient | ~14.x | Night sky gradients |
| expo-sharing | ~12.x | Native share sheet |
| expo-font | ~13.x | Load Playfair Display + Lato |

### 2.2 Backend (Node.js)

| Package | Version | Purpose |
|---|---|---|
| express | ^4.x | HTTP server |
| typescript | ^5.x | Type safety |
| drizzle-orm | ^0.39.x | Type-safe ORM |
| better-sqlite3 | ^11.x | SQLite driver (sync, fastest for local) |
| drizzle-kit | ^0.30.x | Schema migrations |
| jsonwebtoken | ^9.x | JWT sign/verify |
| bcryptjs | ^2.x | Password hashing |
| openai | ^4.x | OpenAI SDK (GPT-4o + DALL-E 3) |
| p-queue | ^8.x | Async story generation queue with priority |
| node-cache | ^5.x | In-memory cache for story suggestions |
| multer | ^1.x | File upload handling |
| zod | ^3.x | Request validation |
| uuid | ^9.x | UUID v4 for share tokens |
| morgan | ^1.x | HTTP request logging |
| cors | ^2.x | CORS for Expo dev client |
| dotenv | ^16.x | Environment variables |

### 2.3 Developer Tooling

| Tool | Purpose |
|---|---|
| tsx | Run TypeScript directly (no compile step in dev) |
| nodemon | Auto-restart server on file changes |
| drizzle-kit | Generate + run DB migrations |
| prettier | Code formatting |

---

## 3. Repository Structure

```
bedtimestories/
├── ARCHITECTURE.md         ← this file
├── PRD.md
├── prototype-1-night-sky.html
│
├── apps/
│   ├── mobile/             ← React Native + Expo app
│   │   ├── app/            ← expo-router screens (file-based)
│   │   │   ├── (auth)/
│   │   │   │   ├── welcome.tsx
│   │   │   │   ├── login.tsx
│   │   │   │   └── signup.tsx
│   │   │   ├── (tabs)/
│   │   │   │   ├── _layout.tsx
│   │   │   │   ├── index.tsx        ← Home (5 daily suggestions)
│   │   │   │   ├── create.tsx       ← Story generator form
│   │   │   │   ├── library.tsx      ← Story history
│   │   │   │   └── profile.tsx      ← Child profiles + settings
│   │   │   ├── story/
│   │   │   │   ├── [id].tsx         ← Story view screen
│   │   │   │   └── loading.tsx      ← Generation loading screen
│   │   │   └── _layout.tsx
│   │   ├── components/
│   │   │   ├── ui/                  ← Design system (night sky theme)
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Badge.tsx
│   │   │   │   └── Stars.tsx        ← Animated star background
│   │   │   ├── StoryCard.tsx
│   │   │   ├── ProfileChip.tsx
│   │   │   └── MoonLoader.tsx
│   │   ├── store/
│   │   │   ├── authStore.ts         ← Auth state (user, tokens)
│   │   │   ├── profileStore.ts      ← Active child profile
│   │   │   └── storyStore.ts        ← Current story being generated
│   │   ├── lib/
│   │   │   ├── api.ts               ← Axios instance + interceptors
│   │   │   ├── cache.ts             ← MMKV helpers
│   │   │   └── telemetry.ts         ← Client-side event tracking
│   │   ├── hooks/
│   │   │   ├── useStories.ts        ← React Query hooks
│   │   │   ├── useProfiles.ts
│   │   │   └── useSuggestions.ts
│   │   ├── constants/
│   │   │   └── theme.ts             ← Night sky color palette, fonts
│   │   └── package.json
│   │
│   └── server/             ← Express API server
│       ├── src/
│       │   ├── index.ts             ← Entry point, server bootstrap
│       │   ├── routes/
│       │   │   ├── auth.ts
│       │   │   ├── profiles.ts
│       │   │   ├── stories.ts
│       │   │   ├── suggestions.ts
│       │   │   └── share.ts         ← Public share link endpoint
│       │   ├── services/
│       │   │   ├── storyService.ts  ← AI story generation orchestration
│       │   │   ├── imageService.ts  ← DALL-E image generation + storage
│       │   │   ├── suggestionService.ts ← Daily title generation + cache
│       │   │   ├── authService.ts
│       │   │   └── quotaService.ts  ← Free tier limits enforcement
│       │   ├── db/
│       │   │   ├── schema.ts        ← Drizzle table definitions
│       │   │   ├── migrations/      ← Auto-generated migration files
│       │   │   └── index.ts         ← DB connection singleton
│       │   ├── middleware/
│       │   │   ├── auth.ts          ← JWT verification middleware
│       │   │   ├── validate.ts      ← Zod request validation
│       │   │   ├── rateLimit.ts     ← Per-user rate limiting
│       │   │   └── telemetry.ts     ← Request telemetry middleware
│       │   ├── queue/
│       │   │   └── storyQueue.ts    ← p-queue with priority lanes
│       │   ├── cache/
│       │   │   └── memCache.ts      ← node-cache wrapper
│       │   ├── prompts/
│       │   │   ├── storyPrompt.ts   ← GPT-4o system + user prompts
│       │   │   └── imagePrompt.ts   ← DALL-E 3 prompt builder
│       │   └── telemetry/
│       │       ├── events.ts        ← Event type definitions
│       │       └── recorder.ts      ← Telemetry DB writer
│       ├── uploads/                 ← Generated illustrations (local FS)
│       ├── data.db                  ← SQLite database file
│       ├── .env                     ← OPENAI_API_KEY, JWT_SECRET, etc.
│       └── package.json
│
├── package.json            ← Workspace root (npm workspaces)
└── .env.example
```

---

## 4. Architecture Deep Dive

### 4.1 Authentication Flow

```
Mobile                          Server
  │                               │
  │── POST /auth/signup ─────────►│
  │   { email, password }         │── bcrypt.hash(password, 12)
  │                               │── INSERT users
  │                               │── sign accessToken (15min)
  │                               │── sign refreshToken (30d)
  │◄── { accessToken,             │
  │      refreshToken, user } ────│
  │                               │
  │  Store in SecureStore         │
  │  (Keychain / Keystore)        │
  │                               │
  │── GET /profiles ─────────────►│
  │   Authorization: Bearer <AT>  │── verify JWT
  │                               │── query profiles WHERE user_id
  │◄── { profiles } ──────────────│
  │                               │
  │  [accessToken expires]        │
  │── POST /auth/refresh ────────►│
  │   { refreshToken }            │── verify RT, check not revoked
  │                               │── issue new accessToken
  │◄── { accessToken } ───────────│
```

**Token storage:** `expo-secure-store` → iOS Keychain / Android Keystore. Never in AsyncStorage (unencrypted).

**Refresh strategy:** Axios request interceptor automatically retries with new access token on 401. Transparent to UI.

---

### 4.2 Story Generation Flow

```
Mobile                    Server                       OpenAI
  │                         │                            │
  │── POST /stories/generate─►│                          │
  │   { profileId,           │                           │
  │     activities[3],       │── validateInput(zod)      │
  │     character, mood }    │── checkQuota(userId)      │
  │                          │── enqueue(job, priority)  │
  │◄── { jobId, status }─────│                           │
  │                          │                           │
  │  [poll or SSE]           │ [queue processes job]     │
  │── GET /stories/job/:id──►│                           │
  │                          │── buildStoryPrompt()      │
  │                          │──── POST chat/completions►│
  │                          │◄─── story text ───────────│
  │                          │                           │
  │                          │── buildImagePrompt()      │
  │                          │──── POST images/generate─►│
  │                          │◄─── image URL ────────────│
  │                          │                           │
  │                          │── downloadImage()         │
  │                          │── saveToLocalFS()         │
  │                          │── INSERT stories          │
  │                          │── recordTelemetry()       │
  │                          │                           │
  │◄── { story, imageUrl }───│                           │
  │                          │                           │
  │  Save to MMKV cache      │                           │
  │  Navigate to story view  │                           │
```

**Why async job pattern?**
Story + image generation takes 10-15s. Returning a `jobId` immediately lets the UI show the loading animation without holding an HTTP connection open. The mobile client polls `/stories/job/:id` every 2 seconds.

**Priority queue:**
- Free users → `priority: 0` (normal queue)
- Premium users → `priority: 1` (jumped to front)
- Max concurrency: 3 simultaneous OpenAI calls (respect rate limits)

---

### 4.3 Daily Suggestions Flow

```
Server boot / midnight cron
    │
    ├── For each child_profile with activity in last 7 days:
    │       └── buildSuggestionPrompt(profile, season, dayOfWeek, recentStoryThemes)
    │               └── GPT-4o → 5 titles + teasers + theme tags
    │                       └── store in suggestions table
    │                       └── cache in node-cache (key: profileId:date)
    │
Mobile GET /suggestions?profileId=xxx
    │
    └── Server checks node-cache first (< 1ms hit)
            └── Cache miss → query SQLite suggestions table (< 5ms)
                    └── Cache empty → generate on-demand, cache result
```

**Midnight regeneration:** `setInterval` on server boot calculates ms until next midnight and schedules. On local this is sufficient; in cloud this would be a cron job.

---

### 4.4 Story Sharing Flow

```
Mobile taps Share
    │── POST /stories/:id/share
    │           │── generate UUID v4 share token
    │           │── set expires_at = now + 30 days
    │           │── UPDATE stories SET share_token, share_expires_at
    │◄── { shareUrl: "http://localhost:3000/s/abc123-..." }
    │
    │── expo-sharing opens native share sheet
    │   (copies URL / sends via messages)
    │
[Recipient opens link in browser]
    │
    GET http://localhost:3000/s/:token
        │── check token not expired
        │── query story + illustration path
        │── serve HTML page (server-side rendered, no auth required)
```

The share endpoint returns a **server-side rendered HTML page** — plain HTML with inline CSS. No React, no framework. Fast, works in any browser, no app required.

---

## 5. Data Modeling

### 5.1 Core Entities & Relationships

```
users
  │
  ├──< child_profiles  (one user → many profiles)
  │         │
  │         ├──< story_suggestions  (one profile → many daily suggestions)
  │         │
  │         └──< stories  (one profile → many stories)
  │
  ├──< refresh_tokens  (one user → many active sessions)
  │
  └──< telemetry_events  (one user → many events)
```

### 5.2 Full Schema (Drizzle / SQLite)

```typescript
// users
export const users = sqliteTable('users', {
  id:               text('id').primaryKey().$defaultFn(() => uuid()),
  email:            text('email').notNull().unique(),
  passwordHash:     text('password_hash').notNull(),
  subscriptionTier: text('subscription_tier', { enum: ['free', 'premium'] })
                      .notNull().default('free'),
  premiumExpiresAt: integer('premium_expires_at', { mode: 'timestamp' }),
  createdAt:        integer('created_at', { mode: 'timestamp' })
                      .notNull().$defaultFn(() => new Date()),
  updatedAt:        integer('updated_at', { mode: 'timestamp' })
                      .notNull().$defaultFn(() => new Date()),
});

// child_profiles
export const childProfiles = sqliteTable('child_profiles', {
  id:            text('id').primaryKey().$defaultFn(() => uuid()),
  userId:        text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name:          text('name').notNull(),                    // "Mia"
  dateOfBirth:   integer('date_of_birth', { mode: 'timestamp' }),
  favCharacter:  text('fav_character'),                     // "Bluey"
  avatarColor:   text('avatar_color').default('#6B48C8'),   // hex, for UI
  isActive:      integer('is_active', { mode: 'boolean' }).notNull().default(false),
  createdAt:     integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// stories
export const stories = sqliteTable('stories', {
  id:              text('id').primaryKey().$defaultFn(() => uuid()),
  userId:          text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  childProfileId:  text('child_profile_id').references(() => childProfiles.id, { onDelete: 'set null' }),
  title:           text('title').notNull(),
  body:            text('body').notNull(),
  illustrationPath:text('illustration_path'),               // local FS path
  mood:            text('mood', { enum: ['calming', 'silly', 'adventurous', 'magical'] }).notNull(),
  activities:      text('activities').notNull(),            // JSON array ["went to park", ...]
  character:       text('character').notNull(),             // "Bluey"
  wordCount:       integer('word_count'),
  generationMs:    integer('generation_ms'),                // perf tracking
  promptTokens:    integer('prompt_tokens'),                // cost tracking
  completionTokens:integer('completion_tokens'),
  shareToken:      text('share_token').unique(),            // UUID v4
  shareExpiresAt:  integer('share_expires_at', { mode: 'timestamp' }),
  isDeleted:       integer('is_deleted', { mode: 'boolean' }).notNull().default(false),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// story_suggestions (daily pre-generated titles per profile)
export const storySuggestions = sqliteTable('story_suggestions', {
  id:              text('id').primaryKey().$defaultFn(() => uuid()),
  childProfileId:  text('child_profile_id').notNull().references(() => childProfiles.id, { onDelete: 'cascade' }),
  title:           text('title').notNull(),
  teaser:          text('teaser').notNull(),
  themeTag:        text('theme_tag').notNull(),             // "Adventure" | "Silly" | etc.
  suggestedDate:   text('suggested_date').notNull(),        // "2026-03-03" (date only)
  wasTapped:       integer('was_tapped', { mode: 'boolean' }).notNull().default(false),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// story_generation_jobs (async job tracking)
export const storyJobs = sqliteTable('story_jobs', {
  id:        text('id').primaryKey().$defaultFn(() => uuid()),
  userId:    text('user_id').notNull(),
  status:    text('status', { enum: ['queued', 'generating_text', 'generating_image', 'done', 'failed'] })
               .notNull().default('queued'),
  storyId:   text('story_id').references(() => stories.id),
  error:     text('error'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// refresh_tokens
export const refreshTokens = sqliteTable('refresh_tokens', {
  id:        text('id').primaryKey().$defaultFn(() => uuid()),
  userId:    text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),         // bcrypt hash of raw RT
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// telemetry_events (observability)
export const telemetryEvents = sqliteTable('telemetry_events', {
  id:         text('id').primaryKey().$defaultFn(() => uuid()),
  userId:     text('user_id'),                              // nullable (pre-auth events)
  sessionId:  text('session_id'),
  eventName:  text('event_name').notNull(),                 // "story_generated", "signup", etc.
  properties: text('properties'),                           // JSON blob
  durationMs: integer('duration_ms'),                       // for latency events
  createdAt:  integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// daily_quota (free tier tracking)
export const dailyQuota = sqliteTable('daily_quota', {
  id:           text('id').primaryKey().$defaultFn(() => uuid()),
  userId:       text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date:         text('date').notNull(),                     // "2026-03-03"
  storiesUsed:  integer('stories_used').notNull().default(0),
}, (table) => ({
  userDateUnique: uniqueIndex('user_date_idx').on(table.userId, table.date),
}));
```

### 5.3 Indexes

```typescript
// Performance-critical queries
createIndex('stories_user_id_idx').on(stories.userId)
createIndex('stories_profile_id_idx').on(stories.childProfileId)
createIndex('stories_created_at_idx').on(stories.createdAt)
createIndex('suggestions_profile_date_idx').on(storySuggestions.childProfileId, storySuggestions.suggestedDate)
createIndex('telemetry_event_name_idx').on(telemetryEvents.eventName)
createIndex('telemetry_created_at_idx').on(telemetryEvents.createdAt)
```

### 5.4 Data Lifecycle

| Entity | Created | Retained | Deleted |
|---|---|---|---|
| User | Signup | Forever | Account deletion (cascade) |
| Child profile | Manual | Forever | Manual delete (stories retained) |
| Story | Generation | Forever (premium) / last 10 (free) | Manual or account deletion |
| Suggestions | Midnight cron | 7 days | Cron cleanup of rows > 7 days old |
| Story jobs | Generation start | 24 hours | Cron cleanup |
| Refresh tokens | Login | 30 days | Expiry or explicit logout |
| Telemetry events | Any event | 90 days | Cron cleanup of rows > 90 days old |
| Daily quota | First story of day | 24 hours | Cron cleanup of yesterday's rows |
| Illustrations | Generation | With story | Story deletion removes file from FS |

---

## 6. Performance Design

### 6.1 App Load < 1 Second

| Technique | Implementation |
|---|---|
| Pre-generated suggestions | Cached at midnight in `node-cache`; GET /suggestions returns cached JSON in < 1ms |
| MMKV on mobile | Last-known suggestions written to MMKV; shown instantly on app open, refreshed in background |
| Stale-while-revalidate | React Query `staleTime: 5min` — shows cached data immediately, fetches fresh in background |
| Image caching | `expo-image` caches illustrations to device FS; loads instantly on revisit |
| Lazy screens | expo-router lazy-loads screens; only home screen JS loaded on startup |
| SQLite WAL mode | `PRAGMA journal_mode=WAL` — concurrent reads don't block writes |

### 6.2 Story Generation < 15 Seconds

| Technique | Implementation |
|---|---|
| Parallel AI calls | Story text and image prompt are fired **in parallel** using `Promise.all` after text arrives (image prompt derived from story) |
| Streaming text | GPT-4o response streamed to DB as it arrives; text displayed before image loads |
| Image download async | DALL-E returns a temporary URL; image downloaded + saved to FS async |
| Prompt efficiency | Story prompts tuned to ~200 tokens input → ~300 token output; minimises latency |
| Queue concurrency | Max 3 parallel AI requests; avoids OpenAI rate limit errors |

### 6.3 SQLite Optimisations

```sql
PRAGMA journal_mode = WAL;       -- concurrent reads
PRAGMA synchronous = NORMAL;     -- safe + faster than FULL
PRAGMA cache_size = -32000;      -- 32MB page cache
PRAGMA foreign_keys = ON;        -- enforce referential integrity
PRAGMA temp_store = MEMORY;      -- temp tables in RAM
```

---

## 7. Scalability Design

Although this session is local-only, the architecture is designed so scaling to 1M users requires **only infrastructure changes**, not code rewrites.

| Component | Local | Cloud-ready swap |
|---|---|---|
| Database | SQLite (file) | Change Drizzle connection to Supabase/PostgreSQL — schema is identical |
| Image storage | Local `uploads/` folder | Change `imageService.ts` to upload to S3 / Supabase Storage |
| In-memory cache | `node-cache` | Replace with `ioredis` pointing to Upstash Redis — same interface |
| Story queue | `p-queue` (in-process) | Replace with BullMQ + Redis for distributed workers |
| Auth | Local JWT | Add Supabase Auth adapter |
| Server | Single Express process | Containerise + deploy to Fly.io / Railway |
| Cron (midnight suggestions) | `setInterval` | Replace with Supabase cron / Upstash QStash |

**Abstraction points:** All external dependencies are hidden behind service modules (`imageService`, `cacheService`, `queueService`). Swapping providers = updating one file.

---

## 8. Security Design

### 8.1 API Key Protection

```
Mobile client ──never sees──► OPENAI_API_KEY
```
All AI calls happen server-side. The mobile client only sends activity inputs and receives story text + a local image URL. The API key lives in `.env` and is never transmitted to the client.

### 8.2 Authentication Security

| Threat | Mitigation |
|---|---|
| Password brute force | bcrypt cost factor 12 + per-IP rate limiting (100 req/15min) |
| Token theft | Access tokens expire in 15 min; stored in SecureStore (encrypted native storage) |
| Refresh token reuse | Tokens stored as bcrypt hash in DB; one-time use via revocation on refresh |
| JWT tampering | HS256 signed with 64-char random `JWT_SECRET` from `.env` |

### 8.3 Input Sanitisation

All free-text inputs (child name, activities, character) are:
1. Length-limited by Zod schema before processing (`max(50)`)
2. HTML-escaped before inclusion in share page HTML
3. Passed to OpenAI within a structured JSON payload — not string-interpolated into the system prompt

```typescript
// Safe prompt construction — activities injected as structured data, not raw string
const userMessage = JSON.stringify({
  childName: input.childName,      // max 50 chars, validated
  activities: input.activities,    // array of 3, each max 50 chars
  character: input.character,      // max 50 chars
  mood: input.mood,                // enum-validated
});
```

### 8.4 Data Isolation

- Every DB query includes `WHERE user_id = :userId` (from verified JWT)
- No user can access another user's stories, profiles, or suggestions
- Share links use UUID v4 tokens (122 bits of entropy — not guessable)
- Illustration file paths use UUID-based filenames, not predictable names

### 8.5 Content Safety

```typescript
// system prompt includes hard guardrails
const systemPrompt = `
You are a gentle bedtime story writer for toddlers aged 1-4.
STRICT RULES:
- No violence, no scary content, no conflict that isn't cheerfully resolved
- Story must end with the child character falling asleep
- Age-appropriate language only
- Story must be 200-300 words
- Return ONLY the story text, no JSON, no markdown
`;
```

OpenAI's built-in content moderation is a secondary layer on top of this.

---

## 9. Observability & Telemetry

### 9.1 Events Tracked

All events written to the `telemetry_events` table for later analysis against the PRD success metrics.

**Auth events:**
```
signup                    { method: 'email'|'google'|'apple' }
login                     { method }
logout                    {}
```

**Onboarding events:**
```
profile_created           { profileCount: number }
onboarding_skipped        {}
```

**Story generation events:**
```
story_generation_started  { profileId, mood, hasCustomCharacter }
story_generation_complete { storyId, durationMs, wordCount, promptTokens, completionTokens, costEstimateUsd }
story_generation_failed   { reason, durationMs }
story_viewed              { storyId, source: 'generated'|'history'|'suggestion' }
story_shared              { storyId }
story_deleted             { storyId }
story_regenerated         { originalStoryId }
```

**Suggestion events:**
```
suggestion_tapped         { suggestionId, position: 1-5, themeTag }
suggestions_refreshed     {}
```

**Quota events:**
```
quota_limit_hit           { storiesUsed: 3 }
paywall_shown             { trigger: 'quota'|'profile_limit'|'history_limit' }
upgrade_tapped            {}
```

**Performance events (auto-captured by middleware):**
```
api_request               { route, method, statusCode, durationMs }
```

### 9.2 Telemetry Middleware (Server)

```typescript
// middleware/telemetry.ts — wraps every route
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    recorder.track('api_request', req.user?.id, {
      route: req.route?.path,
      method: req.method,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
});
```

### 9.3 Success Metric Queries

Built-in SQL queries to evaluate PRD KPIs from the telemetry table:

```sql
-- Day-1 retention
SELECT
  COUNT(DISTINCT e2.user_id) * 100.0 / COUNT(DISTINCT e1.user_id) AS day1_retention_pct
FROM telemetry_events e1
LEFT JOIN telemetry_events e2
  ON e1.user_id = e2.user_id
  AND DATE(e2.created_at) = DATE(e1.created_at, '+1 day')
WHERE e1.event_name = 'signup';

-- Stories per DAU
SELECT
  DATE(created_at) AS day,
  COUNT(*) * 1.0 / COUNT(DISTINCT user_id) AS stories_per_dau
FROM telemetry_events
WHERE event_name = 'story_generation_complete'
GROUP BY day
ORDER BY day DESC;

-- Average story generation time (p50, p95)
SELECT
  AVG(duration_ms) AS p50_approx,
  MAX(CASE WHEN rn > 0.95 * total THEN duration_ms END) AS p95_approx
FROM (
  SELECT duration_ms,
         ROW_NUMBER() OVER (ORDER BY duration_ms) AS rn,
         COUNT(*) OVER () AS total
  FROM telemetry_events
  WHERE event_name = 'story_generation_complete'
);

-- Free → premium funnel
SELECT
  COUNT(CASE WHEN event_name = 'paywall_shown' THEN 1 END)  AS paywall_shown,
  COUNT(CASE WHEN event_name = 'upgrade_tapped' THEN 1 END)  AS upgrade_tapped,
  COUNT(CASE WHEN event_name = 'upgrade_tapped' THEN 1 END) * 100.0
    / COUNT(CASE WHEN event_name = 'paywall_shown' THEN 1 END) AS conversion_pct
FROM telemetry_events;

-- OpenAI cost estimate
SELECT
  DATE(created_at) AS day,
  SUM(CAST(json_extract(properties, '$.costEstimateUsd') AS REAL)) AS daily_cost_usd
FROM telemetry_events
WHERE event_name = 'story_generation_complete'
GROUP BY day
ORDER BY day DESC;
```

### 9.4 Structured Request Logging (morgan)

```
POST /stories/generate 200 12843ms — userId:abc123
GET  /suggestions      200 0ms      — userId:abc123 [cache:HIT]
GET  /stories/job/xyz  200 2ms      — status:done
```

---

## 10. AI Integration

### 10.1 Story Prompt Design

```typescript
const STORY_SYSTEM_PROMPT = `
You are a warm, gentle bedtime story writer for toddlers aged 1-4 years.

RULES (non-negotiable):
- Story length: exactly 200-300 words
- The child named {childName} is always the hero
- Naturally weave all 3 activities into the plot
- The cartoon character {character} appears as a friendly companion
- Story ends with {childName} happily falling asleep
- Tone: ${mood} (calming=soft and dreamy, silly=light giggles, adventurous=exciting but safe)
- No scary content. No unresolved conflict. No violence.
- Age-appropriate vocabulary only
- Return ONLY the story text — no title, no markdown
`;

const STORY_TITLE_PROMPT = `
Given this story text, write a magical 5-8 word title for it.
Return ONLY the title, nothing else.
`;
```

### 10.2 Image Prompt Design

```typescript
const buildImagePrompt = (childName: string, character: string, storyTitle: string) =>
  `Watercolor storybook illustration, soft warm colors, gentle and dreamy, ` +
  `suitable for a children's picture book. Shows a cute child named ${childName} ` +
  `and ${character} together in a magical scene. ` +
  `Stars and moon in background. ` +
  `No text in image. Warm pastel palette. Whimsical and friendly art style.`;
```

### 10.3 Cost Estimation (per story)

| Call | Model | Est. tokens | Est. cost |
|---|---|---|---|
| Story text | GPT-4o | ~400 in, ~280 out | ~$0.004 |
| Story title | GPT-4o | ~350 in, ~15 out | ~$0.002 |
| Daily suggestions (5) | GPT-4o | ~200 in, ~200 out | ~$0.002 |
| Illustration | DALL-E 3 1024×1024 | — | $0.040 |
| **Total per story** | | | **~$0.048** |

Break-even: 8 premium subscribers × $4.99 = $39.92 covers ~830 story generations/month.

---

## 11. Implementation Plan

### Phase 1 — Project Scaffold & Database (Day 1)

- [ ] `npm init` workspace root with `apps/mobile` and `apps/server`
- [ ] Set up Express + TypeScript server with `tsx` + `nodemon`
- [ ] Set up Expo project with `expo-router`
- [ ] Define Drizzle schema (all tables from §5.2)
- [ ] Run `drizzle-kit generate` → initial migration
- [ ] Apply SQLite PRAGMAs (WAL mode, cache, FK enforcement)
- [ ] Create `db/index.ts` singleton connection
- [ ] Verify DB creates cleanly: `npm run db:migrate`

**Exit criteria:** Server starts, DB file created, all tables exist.

---

### Phase 2 — Authentication (Day 1–2)

- [ ] `POST /auth/signup` — bcrypt hash, insert user, return tokens
- [ ] `POST /auth/login` — verify password, return tokens
- [ ] `POST /auth/refresh` — verify + rotate refresh token
- [ ] `POST /auth/logout` — revoke refresh token
- [ ] JWT auth middleware (`middleware/auth.ts`)
- [ ] Mobile: Welcome, Login, Signup screens (Moonlit night sky theme)
- [ ] Mobile: `expo-secure-store` token persistence
- [ ] Mobile: Axios interceptor for token refresh
- [ ] Mobile: `authStore` (Zustand)
- [ ] Mobile: Route protection (redirect to login if no token)

**Exit criteria:** Can sign up, log in, tokens refresh automatically, logout clears tokens.

---

### Phase 3 — Child Profiles (Day 2)

- [ ] `GET /profiles` — list all profiles for user
- [ ] `POST /profiles` — create profile (enforce free tier max=1 via quotaService)
- [ ] `PUT /profiles/:id` — update profile
- [ ] `DELETE /profiles/:id` — soft delete (stories retained)
- [ ] `PUT /profiles/:id/activate` — set as active profile
- [ ] Mobile: Profile list screen
- [ ] Mobile: Create/Edit profile form
- [ ] Mobile: Profile chip on home screen with switch
- [ ] Mobile: `profileStore` (Zustand)

**Exit criteria:** Can create, edit, delete, and switch child profiles.

---

### Phase 4 — Daily Suggestions (Day 3)

- [ ] `suggestionService.ts` — builds GPT-4o prompt with profile + season + recency context
- [ ] `GET /suggestions?profileId=:id` — returns today's 5 suggestions (cache-first)
- [ ] Midnight `setInterval` regenerator for all active profiles
- [ ] `node-cache` integration (`memCache.ts`)
- [ ] Mobile: Home screen — 5 story cards with title, teaser, theme badge
- [ ] Mobile: `useSuggestions` React Query hook (stale-while-revalidate)
- [ ] Mobile: MMKV write on fetch, read on cold start

**Exit criteria:** Home screen loads < 1s. 5 personalized story titles shown. Cache hit on second load.

---

### Phase 5 — Story Generation (Day 3–4) ← Core Feature

- [ ] `storyQueue.ts` — p-queue with priority lanes (free=0, premium=1, concurrency=3)
- [ ] `storyService.ts` — orchestrates GPT-4o story + title, then DALL-E 3 image
- [ ] `imageService.ts` — downloads DALL-E URL, saves to `uploads/{uuid}.png`, returns local path
- [ ] `storyJobs` DB table — tracks status (`queued → generating_text → generating_image → done`)
- [ ] `POST /stories/generate` — validates input, checks quota, enqueues job, returns `{ jobId }`
- [ ] `GET /stories/job/:id` — returns job status + storyId when done
- [ ] `GET /stories/:id` — returns full story with illustration URL
- [ ] `GET /uploads/:filename` — serves illustration files (static middleware)
- [ ] `quotaService.ts` — enforces 3 stories/day for free tier
- [ ] Telemetry: `story_generation_started`, `story_generation_complete`, `story_generation_failed`
- [ ] Mobile: Create story form (pre-filled from profile)
- [ ] Mobile: Loading screen with moon animation + rotating copy
- [ ] Mobile: Story view screen (illustration + title + body + action buttons)
- [ ] Mobile: Polling hook (`useStoryJob`) — polls every 2s, stops on done/failed
- [ ] Mobile: Auto-save to MMKV on story received

**Exit criteria:** Full flow works — form → loading → story with illustration. Generation < 15s.

---

### Phase 6 — Story History (Day 4)

- [ ] `GET /stories?profileId=:id&limit=:n&offset=:n` — paginated, soft-delete filtered
- [ ] Free tier: query limited to most recent 10 stories
- [ ] Mobile: Library screen — scrollable list with thumbnail, title, date
- [ ] Mobile: Tap story → story view (loaded from cache or API)
- [ ] Mobile: Delete story (with confirmation) → `DELETE /stories/:id`
- [ ] Mobile: `useStories` React Query hook with infinite scroll

**Exit criteria:** All generated stories visible in library. Free tier shows only last 10.

---

### Phase 7 — Story Sharing (Day 5)

- [ ] `POST /stories/:id/share` — generate UUID share token, set 30-day expiry
- [ ] `GET /s/:token` — public endpoint, server-side renders HTML share page (no auth)
- [ ] Share page: night-sky themed HTML, illustration + title + story text
- [ ] Mobile: Share button → `expo-sharing` native sheet with share URL
- [ ] Handle expired link gracefully (friendly 404 page)

**Exit criteria:** Share link opens in browser, shows story without login. Expired links show friendly message.

---

### Phase 8 — Freemium & Quota (Day 5)

- [ ] `quotaService.ts` fully enforced on all quota-gated endpoints
- [ ] `GET /quota` — returns `{ storiesUsed, storiesLimit, tier }`
- [ ] Paywall logic: block profile creation at limit, story generation at limit, history beyond 10
- [ ] Mobile: Paywall bottom sheet component (non-blocking, dismissible)
- [ ] Mobile: Quota indicator on home screen ("2 free stories left today")
- [ ] Mock premium upgrade endpoint `POST /subscriptions/mock-upgrade` for local testing

**Exit criteria:** Free tier limits enforced. Paywall shown at right moments. Mock upgrade unlocks all features.

---

### Phase 9 — Observability & Telemetry (Day 5–6)

- [ ] `recorder.ts` — async telemetry writer (fire-and-forget, never blocks request)
- [ ] Wire all events from §9.1 into respective services and routes
- [ ] Telemetry middleware on all routes (request duration)
- [ ] `GET /admin/metrics` endpoint — runs §9.3 SQL queries, returns JSON (local dev only)
- [ ] Structured logging with morgan + custom format
- [ ] Error logging: unhandled rejections → log to console + `telemetry_events`

**Exit criteria:** Every user action produces a telemetry event. Metrics endpoint returns meaningful data.

---

### Phase 10 — UI Polish & Night Sky Theme (Day 6)

- [ ] Design system: `theme.ts` — colors, fonts, spacing (from Prototype 1)
- [ ] `Stars.tsx` component — randomly generated, twinkling animated stars (React Native Animated / Reanimated)
- [ ] Nebula gradient background (Linear Gradient)
- [ ] All screens match Prototype 1 design exactly
- [ ] `MoonLoader.tsx` — floating moon animation on loading screen
- [ ] Smooth screen transitions
- [ ] Empty states (no stories yet, no profiles)
- [ ] Error states (network error, AI failure)
- [ ] Accessibility: minimum tap targets 44pt, dynamic font size support

**Exit criteria:** App looks and feels like Prototype 1. All interactive states handled.

---

### Phase 11 — End-to-End Testing & Hardening (Day 7)

- [ ] Walk through every user journey from PRD §12 end-to-end
- [ ] Test all corner cases from PRD §16
- [ ] Verify quota enforcement edge cases (retry after failure doesn't double-count)
- [ ] Test share link expiry
- [ ] Test offline behaviour (cached stories load, graceful error when no network)
- [ ] Test mock premium upgrade and downgrade
- [ ] Verify all telemetry events fire correctly
- [ ] Run metrics query and confirm data looks correct

---

### Milestone Summary

| Day | Deliverable |
|---|---|
| 1 | Scaffold + DB + Auth |
| 2 | Child profiles + Profile management UI |
| 3 | Daily suggestions (cached) + Home screen |
| 4 | Story generation (core feature) + Story view |
| 5 | Library + Sharing + Freemium |
| 6 | Telemetry + Night sky UI polish |
| 7 | E2E testing + hardening |

---

### Environment Variables (.env)

```bash
# OpenAI
OPENAI_API_KEY=sk-...

# Auth
JWT_SECRET=<64-char random string>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

# Server
PORT=3000
NODE_ENV=development

# Storage
UPLOADS_DIR=./uploads

# API base (used by mobile client)
API_BASE_URL=http://localhost:3000
```

---

*End of Architecture Design & Implementation Plan v1.0*
