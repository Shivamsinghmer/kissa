# Architecture approval · draft 1

## Connected family home · review pending

The [release verification](TESTING.md#release-verification) adds two-account evidence and a fictional walkthrough. Each reviewer still needs to check the room and whole-place warnings, confirm the invitation boundary and record a decision. No review decision is inferred from automation.

[Candidate d6c2e4b](TESTING.md#day-5-release-evidence) passed CI and production checks. No new review decision has been reported. On a fresh home, follow [the rehearsal](DAY-5.md#two-distinct-runs). For each row below, record the reviewer, date, tested commit, decision and any blocker with retest evidence. Preserve prior decisions and distinguish practice from connected use.

For #72 and #73, check the localized notice **before** choosing a studio file, correct the transcript, and compare this action with separately consenting to share a family recording. Check original text on caption failure, the one-minute playback warning and the second-bed reply after reload.

Review the [Dec 28 release checks](TESTING.md#day-4-release-evidence) and [two-phone session](tests/usability/2026-12-28-family-session.md). The voice test covers a required written story and explicit consent. The storage checks cover expiry and removal separately. Each reviewer still needs to record their decision and the commit reviewed.

- Check the [revision and object identity contract](ARCHITECTURE.md#family-home-revision-contract) against a pre-existing room. A floor with no house must remain readable. Confirm that no older client in use will reject a new house plan before enabling writes.
- Follow [the walkthrough](FLOW.md#connected-family-home) as a host and a guest. Compare a pending house to its saved version, approve it, ask about the wardrobe and check the two radios separately.
- Confirm the distinction between sharing a take with family and sending a clip for processing. Check the selected story excerpts, the Cowork export and the generated voice label. Review [the release test](TESTING.md#family-home-verification) before marking approval.

Read [system design](ARCHITECTURE.md), [full flow](FLOW.md) and [test plan](TESTING.md). Review this revision in a branch or PR. Record name, date, commit, decision and blocking issues below. Decisions are pending until recorded by the participants.

| Reviewer | Decision requested | Decision / evidence |
|---|---|---|
| Shivam Singh Mer | Grid, models and editor interaction | Approved the practice editor architecture on 26 Dec 2026 at [df8d15d](https://github.com/Shivamsinghmer/kissa/commit/df8d15d). [Physical phone verification](team/SHIVAM.md#two-device-check--dec-26) passed. Live access policy awaits review. |
| Nandi | OTP, invite redemption, RLS, quota and revision transaction | Pending |
| Anshika | Transcript corrections, caption fallback and consent wording | Pending |
| Janvi | Demo scope, privacy, evidence and sprint deadlines | Pending |

### Shivam’s decision · 26 December 2026

Keep the 25 cm placement grid, stable object IDs, [original models](components/scene/models/README.md) and explicit preview before acceptance. Reject stale writes and verify the saved layout after decisions. [PR #23](https://github.com/Shivamsinghmer/kissa/pull/23) includes the host and guest test in one browser profile at a 390 × 844 guest viewport. This approval covers the practice architecture. [The two-device check](team/SHIVAM.md#two-device-check--dec-26) used a real one-use invite and separate signed-in sessions.

### Decision for Anshika · pending

The editor lets the speaker correct a transcript before sending it. A missing interface translation falls back to English. Check that an unavailable story translation still leaves the original readable. In the [memory panel](components/memories/MemoryPanel.tsx), withdrawal stops new playback in this room, keeps written stories and warns that existing links may work for up to one minute. Review those three cases and record the tested commit, decision and any wording changes. Automated language checks cannot give consent or approve this design.

### Decision for Nandi · pending

The implementation on [#26](https://github.com/Shivamsinghmer/kissa/pull/26) allows **any active member** to share, accept, discard and undo, including deciding their own proposal. Only a host can invite. There is no age check or separate reviewer requirement. Confirm this policy or specify which actions require a host. A revoked account was denied all five editor actions in the isolated test.

The [geometry trigger](supabase/migrations/202612261510_layout_geometry.sql) checks rotated footprints, collisions, door clearance and opening bounds. It leaves grants and existing data unchanged. The [rollout and tests](team/SHIVAM.md#shared-marker-rollout) now cover ten migrations and shared writes are live. Review the geometry checks and [current decision function](supabase/migrations/202612270100_named_markers.sql) together. Deployment does not record a review decision.

Can any active member approve a proposal, or only the host? Proposed default is any editor for additions, host for access changes and contributor for story deletion. Should a rejected change remain visible? Proposed default is to discard the preview without retaining raw speech.

Record changes requested with owner, due date and retest evidence. Update this revision when scope or access rules change. Approval here does not publish anything.
