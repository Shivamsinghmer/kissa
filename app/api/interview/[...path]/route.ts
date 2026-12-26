import {
  authorize,
  configuration,
  json,
} from "../../../../lib/server/memoryAccess";

// Only this configured interviewer can be started. The SDK receives a single-use URL.
export async function GET(req: Request) {
  const { voice } = configuration();
  if (!voice) return json({ error: "Interview is unavailable." }, 503);
  const path =
    "orgs/" +
    voice.org_id +
    "/workspaces/" +
    voice.workspace_id +
    "/apps/" +
    voice.app_id +
    "/url";
  if (new URL(req.url).pathname !== "/api/interview/" + path)
    return json({ error: "Unknown interview." }, 404);
  const denied = await authorize(req);
  if (denied) return denied;
  try {
    const r = await fetch(
      "https://apps.sarvam.ai/api/app-runtime/" +
        path +
        "?interaction_type=call",
      {
        headers: { "X-API-Key": process.env.SARVAM_VOICE_API_KEY! },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (r.ok) {
      const { url, reference_id } = await r.json();
      if (
        typeof url === "string" &&
        new URL(url).protocol === "wss:" &&
        typeof reference_id === "string" &&
        reference_id
      )
        return json({ url, reference_id });
    }
  } catch {}
  return json({ error: "Unable to start the interview." }, 502);
}
