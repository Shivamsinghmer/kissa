# December 28 family session

Janvi reported testing in a private Kissa test room on her Motorola. Participant A used a Samsung. They used separate room member accounts.

| Task | Reported outcome |
| --- | --- |
| Create, correct, attach, ask and leave | Janvi confirmed the pair completed all five steps. They explored Stories and Questions and added a thali. Participant A liked the interface. |
| Save and play a voice note | Participant A saved a consented recording. Janvi could hear it clearly on the listener’s phone. |
| Withdraw consent, reload and check object isolation | After withdrawal and reload, the listener could still read the written story on the neem tree. The original recording player was gone, and the neem story was absent from Charpai 1. |
| Decline consent and save text only | Save with voice stayed disabled with consent unchecked. Removing the take and saving created a written story without audio. |
| Cancel a recording | The phone’s microphone indicator turned off and no recording was attached. |

## Observation and retest

**Phone observation.** With a recording attached and consent checked, **Save with voice** stayed disabled while **Your story** was blank. Janvi confirmed a later successful save and playback. The notes do not identify what changed immediately before that save. No Sarvam provider issue was reported.

**Separate browser retest.** With the same synthetic take and consent still checked, [the Chrome test](../../e2e/private-audio.spec.ts) cleared the story, entered spaces, then entered a short sentence. The button stayed disabled for both blank inputs. Adding the sentence enabled the button. Saving succeeded on retry using the same upload. The test passed three times.

**What withdrawal means.** The listener lost the player after reload and could still read the story. Withdrawal blocks new playback links for that contributor’s recordings in the room. A previously issued link can still work for up to 60 seconds. Withdrawal alone does not delete the stored audio. [Expiry and cleanup](../../TESTING.md#production-verification) were tested separately.

## Unsent X draft

On two phones, we tested a voice note on Kissa’s neem tree. After consent was withdrawn, the player disappeared on reload and the written story stayed. Existing playback links can work for up to a minute.

@SarvamAI @SarvamForDevs #SarvamYearEndHackathon
