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
