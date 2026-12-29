# Story tools for a family visit

Open [the studio](https://kissa-sage.vercel.app/demo). Pick an object in the courtyard, then **Add a memory → Story tools**. The demo works with labelled examples when services are off. To use connected actions, sign in first. Never test with a real family recording.

## What to try

| Family task | Steps | Result |
| --- | --- | --- |
| Remember a phrase | Choose **Dictate**, select a short WAV and give permission. Compare the cleaned words with **Original transcript**. | [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) returns both versions. If cleanup fails, review the raw text. |
| Rescue a recipe | Use **Read a note**, pick the written language and upload a JPG or PNG. Check names, spelling and quantities. | [Document AI](https://docs.sarvam.ai/doc-ai/getting-started/quickstart-api) extracts an editable passage. Review is essential. |
| Find an object | Choose **Find a story**, review the selected quotes, and ask “What did we listen to?” | [Token Factory](https://docs.sarvam.ai/api/token-factory/embeddings-api) embeds the query and selected excerpts together. **Visit** selects the closest matching object. Sample mode matches literal words such as “radio”. |
| Prepare for a call | In **Follow up**, select only the stories you have permission to use. Open **Prepare a call with Indus Cowork**, copy the brief, paste it into a new [Cowork](https://indus.sarvam.ai/indus) chat and paste the JSON reply back into Kissa. | The question and its matching quotation appear together. Import checks the story number and question before offering **Visit**. Keep the selection unchanged. There is no automatic upload to Cowork. |
| Ask a quick follow-up | In the same panel, use **Suggest a question** with permission. | A separate [Managed Agents](https://docs.sarvam.ai/managed-agents/quickstart) session suggests one question based on the selected memories. It has no external tools. |
| Share across languages | Choose **Dub a clip**, upload a short recording of one speaker and choose a different target language. Use headphones to check the export. | [Content Studio](https://docs.sarvam.ai/creative/api/dubbing/overview) returns playable, downloadable audio in a preset voice. Voice cloning is disabled. |
| Help a storyteller get started | Choose **Interview**, consent, allow microphone access, and describe one remembered object. Stop before editing. | [Voice Agents](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) asks a follow-up. Only the storyteller’s transcript is offered as a draft. No telephone calls. |

**Use as draft** puts reviewed text into the original form. **Replace draft** explicitly replaces existing words. **Save memory** adds the result to this tab only. Refreshing clears it. Search, audio export and follow-up prompts never save a memory automatically.

## Configure a local checkout

Use Node 24, Chrome, `npm ci` and `npm run dev`. The development and production build scripts bundle the browser SDK with its console output disabled. Keep secrets in ignored `.env.local` and restart when values change.

1. Set the two public Supabase settings and server-side `SARVAM_API_KEY` from [key management](https://indus.sarvam.ai/key-management). Leave `KISSA_FIXTURE_MODE` unset for live tools. Sample mode needs no keys.
2. For interviewing, use [Voice Agents settings](https://indus.sarvam.ai/samvaad/settings/api-key). Set `SARVAM_VOICE_API_KEY`, `SARVAM_VOICE_ORG_ID`, `SARVAM_VOICE_WORKSPACE_ID` and `SARVAM_VOICE_APP_ID` for the **Kissa Memory Interviewer**. Use a committed version. The SDK signs in through the Kissa server. Only the workspace and app identifiers and a short-lived socket URL reach the browser.
3. Set `SARVAM_ARCHIVIST_ID` to the existing deployed **Kissa family archivist**. Only a new workspace without one should run `node --env-file=.env.local scripts/setup-archivist.mjs` once. This creates a private managed agent, saves its ID locally and deploys version one. Verify an interrupted setup in the dashboard before retrying.
4. Cowork uses the storyteller’s own browser session. Only copy an approved brief. Clear shared clipboards and remove downloaded text files after use.

## Boundaries

The limits below apply to Story tools. The separate [scene transcription endpoint](../ARCHITECTURE.md#studio-audio) requires a single audio track strictly under 30 seconds and at most 3,900,000 bytes.

- Maximum 12 selected recent quotes, 500 characters per quote, 200 characters per search. A closest match can be weak. Check the displayed quote.
- Files up to 4 MB. Choose audio of 30 seconds or less. For dubbing use WAV, MP3 or MP4 audio. A dub over 3 MB is rejected. Assets and sessions can be retained by the provider. Credits can be consumed even if you close the panel. Check job history before retrying.
- Each connected action uses signed-in access, with a per-worker budget of six requests per user and thirty total per minute. Set a shared budget and retention policy before a wider rollout. Use HTTPS or localhost for microphone and clipboard.
- No credentials, signed URLs, personal stories or transcripts belong in screenshots, logs or the repository. Test evidence uses synthetic speech and fictional text. The web interview test simulates the signed-in caller and browser audio input. Physical microphone performance, human translation quality and every language combination remain separate checks.

See [verification](../TESTING.md) and [the request flow](../ARCHITECTURE.md#story-tools-in-the-courtyard).
