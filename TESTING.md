# Verification

Run `npm run verify` for the complete suite. Browser tests set KISSA_FIXTURE_MODE=1 on the server, including when public Supabase configuration was present at build time. The CI workflow needs no repository secrets. For a live check, use the normal development server with the fixture override removed.

Run npm test, npm run build and npx playwright test (installed Chrome, port 3189, fixture mode). Confirm the canvas loads, proposals can be discarded or accepted and the language switch and undo work. Inspect the miniature at 390 and 1280 pixels. Verify reduced motion with OS settings.

## Live checks still required

1. Configure .env.local and restart on loopback. Verify Sarvam status. Use a fictional short Hindi audio clip under 30 seconds. Check the editable Saaras transcript. Correct names and request an English caption. Compare meaning with a fluent speaker.
2. Preview “आँगन में नीम था” with 105B. Confirm both assets and discard. Repeat with an invalid key and verify failure leaves accepted state intact. Track model, latency, status and actual credit delta privately.
3. With a development Supabase project verify code issuance, bad OTP, valid OTP and logout. Create a room as host via the Supabase client. Verify another identity cannot select it or write a revision. Never test on real family data.
4. Before deployment test guest expiry, replay, revoked access, conflicting approvals, reconnect, deletion, microphone denial and missing models. Use PLAN §10 for thresholds. Track API compatibility separately from human language review.

## Family session log template

Date / anonymous session ID / language / device / task / outcome / time / observed confusion / fix owner / retest. Obtain consent before storing any media. Do not commit identifiable observations.
