# Day 2 production check · December 26

Shivam and Anshika’s entry and room checks ran against [Kissa](https://kissa-sage.vercel.app) after [#33](https://github.com/Shivamsinghmer/kissa/pull/33). Two isolated Chrome sessions used separate fictional Supabase email accounts. The desktop viewport was 1366 × 900. The touch viewport was 390 × 844 on the same laptop. This exercise did not use a physical phone or anonymous sign-in.

## What passed

| Step | Production result |
| --- | --- |
| Email and onboarding | Both users received Kissa codes through Resend test addresses, verified them in the live form, completed onboarding and reached the dashboard. Both kept their speech, captions and checkbox settings across reload. |
| Private room | The host created a room. Before joining, the second account got HTTP 403 for the layout and saw neither the title nor invitation controls. |
| Invitation | Opening and reloading the invitation waited for a click. Joining replaced the invitation address with the room address. Only the host had Invite. The consumed invitation returned HTTP 409 and a used-link message on replay. |
| Revision 0 | A guest preview remained local until shared. The host compared the proposed left wall to the saved room and discarded it. Both returned to the empty layout. The guest took longer than the initial 22-second wait. |
| Revision 1 | The host proposed a furnished courtyard. Going offline hid the guest controls. After reconnecting, the guest approved the still-pending proposal. Both clients reloaded with matching IDs for Charpai 2. |
| Memory | The guest saved a fictional story. The host read it once and asked a question in English. The guest answered in Marathi and the host saw the reply tagged as Marathi. |
| Revision 2 | The host proposed moving the second charpai 25 cm right. The guest approved. Both reloaded at X −1.25 m with the story and replies on the second bed. The first bed had no stories. |
| Revision 3 | With the guest offline, the host undid the move. Reconnection caught up without a manual reload. A subsequent reload showed X −1.50 m, the same object ID and the same thread on both screens. |
| Sign-out | Back and direct navigation after sign-out did not reveal private data. Signing out in a second guest tab cleared the open room and memory panel while the host retained access. Both returning users reached their dashboards in fresh profiles and retained their preferences. The host reopened the same saved room. Both test accounts signed out. |

## Scope and next checks

The fictional users, room and thread remain in the shared project. No private links or sign-in codes are needed to review this report. This run did not simulate a lost acknowledgement after a successful write. The [earlier physical test](../team/SHIVAM.md#two-device-check--dec-26) interrupted an approval on localhost.

The [database record](https://github.com/Shivamsinghmer/kissa/blob/08ba5d6bb0e5131a5587adda70f07fa3362b1579/supabase/README.md#december-26-production-rollout) records the backup, preflight and migrations 8 and 9. They were not replayed. The [separate production checks](https://github.com/Shivamsinghmer/kissa/blob/08ba5d6bb0e5131a5587adda70f07fa3362b1579/TESTING.md#production-verification) cover expiry, competition and revocation at the service boundary. The practice browser tests cover expired and revoked invitation messages. Live invitation cancellation from the UI still needs the shared client operation.

For a physical retest, use a laptop and a phone on the production origin. Repeat the table with a fresh fictional room and a new invitation. Check withdrawal of membership with the dashboard and editor open. Record whether reconnect clears the title, layout and memories. Anonymous sign-in is disabled. Keep Nandi’s review of active-member decisions separate from these observations.
