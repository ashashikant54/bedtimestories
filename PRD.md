# Product Requirements Document (PRD)
## BedtimeStories — AI-Powered Personalized Bedtime Stories for Parents

**Version:** 1.0 (MVP)
**Date:** 2026-03-03
**Status:** Draft

---

## Table of Contents
1. Overview
2. Personas & User Journeys
3. Platform
4. User Authentication
5. MVP Scope
6. Core Features
7. Monetization
8. UI Style & Design Language
9. Technical Architecture
10. Security & Privacy
11. Performance Requirements
12. User Flows
13. Screen Inventory
14. Out of Scope (Post-MVP)
15. Success Metrics
16. Corner Cases
17. Open Questions

---

## 1. Overview

### 1.1 Product Summary
BedtimeStories is a mobile app (iOS + Android) that helps tired parents instantly generate short, creative, personalized bedtime stories for their toddlers. With one tap, a parent can create a unique story featuring their child's name, their day's activities, and any cartoon character — paired with an AI-generated illustration.

### 1.2 Problem Statement
After a full day of work, parents struggle to come up with fresh, engaging bedtime stories for their toddlers every night. Repeating the same stories leads to boredom, and creative storytelling under fatigue is mentally draining. There is no quick, personalized, and child-specific story tool designed for this exact parenting moment.

**Pain points:**
- Parents feel guilty repeating the same stories night after night
- Improvising creative stories while exhausted is mentally taxing
- Existing apps (YouTube, Netflix) are screen-heavy and stimulating — the opposite of bedtime
- Generic story apps don't know the child's name, personality, or daily experiences

### 1.3 Goals (MVP)
- Enable a parent to generate a personalized story in under 60 seconds
- App loads within 1 second on first open
- Support up to 1 million concurrent users
- Keep all child data private and secure
- Minimize monthly running cost — break even at fewer than 10 paying subscribers

---

## 2. Personas & User Journeys

### Persona 1 — "The Exhausted Working Parent"
**Name:** Arjun, 34
**Role:** Software engineer, father of a 3-year-old daughter (Mia)
**Device:** iPhone 14
**Context:** Gets home at 7:30pm, bathes daughter, and now it's 8:15pm — she wants a story before sleep.

**Needs:**
- A story instantly, with minimal typing
- Story features Mia's name and her cartoon obsession (Bluey)
- Something new every night — she gets bored of repeats

**Frustrations:**
- Too tired to think creatively
- Existing apps are either books (not interactive) or video (too stimulating)

**Key User Journey:**
```
Opens app (returning user)
→ Home screen loads in <1 sec, shows 5 titles personalized to Mia
→ Taps "Create Story" (knows he wants Mia's activities in it)
→ Form is pre-filled with Mia's name and "Bluey"
→ Types 3 activities: "went to daycare", "ate pasta", "drew a rainbow"
→ Taps "Generate Story" — waits ~12 seconds
→ Reads story aloud to Mia while she looks at the illustration
→ Mia falls asleep. Arjun closes app.
→ Story auto-saved. He'll find it later in History.
```

**Success for Arjun:** Daughter is happy, he felt like a great storyteller, took less than 2 minutes.

---

### Persona 2 — "The First-Time User / Skeptical Parent"
**Name:** Sara, 29
**Role:** Teacher, mother of an 18-month-old boy (Leo)
**Device:** Samsung Galaxy S22
**Context:** Heard about the app from a friend, trying it for the first time tonight.

**Needs:**
- Frictionless onboarding — doesn't want to spend 5 minutes setting up
- Proof that the app works before committing to a subscription
- Short story appropriate for a very young toddler

**Frustrations:**
- Skeptical of AI-generated content being "weird" or inappropriate
- Doesn't want to hand over lots of personal data upfront

