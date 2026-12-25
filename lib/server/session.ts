/**
 * Server-side identity for the room routes.
 *
 * The browser sends its Supabase access token; we verify it with Supabase and
 * hand the same token to the database so row level security sees the caller.
 * No service-role key is used anywhere in this file.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { KissaError } from "../contracts/rooms";

export type Caller = {
  userId: string;
  client: SupabaseClient;
};

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new KissaError("unavailable", `${name} is not set.`);
  return value;
}

export async function requireCaller(request: Request): Promise<Caller> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  return verifyCallerToken(token);
}

export async function verifyCallerToken(token: string): Promise<Caller> {
  if (!token) throw new KissaError("unauthenticated", "Sign in to continue.");

  const client = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user)
    throw new KissaError("unauthenticated", "That session is no longer valid.");
  return { userId: data.user.id, client };
}

/**
 * A member-only route says no out loud. Without this check row level security
 * would answer with an empty list, which looks like "nothing saved yet".
 */
export async function requireMember(client: SupabaseClient, roomId: string) {
  const { data, error } = await client.rpc("kissa_is_member", {
    p_room: roomId,
  });
  if (error) throw error;
  if (!data)
    throw new KissaError("denied", "You do not have access to this room.");
}
