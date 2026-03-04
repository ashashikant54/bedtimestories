# Moonlit — Bedtime Stories App

AI-generated personalised bedtime stories for children. Built with React Native (Expo) + Node.js + OpenAI.

## Prerequisites

- Node.js 20+
- npm 10+
- Expo Go app on your phone **or** an Android/iOS emulator
- OpenAI API key

## Quick Start

### 1. Install dependencies

```bash
cd bedtimestories
npm install
cd apps/server && npm install
cd ../mobile && npm install
```

### 2. Configure the server

```bash
cp apps/server/.env.example apps/server/.env
# Edit apps/server/.env and set your OPENAI_API_KEY
```

### 3. Start the API server

```bash
cd apps/server
npm run dev
```

Server starts on `http://localhost:3000`. Database is auto-migrated on first run.

### 4. Start the mobile app

```bash
cd apps/mobile
npm start
```

Scan the QR code with **Expo Go** (physical device) or press `a` for Android emulator / `i` for iOS simulator.

> **Android emulator**: API_URL is pre-set to `http://10.0.2.2:3000`  
> **iOS simulator**: change `API_URL` in `src/constants/theme.ts` to `http://localhost:3000`  
> **Physical device**: change `API_URL` to your machine's local IP, e.g. `http://192.168.1.x:3000`

## Project Structure

```
bedtimestories/
├── apps/
│   ├── server/          # Express + Drizzle + OpenAI backend
│   │   ├── src/
│   │   │   ├── db/       # Schema, migrations, libsql client
│   │   │   ├── routes/   # auth, profiles, stories, suggestions, share, quota
│   │   │   ├── services/ # storyService, authService, quotaService, imageService, suggestionService
│   │   │   ├── queue/    # p-queue async job processing
│   │   │   └── index.ts  # Express bootstrap
│   │   └── .env          # API keys (never committed)
│   └── mobile/          # Expo React Native app
│       └── src/
│           ├── screens/  # Login, Home, Create, Loading, View, Library, Profiles, Paywall
│           ├── components/NightBackground.tsx
│           ├── constants/theme.ts
│           └── lib/api.ts
├── PRD.md
└── ARCHITECTURE.md
```

## Freemium Model (local dev)

- Free tier: 3 stories/day, 1 child profile, 10 story history
- Hit **Upgrade to Premium** → calls `POST /quota/mock-upgrade` (no real payment)
- Premium: unlimited stories, 5 profiles, full history

## Admin Metrics

```
GET http://localhost:3000/admin/metrics
```

Returns aggregated telemetry: total users/stories, AI latency, daily funnel, estimated costs.
