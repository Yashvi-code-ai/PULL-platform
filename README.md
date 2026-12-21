# PULL — Find People, Not Profiles.

PULL is an intent-first people discovery and collaboration platform for university students. Instead of asking users to browse profiles, PULL starts with what they want to accomplish and helps them find people with complementary skills, availability and interests.

## Run locally

1. Install Node.js 18.17 or later.
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Open [http://localhost:3000](http://localhost:3000).

## Current demo experience

- Responsive PULL workspace with desktop sidebar and mobile navigation.
- Intent composer and Create a PULL modal.
- Demo matching cards with explainable match reasons.
- Discover filters and searchable people.
- Interest / invite feedback, Quick Meet simulation and chat interaction.
- Team workspace with addable tasks and task status movement.
- Notifications, student profile, collaboration reputation and campus activity.

## Architecture notes

The current release is a client-side demo with realistic seed data and local UI state. Authentication, university email verification, persistence, realtime chat and actual video meetings require a backend integration. The UI is intentionally organized around reusable page-level and card components so a typed API/service layer and Supabase can replace the demo state in a later iteration.

## Product priorities

The primary product loop is: Create PULL → understand intent → meet relevant people → Quick Meet → form a team → collaborate → build reputation.
