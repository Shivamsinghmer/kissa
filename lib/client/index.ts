/**
 * One entry point for the screens: getClient("fixture") needs no credentials,
 * getClient("live") uses Supabase and fails loudly where a route is missing.
 */
import { createFixtureClient, type FixtureOptions } from "./fixture";
import { createLiveClient } from "./kissa";
import type { ClientMode, KissaClient } from "../contracts/rooms";

export function getClient(
  mode: ClientMode,
  options?: FixtureOptions,
): KissaClient {
  return mode === "live" ? createLiveClient() : createFixtureClient(options);
}

export { createFixtureClient, createLiveClient };
export type { FixtureOptions };
