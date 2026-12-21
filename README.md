# Pull — Find People, Not Profiles.

Pull is an intent-first people discovery and connection platform. Users describe what they want to make happen, discover relevant collaborators, send a Pull, connect, chat and propose a Quick Meet.

## Stack
- Next.js 14 App Router, React 18 and TypeScript
- Supabase Auth and Postgres with Row Level Security
- Supabase Realtime for live message inserts
- Zod validation, Vitest tests and GitHub Actions CI

## Implemented product flows
- Public landing page, sign up, login, logout, email confirmation callback, Google OAuth, forgot password and password reset
- Progressive onboarding and editable user profiles
- Multiple intents with one active intent, pause, switch and delete
- Authenticated discovery, search and transparent rule-based matching
- Pull requests with optional message, received/sent views, accept, decline and cancel
- Connections, profile detail, persistent one-to-one chat and Realtime message updates
- Quick Meet proposal, date/time/duration, accept/decline/cancel and external meeting URL
- In-app notifications, unread state and mark-as-read
- Block/report safety flows, connection removal and confirmed account deletion
- Responsive desktop/mobile workspace, loading, empty and error states

Matching is deliberately rule-based and explainable. It considers skills and offerings, role alignment, interests, location and meeting preference. It does not claim to use AI.

## Required setup
1. Create a Supabase project at https://supabase.com.
2. Copy .env.example to .env.local and set:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

3. Install dependencies and apply all database migrations:
```bash
npm install
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

You may alternatively run every SQL file in supabase/migrations in numeric order using the Supabase SQL Editor. Do not skip later migrations; they add notification permissions, stricter grants and database-backed rate limiting.

4. In Supabase Authentication URL Configuration, set your Site URL and allow http://localhost:3000/auth/callback, http://localhost:3000/auth/reset, https://YOUR_DOMAIN/auth/callback and https://YOUR_DOMAIN/auth/reset.
5. For Google sign-in, enable Google under Supabase Authentication → Providers and add the OAuth client ID and secret in Supabase. The app uses Supabase OAuth; provider credentials are required.
6. Configure SMTP and the email confirmation/password recovery templates in Supabase Auth for reliable email delivery.

## Run locally
```bash
npm run dev
```
Open http://localhost:3000.

## Optional demo seed
The seed script creates four realistic demo users in a development Supabase project. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and PULL_DEMO_PASSWORD, then run:
```bash
npm run seed
```
Demo emails: riya@pull.demo, aarav@pull.demo, kabir@pull.demo and ananya@pull.demo. All use the PULL_DEMO_PASSWORD you supply. Never run demo seeding against a production project. The service-role key bypasses RLS and must remain server-side.

## Environment variables
| Variable | Required | Purpose |
| --- | --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Yes | Supabase project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Yes | Public Supabase key; RLS protects data |
| NEXT_PUBLIC_APP_URL | Yes for deployment | Canonical deployed origin |
| SUPABASE_SERVICE_ROLE_KEY | For account deletion and seeding | Server-only privileged key |
| DAILY_API_KEY / DAILY_DOMAIN | Optional | Reserved for future managed video rooms |

Quick Meet is a persisted scheduling workflow and supports an external meeting URL. It does not pretend to create a video room when a provider is not configured.

## Commands
```bash
npm run dev        # development server
npm run typecheck  # TypeScript checks
npm run lint       # Next.js ESLint checks
npm test           # matching unit tests
npm run build      # production build
npm start          # production server
```

GitHub Actions runs typecheck, lint, tests and build on pushes and pull requests to main.

## Database model
Migrations create profiles, intents, pull_requests, connections, conversations, messages, meetings, notifications, blocks, reports, analytics_events and rate_limits. The initial migration enables RLS and creates the profile-on-signup trigger. The accept_pull database function atomically accepts a pending Pull, creates a connection and conversation, and notifies the sender.

## Deployment
Deploy to Vercel or another Next.js-compatible host. Set the environment variables, apply all Supabase migrations, configure Supabase Auth redirect URLs and email/Google providers, and verify Realtime is enabled. The Supabase project and provider credentials are external infrastructure and must be configured by the owner.

## Security and operational notes
- RLS is enabled for user-owned and participant-owned records. Discovery is available to authenticated users and excludes blocked profiles.
- API handlers verify the Supabase session and validate user input with Zod.
- Mutating API requests use a database-backed per-user rate limit.
- A server-only service-role key is required for self-service account deletion. Without it, the endpoint returns a clear configuration error.
- Reports are stored for moderation review; a human moderation console and escalation operation are not included.
- Realtime chat requires Supabase Realtime to be enabled; migrations add message and notification tables to the realtime publication.
- Native video calling, calendar-provider sync, push/email notification delivery and media upload storage require additional provider configuration and are not represented as implemented.
- Do not call this deployment production-certified until the owner configures Supabase, applies migrations, tests email/OAuth providers, runs CI and completes a deployment/security review.

## Project structure
- app/api/platform — authenticated platform API
- app/api/account — confirmed account deletion
- app/auth — authentication and password recovery
- app/dashboard — authenticated product workspace
- app/onboarding — progressive profile setup
- lib/matching.ts — transparent matching score
- lib/validation.ts — Zod schemas
- lib/supabase — browser and server clients
- supabase/migrations — schema, RLS and rate-limit migrations
- scripts/seed.ts — optional development seed
- tests — matching unit tests
