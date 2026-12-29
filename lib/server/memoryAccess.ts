import { requireCaller } from "./session";

export function configuration() {
  const enabled =
    process.env.KISSA_FIXTURE_MODE !== "1" &&
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const {
    SARVAM_VOICE_ORG_ID: org_id,
    SARVAM_VOICE_WORKSPACE_ID: workspace_id,
    SARVAM_VOICE_APP_ID: app_id,
  } = process.env;
  const live = enabled && !!process.env.SARVAM_API_KEY;
  const homeId = process.env.SARVAM_HOME_VOICE_APP_ID;
  const voice =
    enabled &&
    process.env.SARVAM_VOICE_API_KEY &&
    org_id &&
    workspace_id &&
    app_id &&
    [org_id, workspace_id, app_id].every((s) => /^[\w-]+$/.test(s))
      ? { org_id, workspace_id, app_id }
      : undefined;
  return {
    live,
    archive: live && !!process.env.SARVAM_ARCHIVIST_ID,
    interview: !!voice,
    voice,
    homeVoice:
      live && voice && homeId && homeId !== app_id && /^[\w-]+$/.test(homeId)
        ? { ...voice, app_id: homeId }
        : undefined,
  };
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

// Per-worker ceilings. Keep the public tour in fixture mode.
const counts = new Map<string, number>();
let minute = 0;
export async function authorize(req: Request) {
  const caller = await requireCaller(req).catch(() => null);
  if (!caller) return json({ error: "Sign in to use connected tools." }, 401);
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    counts.clear();
    minute = now;
  }
  const used = counts.get(caller.userId) ?? 0,
    total = counts.get("*") ?? 0;
  if (used >= 6 || total >= 30)
    return json({ error: "Please wait a minute before trying again." }, 429);
  counts.set(caller.userId, used + 1);
  counts.set("*", total + 1);
}
