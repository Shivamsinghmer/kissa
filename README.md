# Kissa

Build a remembered place together. Day 1 is a single-browser courtyard prototype for Sarvam’s Call Family More track.

## Local setup

Use Node 24 and npm. Run npm ci and npm run dev, then open http://localhost:3000 in a WebGL-capable browser. No credentials needed. Run npm test and npm run build for verification. Enable the reminder in a fresh clone with git config --local core.hooksPath hooks if you have no existing hook manager.

Choose “Ek bada aangan tha”, press the arrow and keep the preview. Add three walls and a neem with two charpais. Drag to orbit, scroll to zoom, undo to revert. The local parser recognizes selected English, Hindi and Hinglish keywords. Without Supabase auth configured, approved asset IDs and undo history persist in this browser. Other people using this browser profile can see the layout. Undo all changes to clear it. Pending previews, text and audio are never written to this cache.

## Optional live development

Copy .env.example to .env.local. Restart after changes. Use fictional inputs.

- Set SARVAM_API_KEY server-side for [105B](https://docs.sarvam.ai/api/token-factory/chat-completions), [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras) and [Translate](https://docs.sarvam.ai/api/api-guides-tutorials/models/sarvam-translate). Selecting audio sends it immediately. Live mode consumes credits. Keep it local until access and quota controls land.
- For host login set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from a development project. Enable email OTP and include {{ .Token }} in the signup and login email templates. Apply supabase/migrations/202612250001_rooms.sql once in the development SQL editor. Login alone does not persist scenes. Never use a service role key in the browser.

## Team index

[Handoff](HANDOFF.md) · [Tasks](TASKS.md) · [Scoring and X](HACKATHON.md) · [Original plan](PLAN.md) · [Architecture](ARCHITECTURE.md) · [Full flow](FLOW.md) · [Approvals](REVIEW.md) · [Testing](TESTING.md) · [Agent instructions](AGENTS.md)