**Key User Journey:**
```
Downloads app
→ Onboarding: signs in with Google (1 tap)
→ Prompted to create child profile: enters "Leo", age 18 months, "CoComelon" as character
→ Home screen: sees 5 story title suggestions tailored to Leo
→ Curious — taps one of the 5 suggested titles
→ Story generates with illustration — reads it, impressed
→ Uses 1 more free story by creating a personalized one
→ Day 3: hits the 3-story free limit
→ Sees soft paywall: "Unlock unlimited stories for $4.99/month"
→ Converts to premium
```

**Success for Sara:** Story was age-appropriate, fun, not weird. She trusted the app enough to pay.

---

### Persona 3 — "The Grandparent Sharer"
**Name:** Priya, 62
**Role:** Retired grandmother, visits grandkids on weekends
**Device:** iPad (uses app via shared family account)
**Context:** Her daughter (Arjun's wife) shares a story link with her via WhatsApp.

**Needs:**
- No app download required — just read the story
- Story link works easily on her browser
- Simple, readable layout — large text

**Key User Journey:**
```
Receives WhatsApp message: "Mom, read this story we made for Mia tonight!"
→ Taps shared link → opens in Safari/Chrome
→ Sees illustration + story title + full text
→ Reads it, smiles, replies "That's so cute!"
→ No account needed, no install required
```

**Success for Priya:** She felt included in her granddaughter's bedtime, zero friction.

---

## 3. Platform

| Attribute | Decision |
|---|---|
| Platform | Mobile only |
| OS | iOS + Android |
| Framework | React Native + Expo (single codebase, both platforms) |
| Minimum OS | iOS 15+, Android 10+ |
| Story Share View | Responsive web page (no app required to view) |

---

## 4. User Authentication

### 4.1 Sign-Up / Login Methods
- Google Sign-In (OAuth 2.0)
- Apple Sign-In (mandatory for iOS App Store compliance)
- Email + Password

### 4.2 Rules
- An account is **required** to use the app
- Auth handled via a managed provider (Supabase Auth) — no custom auth
- JWT tokens for session management (short expiry + refresh token)
- Password reset via email link
- Session persists across app closes — user stays logged in

### 4.3 Onboarding Flow
```
Splash Screen (< 1 sec)
    → Welcome Screen: [Continue with Google] [Continue with Apple] [Email]
    → "Set up your first child's profile" (guided step — name, age, fav character)
        → [Skip for now] option
    → Home Screen
```

---

## 5. MVP Scope

### 5.1 What IS in MVP

| # | Feature | Priority |
|---|---|---|
| 1 | User authentication (Google, Apple, Email) | P0 |
| 2 | Child profile creation & management (up to 5) | P0 |
| 3 | 5 personalized + seasonal daily story title suggestions | P0 |
| 4 | Personalized story generator (name + 3 activities + character) | P0 |
| 5 | AI-generated illustration per story | P0 |
| 6 | Story mood selector (Silly / Adventurous / Calming) | P1 |
| 7 | Auto-save story history per child profile | P0 |
| 8 | Story sharing via link (web view, no login required) | P1 |
| 9 | Freemium model (3 free stories/day, premium subscription) | P0 |
| 10 | In-app subscription (RevenueCat, App Store + Play Store) | P0 |
| 11 | Settings: account, subscription management, delete account | P1 |

### 5.2 What is NOT in MVP (explicitly deferred)

| Feature | Status |
|---|---|
| Audio narration / TTS | v2 |
| Offline story generation | v2 |
| Voice input for activities | v2 |
| Multiple illustrations per story | v2 |
| Community / social features | v3 |
| Multi-language support | v2 |
| Web app | v2 |
| Push notifications (bedtime reminders) | v2 |
| Story editing by parent | v2 |
| Custom illustration style picker | v2 |

### 5.3 MVP Definition of Done
The MVP is considered shippable when:
- [ ] A new user can sign up, create a profile, and generate a personalized story in < 2 minutes
- [ ] Story + illustration generated in < 15 seconds
- [ ] App cold start < 1 second
- [ ] Free tier limits enforced correctly
- [ ] Subscription purchase flow works on both iOS and Android
- [ ] Story auto-saved to history
- [ ] Share link works in a browser without login
- [ ] App passes Apple App Store and Google Play Store review

---

## 6. Core Features

### 6.1 Feature: Home Screen — 5 Daily Story Suggestions

**Description:**
Every day, the home screen displays 5 AI-generated story titles personalized for each child profile and aware of seasonal/thematic context.

**Behavior:**
- Titles refresh once per day (midnight local time)
- Titles based on the **active/selected profile**
- Titles factor in:
  - Child's age and saved favorite character
  - Day of week (lighter themes on weekends)
  - Season and holidays (Halloween in October, Christmas in December)
  - Previously read stories (no repeat themes within 7 days)
- Tapping a title immediately generates the full story + illustration

**UI Elements:**
- Story card: title + one-line teaser
- Theme badge: "Adventure", "Friendship", "Silly", etc.
- "Refresh titles" button (counts against free story quota)
- Active child profile chip at top (tap to switch)

**Acceptance Criteria:**
- [ ] 5 titles load within 1 second (pre-generated server-side at midnight, cached)
- [ ] No repeat titles within a 7-day window per child
- [ ] Seasonal themes apply automatically based on device date

---

### 6.2 Feature: Personalized Story Generator (Core Feature)

**Description:**
Parent fills in a short form and receives a unique ~200–300 word story with an AI-generated illustration in under 15 seconds.

**Input Form Fields:**

| Field | Type | Required | Notes |
|---|---|---|---|
| Child's name | Auto-filled from profile | Yes | Editable per session |
| Thing 1 they did today | Free text (max 50 chars) | Yes | e.g., "went to the park" |
| Thing 2 they did today | Free text (max 50 chars) | Yes | e.g., "ate ice cream" |
| Thing 3 they did today | Free text (max 50 chars) | Yes | e.g., "played with blocks" |
| Favorite cartoon character | Free text (max 50 chars) | Yes | Auto-filled from profile, editable |
| Story mood | Single select chip | No | Silly / Adventurous / Calming (default: Calming) |

**Story Generation Rules:**
- Length: 200–300 words, ~2 min read
- Tone: warm, gentle, age-appropriate for toddlers (1–4 yrs)
- Structure: Beginning (child + character meet) → Middle (3 activities woven in) → End (happy, sleepy conclusion)
- Child is always the **hero**
- Story ends with child going to sleep (reinforces bedtime)
- No scary content, no conflict that isn't cheerfully resolved

**Illustration Generation Rules:**
- 1 illustration per story (cover image)
- Storybook art style (warm, soft colors, illustrated — not photorealistic)
- Depicts child character + cartoon character
- Min 512×512, displayed full-width at top of story

**Output Screen:**
- Illustration (top, full-width)
- Story title (bold, large)
- Story text (min 18sp font, comfortable line height)
- Action buttons: [Share] [Regenerate]
- Story auto-saved (no manual save needed)

**Acceptance Criteria:**
- [ ] Story generated and displayed within 15 seconds
- [ ] Illustration appears with story
- [ ] All 3 activities incorporated into story
- [ ] Story ends with sleep/bedtime conclusion
- [ ] Story word count between 200–300

---

### 6.3 Feature: Child Profiles

| Field | Type | Notes |
|---|---|---|
| Child's name | Text | Required |
| Date of birth | Date picker | Drives age-adaptive theming |
| Favorite cartoon character | Free text | Pre-fills story generator |
| Avatar color | Color chip picker | Visual profile identifier in UI |

**Rules:**
- Max 5 profiles per account (free: 1, premium: 5)
- Active profile shown on home screen
- Switching profiles refreshes daily suggestions
- Deleting a profile does NOT delete its saved stories

---

### 6.4 Feature: Story History

- All stories auto-saved per child profile
- Reverse chronological order
- Each entry: thumbnail illustration + title + date
- Full story available offline after first load (local cache)
- Delete story: requires confirmation, permanent

**Free tier:** Last 10 stories only
**Premium:** Unlimited history

---

### 6.5 Feature: Story Sharing

- Share button on story output screen
- Generates a unique UUID-based shareable link
- Link opens a responsive web page: illustration + title + text
- No login required to view
- Link expires after 30 days
- Shared view: read-only, no story generation on shared page

---

## 7. Monetization — Freemium Model

### 7.1 Tier Comparison

| Feature | Free | Premium |
|---|---|---|
| Personalized stories/day | 3 | Unlimited |
| Suggested story titles | 5/day | 5/day |
| Child profiles | 1 | Up to 5 |
| Story history | Last 10 | Unlimited |
| Illustrations | Yes | Yes |
| Story sharing | Yes | Yes |
| Priority generation queue | No | Yes |
| Price | $0 | $4.99/mo or $39.99/yr |

### 7.2 Upgrade Prompt Triggers
- Free user hits 3rd story generation of the day
- Free user attempts to create a 2nd child profile
- Free user attempts to view story #11+ in history
- Prompt style: bottom sheet — non-blocking, dismissible

### 7.3 Payment Infrastructure
- RevenueCat SDK (handles entitlements across iOS + Android)
- iOS: Apple In-App Purchase
- Android: Google Play Billing
- No credit card stored in app

---

## 8. UI Style & Design Language

### 8.1 Overall Aesthetic
- **Theme:** Warm, dreamy, cozy — like a children's illustrated book
- **Mood:** Calm and inviting, not playful/noisy (bedtime context)
- **Target feel:** "Calm app at 8pm, not a game at 3pm"

### 8.2 Color Palette

| Role | Color | Notes |
|---|---|---|
| Primary | Deep Indigo `#3D2C8D` | Trust, calm, night sky |
| Secondary | Warm Amber `#F5A623` | Warmth, bedtime glow |
| Background | Soft Cream `#FFF8F0` | Easy on the eyes in low light |
| Surface | White `#FFFFFF` | Cards, input fields |
| Text Primary | Deep Slate `#1A1A2E` | High readability |
| Text Secondary | `#6B7280` | Subtitles, placeholders |
| Error | `#EF4444` | Minimal use |

### 8.3 Typography

| Role | Font | Size | Weight |
|---|---|---|---|
| Story title | Rounded serif (e.g., Nunito) | 24sp | Bold |
| Story body | Readable round sans (e.g., Nunito) | 18sp | Regular |
| UI labels | System font | 14–16sp | Medium |
| Buttons | System font | 16sp | SemiBold |

- Minimum story text size: **18sp** — comfortable to read in low light while holding a child

### 8.4 Illustration Style Directive (AI Prompt Standard)
All AI-generated illustrations should be prompted with:
> *"Watercolor storybook illustration, soft warm colors, gentle and dreamy, suitable for a children's picture book, no text in image, characters depicted in a friendly cartoon style"*

### 8.5 Motion & Animation
- Loading screen: gentle star/moon floating animation with rotating copy:
  - "Weaving your story..."
  - "Sprinkling some magic..."
  - "Almost ready..."
- Transitions: soft fade (not aggressive swipes)
- No loud or startling animations — this is a bedtime app

### 8.6 Dark Mode
- Support system dark mode
- Dark background: `#0F0E17` (deep night sky)
- Softer light text in dark mode to avoid eye strain at bedtime

### 8.7 Accessibility
- Minimum tap target: 44×44pt
- All images have alt text
- Font scaling: support iOS/Android dynamic type up to 150%
- High contrast mode supported

---

## 9. Technical Architecture

### 9.1 Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Mobile | React Native + Expo | Single codebase, iOS + Android |
| Backend | Supabase Edge Functions (Node.js) | Serverless, scales to zero, low cost |
| Database | Supabase (PostgreSQL) | Managed, RLS for row-level security |
| Auth | Supabase Auth | Google, Apple, Email built-in |
| AI Story Gen | OpenAI GPT-4o API | Best quality story output |
| AI Image Gen | OpenAI DALL-E 3 API | Storybook-style image consistency |
| File Storage | Supabase Storage (S3-compatible) | Store illustrations |
| CDN | Cloudflare | Global fast image delivery |
| Caching | Upstash Redis (serverless) | Cache daily title suggestions |
| Payments | RevenueCat | Cross-platform subscription management |
| Monitoring | Sentry | Crash reporting, error tracking |
| Analytics | PostHog (self-hostable) | User behavior, funnel analysis |

### 9.2 Scalability Design
- Daily story titles pre-generated at midnight, cached in Redis — **not generated per request**
- Story generation requests queued via job queue; premium = priority lane
- Generated illustrations stored permanently in CDN — never regenerated
- Stateless backend — horizontally scalable via Supabase Edge Functions
- Database uses Row Level Security (RLS) — users can only access their own data
- PgBouncer connection pooling (built into Supabase)

### 9.3 Data Model (Simplified)

```
users
  id, email, created_at, subscription_tier

child_profiles
  id, user_id, name, dob, fav_character, avatar_color

stories
  id, user_id, child_profile_id, title, body, illustration_url,
  mood, created_at, is_deleted

story_suggestions
  id, child_profile_id, title, teaser, theme, suggested_date

share_links
  id, story_id, token (UUID), expires_at, views
```

### 9.4 Estimated Running Cost

| Service | Est. Monthly Cost |
|---|---|
| Supabase Pro | $25 |
| OpenAI GPT-4o (per 1,000 stories ≈ $5) | Variable |
| OpenAI DALL-E 3 (per 1,000 images ≈ $40) | Variable |
| Upstash Redis | $0–10 |
| RevenueCat | Free up to $2.5k MRR |
| Cloudflare CDN | Free tier |
| Sentry | Free tier |
| **Base cost (0 users)** | **~$35/month** |
| **Break-even** | **~8 paying subscribers** |

---

## 10. Security & Privacy

### 10.1 Data Privacy
- Child profile data encrypted at rest (AES-256 via Supabase)
- Child data **never** used to train AI models (`user: false` flag in all OpenAI calls)
- No child data shared with third parties
- COPPA compliant — data belongs to the parent account
- GDPR ready: full data export and account deletion on request
- Privacy policy clearly states: "We never sell your data"

### 10.2 Security Measures
- All API endpoints require JWT authentication
- API rate limiting: max 10 story generation requests per user per hour
- All free-text inputs sanitized before being included in AI prompts
- No sensitive PII in AI prompts — only first name + short activity descriptions
- HTTPS enforced across all endpoints
- Share links use UUID v4 (non-guessable, non-sequential)
- Database RLS: users can only query/modify their own rows

### 10.3 Content Safety
- System prompt to AI includes strict guardrails: age-appropriate, no violence, no scary themes, no adult content
- OpenAI Moderation API run on all generated outputs before displaying
- User can report a story as inappropriate — flagged for human review
- Repeated policy violations → account review

---

## 11. Performance Requirements

| Metric | Target |
|---|---|
| App cold start to home screen | < 1 second |
| Home screen 5 titles load | < 1 second (Redis cache) |
| Story text generation | < 10 seconds |
| Story illustration generation | < 15 seconds (combined) |
| Story history screen load | < 1 second |
| Shared link web page load | < 2 seconds |
| API uptime | 99.9% |
| Max concurrent users supported | 1,000,000 |

---

## 12. User Flows

### 12.1 First-Time User
```
Download App
→ Splash Screen (logo + animation, < 1 sec)
→ Welcome: [Google] [Apple] [Email]
→ Auth complete
→ "Create your first child's profile" (name, DOB, fav character)
→ Home Screen (5 personalized titles appear)
```

### 12.2 Returning User — Personalized Story
```
Open App → Home Screen (< 1 sec)
→ Tap "Create Story"
→ Form pre-filled: child name + character
→ Type 3 activities (~20 seconds)
→ Select mood (optional)
→ Tap "Generate Story"
→ Loading screen (10–15 sec with gentle animation)
→ Story view: illustration + title + text
→ Read to child
→ Story auto-saved silently
```

### 12.3 Returning User — Browse Daily Suggestions
```
Open App → Home Screen
→ See 5 story titles
→ Tap a title
→ Loading screen
→ Story view
```

### 12.4 Grandparent Viewing a Shared Story
```
Receive link via WhatsApp / iMessage
→ Tap link → opens in browser (no app install)
→ See illustration + title + story text
→ Read it
```

### 12.5 Free User Hitting Paywall
```
Tap "Generate Story" (4th attempt today)
→ Bottom sheet appears: "You've used your 3 free stories today"
→ [Unlock Unlimited — $4.99/month] [Maybe Later]
→ If tapped: native in-app purchase flow (App Store / Play Store)
→ On success: story generates immediately
```

---

## 13. Screen Inventory (MVP)

| Screen | Description |
|---|---|
| Splash | Logo + soft animation |
| Welcome | Auth method selection |
| Auth — Email | Email + password form |
| Onboarding — Child Profile | Guided first profile creation |
| Home | 5 story cards + "Create Story" CTA + active profile chip |
| Create Story | Input form (activities, character, mood) |
| Story Loading | Animation + rotating copy |
| Story View | Illustration + title + text + Share button |
| Story History | Saved stories list (per child) |
| Child Profiles List | All profiles + Add/Edit/Delete |
| Edit Child Profile | Form: name, DOB, character, avatar |
| Settings | Account info, subscription, privacy, logout, delete account |
| Paywall | Premium upgrade screen |
| Shared Story (Web) | Responsive browser view of a story |

---

## 14. Out of Scope (Post-MVP)

| Feature | Target Version |
|---|---|
| Audio narration (TTS) | v2 |
| Offline story generation | v2 |
| Voice input for activities | v2 |
| Multiple illustrations per story | v2 |
| Bedtime reminder push notifications | v2 |
| Story editing by parent | v2 |
| Custom illustration style picker | v2 |
| Multi-language support | v2 |
| Social / community story feed | v3 |
| Web app version | v2 |
| Story series / multi-part stories | v3 |

---

## 15. Success Metrics

### 15.1 Business Metrics (90 days post-launch)

| Metric | Target |
|---|---|
| Total downloads | 1,000 |
| Day-1 retention | > 40% |
| Day-7 retention | > 20% |
| Day-30 retention | > 10% |
| Stories generated per DAU | > 1.5 |
| Free → Premium conversion rate | > 5% |
| Monthly Recurring Revenue (MRR) | > $500 |
| App Store rating | > 4.3 stars |
| Organic (word-of-mouth) installs | > 30% of total |

### 15.2 Technical Metrics

| Metric | Target |
|---|---|
| App cold start time | < 1 second (p95) |
| Story generation latency | < 15 seconds (p95) |
| API error rate | < 0.5% |
| Crash-free session rate | > 99% |
| Illustration generation success rate | > 98% |
| CDN cache hit rate (illustrations) | > 90% |
| API uptime | > 99.9% |
| Story content safety pass rate | > 99.9% (no inappropriate content shown) |
| Failed payment rate | < 3% |
| Data breach incidents | 0 |

---

## 16. Corner Cases

### 16.1 Story Generation Failures

| Scenario | Handling |
|---|---|
| OpenAI API timeout (> 20 sec) | Show error: "Story is taking longer than usual. Tap to retry." — do NOT charge against free quota |
| OpenAI API returns content policy violation | Re-prompt once automatically with sanitized inputs; if fails again, show: "We couldn't create that story. Try different activities." |
| Illustration fails but story succeeds | Show story text with a placeholder illustration (static default image). Do not block reading. |
| Both story and illustration fail | Show clear error with retry button. Do not count against daily limit. |
| User closes app during generation | Story generation continues server-side; result saved and shown in History when user returns. |

### 16.2 Free Tier Edge Cases

| Scenario | Handling |
|---|---|
| User generates 3rd story, it fails | Retry does not count as a new story — same quota slot |
| User tries to refresh daily titles (counts as a story?) | Refreshing titles does NOT count against story quota — only full story generation does |
| User changes device timezone to reset daily count | Daily quota resets at midnight UTC (server-side), not device time |
| Subscription lapses mid-session | On next app open, downgrade to free tier. Stories already generated remain accessible up to the 10-story limit. |
| User on free tier has 15 stories, then premium lapses | Stories 1–10 remain visible. Stories 11–15 hidden (not deleted) — restored if they re-subscribe. |

### 16.3 Child Profile Edge Cases

| Scenario | Handling |
|---|---|
| Parent deletes a child profile | Profile deleted, but all linked stories preserved under orphaned "Deleted Profile" label in history |
| Child's name contains special characters (e.g., "Zoë", "O'Brien") | Sanitized before AI prompt, passed correctly via Unicode support |
| Child's name is very long (> 30 chars) | Truncated to 30 chars in AI prompt |
| Free user already has 1 profile, tries to add 2nd | Prompt paywall; do not create the profile until subscription confirmed |

### 16.4 Sharing Edge Cases

| Scenario | Handling |
|---|---|
| Shared link is accessed after 30 days | Show friendly expiry page: "This story has expired. Ask the parent to reshare it." |
| Shared link story contains AI error content that passed filters | Report button available on shared web view; link can be deactivated by admin |
| User shares a story, then deletes it | Shared link returns 404 with friendly message |
| User generates same story configuration twice | New unique story generated each time (not deduplicated) |

### 16.5 Onboarding Edge Cases

| Scenario | Handling |
|---|---|
| User skips child profile creation | Home screen shows generic story suggestions; prompted again when tapping "Create Story" |
| Apple Sign-In hides email | Use Apple's anonymous relay email; linked to account — user can add email in settings |
| User creates account, then uninstalls and reinstalls | Account fully restored on login — all profiles and stories intact |
| Two parents share one account | Fully supported — same account, same profiles, stories sync across devices |

### 16.6 Content Edge Cases

| Scenario | Handling |
|---|---|
| Parent inputs activity with profanity | Input sanitized/filtered before sending to AI |
| Parent enters a harmful cartoon character (e.g., violent game character) | AI system prompt constrains all characters to behave in a gentle, child-appropriate way regardless of source |
| Story accidentally generates a scary ending | OpenAI moderation catches it; if not, user can report; retry gives a new story |
| Parent enters activity in a non-English language | Best-effort: AI will attempt to incorporate it; story generated in English |

---

## 17. Open Questions / Decisions Needed

| # | Question | Owner | Priority |
|---|---|---|---|
| 1 | Finalize AI illustration style prompt (watercolor vs. cartoon vs. storybook pastel) | Product | High |
| 2 | Should free users see an optional ad instead of the paywall? | Product | Medium |
| 3 | Final app name — "BedtimeStories" or a branded name (e.g., "Storysprout", "Moonlit")? | Founder | High |
| 4 | Is a marketing landing page needed at launch? | Founder | Medium |
| 5 | Age gate / parental consent flow required for COPPA compliance in target markets? | Legal | High |
| 6 | Should story quota refresh at midnight UTC or midnight local device time? | Engineering | Medium |
| 7 | Do we want a "rate this story" (thumbs up/down) to improve AI quality over time? | Product | Low |

---

*End of PRD v1.0*
