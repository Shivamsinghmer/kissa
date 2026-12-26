# Architecture approval · draft 1

Read [system design](ARCHITECTURE.md), [full flow](FLOW.md) and [test plan](TESTING.md). Review this revision in a branch or PR. Record name, date, commit, decision and blocking issues below. Decisions are pending until recorded by the participants.

| Reviewer | Decision requested | Decision / evidence |
|---|---|---|
| Shivam Singh Mer | Grid, models and editor interaction | Approved the practice editor architecture on 26 Dec 2026 at [df8d15d](https://github.com/Shivamsinghmer/kissa/commit/df8d15d). [Physical phone verification](team/SHIVAM.md#two-device-check--dec-26) passed. Live access policy awaits review. |
| Nandi | OTP, invite redemption, RLS, quota and revision transaction | Pending |
| Anshika | Transcript corrections, caption fallback and consent wording | Pending |
| Janvi | Demo scope, privacy, evidence and sprint deadlines | Pending |

### Shivam’s decision · 26 December 2026

Keep the 25 cm placement grid, stable object IDs, [original models](components/scene/models/README.md) and explicit preview before acceptance. Reject stale writes and verify the saved layout after decisions. [PR #23](https://github.com/Shivamsinghmer/kissa/pull/23) includes the host and guest test in one browser profile at a 390 × 844 guest viewport. This approval covers the practice architecture. [The two-device check](team/SHIVAM.md#two-device-check--dec-26) used a real one-use invite and separate signed-in sessions.

### Decision for Nandi · pending

The implementation on [#26](https://github.com/Shivamsinghmer/kissa/pull/26) allows **any active member** to share, accept, discard and undo, including deciding their own proposal. Only a host can invite. There is no age check or separate reviewer requirement. Confirm this policy or specify which actions require a host. A revoked account was denied all five editor actions in the isolated test. Keep hosted writes off pending review.

The [candidate trigger](docs/review/shivam/layout-geometry.sql) validates rotated furniture footprints, collisions, door clearance and opening bounds at write time. It does not change grants, repair existing records or replace an applied migration. For a clean reproduction, apply all seven migrations in order to a disposable development database, then the candidate trigger. Run [the original editor test](supabase/tests/editor_layouts.sql) and [the journey test](docs/review/shivam/room-journey.sql). Both tests roll back their fixtures. Review before promoting the trigger to a new migration.

Resolve before shared editing. Can any active adult member approve a proposal, or only the host? Proposed default is any editor for additions, host for access changes and contributor for story deletion. Should a rejected change remain visible? Proposed default is to discard the preview without retaining raw speech.

Record changes requested with owner, due date and retest evidence. Update this revision when scope or access rules change. Approval here does not publish anything.
