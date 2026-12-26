#!/usr/bin/env node
/**
 * Independent family test: walk the four room flows against a running Kissa.
 *
 * The flows are the ones the team keeps saying are "probably fine": a second
 * person joins by invitation, an invitation cannot be used twice, a proposal
 * made against an old revision is refused, and both people still see the same
 * room after a reload.
 *
 * Two ways to run it:
 *
 *   node scripts/family-test.mjs --self-check
 *       Runs against a stand-in server inside this file. Proves the script's
 *       own flow logic. It proves nothing about the app or the database.
 *
 *   node scripts/family-test.mjs --base-url https://your-deploy \
 *     --token-a <A access token> --token-b <B access token>
 *       Runs against a real deployment with two signed-in people. Sign in as
 *       two different users, copy each access token from the browser session,
 *       and pass them here. This creates one real room and one real invite.
 *
 * Exit code is 0 only when every step passed.
 */
import { createServer } from "node:http";

const args = process.argv.slice(2);
function flag(name) {
  const at = args.indexOf("--" + name);
  if (at === -1) return undefined;
  const next = args[at + 1];
  return !next || next.startsWith("--") ? true : next;
}

const selfCheck = Boolean(flag("self-check"));
const json = Boolean(flag("json"));
let baseUrl = String(flag("base-url") ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const tokenA = flag("token-a") ?? process.env.KISSA_TOKEN_A ?? "";
const tokenB = flag("token-b") ?? process.env.KISSA_TOKEN_B ?? "";

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  if (!json) console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " - " + detail : ""));
}

async function call(path, { token, method = "GET", body } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  return { status: response.status, body: payload };
}

async function walk(tokens) {
  const a = tokens.a;
  const b = tokens.b;

  const created = await call("/api/rooms", {
    token: a,
    method: "POST",
    body: { title: "Family test " + new Date().toISOString().slice(0, 16) },
  });
  const room = created.body?.room;
  record("A creates a room", created.status === 201 && Boolean(room?.id), "status " + created.status + (room?.id ? ", room " + room.id : ""));
  if (!room?.id) return;

  const invited = await call("/api/rooms/" + room.id + "/invites", { token: a, method: "POST" });
  const invite = invited.body?.invite;
  record("A makes a single-use invitation", invited.status === 201 && Boolean(invite?.token), "status " + invited.status);
  if (!invite?.token) return;

  const joined = await call("/api/invitations/redeem", { token: b, method: "POST", body: { token: invite.token } });
  record("B joins with that invitation", joined.status === 200 && String(joined.body?.roomId) === String(room.id), "status " + joined.status);

  const again = await call("/api/invitations/redeem", { token: b, method: "POST", body: { token: invite.token } });
  record("the same invitation cannot be used twice", again.status === 409 || again.status === 410, "status " + again.status + (again.body?.error ? ", " + again.body.error : ""));

  const base = Number(room.revision ?? 0);
  const first = await call("/api/rooms/" + room.id + "/proposals", {
    token: a,
    method: "POST",
    body: { baseRevision: base, changes: [{ id: "neem-1", x: 1, z: 1 }] },
  });
  const proposalA = first.body?.proposal;
  record("A proposes a change", first.status === 201 && Boolean(proposalA?.id), "status " + first.status);
  if (!proposalA?.id) return;

  const second = await call("/api/rooms/" + room.id + "/proposals", {
    token: b,
    method: "POST",
    body: { baseRevision: base, changes: [{ id: "bed-1", x: 2, z: 0 }] },
  });
  const proposalB = second.body?.proposal;
  record("B proposes against the same revision", second.status === 201 && Boolean(proposalB?.id), "status " + second.status);

  const accepted = await call("/api/rooms/" + room.id + "/proposals/" + proposalA.id, {
    token: a,
    method: "POST",
    body: { decision: "accept" },
  });
  record("A's proposal is accepted", accepted.status === 200 && Number(accepted.body?.revision) === base + 1, "status " + accepted.status + ", revision " + accepted.body?.revision);

  if (proposalB?.id) {
    const stale = await call("/api/rooms/" + room.id + "/proposals/" + proposalB.id, {
      token: b,
      method: "POST",
      body: { decision: "accept" },
    });
    record("B's stale proposal is refused", stale.status === 409 && stale.body?.error === "stale_revision", "status " + stale.status + (stale.body?.error ? ", " + stale.body.error : ""));
  }

  const reopenedA = await call("/api/rooms/" + room.id + "/scene", { token: a });
  const reopenedB = await call("/api/rooms/" + room.id + "/scene", { token: b });
  const sameRevision =
    reopenedA.status === 200 &&
    reopenedB.status === 200 &&
    Number(reopenedA.body?.revision) === Number(reopenedB.body?.revision) &&
    Number(reopenedA.body?.revision) === base + 1;
  record("both people reopen the room and agree on the revision", sameRevision, "A " + reopenedA.body?.revision + ", B " + reopenedB.body?.revision);
}

/** A stand-in for the four flows, so the script itself can be checked offline. */
function standIn() {
  const rooms = new Map();
  const invites = new Map();
  const proposals = new Map();
  let counter = 0;
  const send = (res, status, body) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  return createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const parts = url.pathname.split("/").filter(Boolean);
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};

    if (req.method === "POST" && url.pathname === "/api/rooms") {
      counter += 1;
      const room = { id: "room-" + counter, title: body.title, revision: 0 };
      rooms.set(room.id, room);
      return send(res, 201, { room });
    }
    if (req.method === "POST" && parts[1] === "rooms" && parts[3] === "invites") {
      const token = "invite-" + (++counter);
      invites.set(token, { roomId: parts[2], used: false });
      return send(res, 201, { invite: { token, url: "x", expiresAt: new Date().toISOString() } });
    }
    if (req.method === "POST" && url.pathname === "/api/invitations/redeem") {
      const invite = invites.get(body.token);
      if (!invite) return send(res, 404, { error: "not_found" });
      if (invite.used) return send(res, 409, { error: "invite_used" });
      invite.used = true;
      return send(res, 200, { roomId: invite.roomId });
    }
    if (req.method === "POST" && parts[1] === "rooms" && parts[3] === "proposals" && !parts[4]) {
      const room = rooms.get(parts[2]);
      if (!room) return send(res, 404, { error: "not_found" });
      if (room.revision !== body.baseRevision) return send(res, 409, { error: "stale_revision" });
      const proposal = { id: "proposal-" + (++counter), roomId: room.id, baseRevision: body.baseRevision };
      proposals.set(proposal.id, proposal);
      return send(res, 201, { proposal });
    }
    if (req.method === "POST" && parts[1] === "rooms" && parts[3] === "proposals" && parts[4]) {
      const proposal = proposals.get(parts[4]);
      const room = rooms.get(parts[2]);
      if (!proposal || !room) return send(res, 404, { error: "not_found" });
      if (room.revision !== proposal.baseRevision) return send(res, 409, { error: "stale_revision" });
      room.revision += 1;
      return send(res, 200, { roomId: room.id, revision: room.revision });
    }
    if (req.method === "GET" && parts[1] === "rooms" && parts[3] === "scene") {
      const room = rooms.get(parts[2]);
      if (!room) return send(res, 404, { error: "not_found" });
      return send(res, 200, { roomId: room.id, revision: room.revision, scene: [], events: [] });
    }
    return send(res, 404, { error: "not_found" });
  });
}

async function main() {
  if (selfCheck) {
    const server = standIn();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    try {
      await walkOn("http://127.0.0.1:" + port, { a: "token-a", b: "token-b" });
    } finally {
      server.close();
      if (!json)
        console.log(
          "(self-check ran against a stand-in server inside this script, not the app and not a database)",
        );
    }
  } else {
    if (!tokenA || !tokenB) {
      console.error("Give two signed-in people's tokens: --token-a and --token-b, or KISSA_TOKEN_A and KISSA_TOKEN_B.");
      process.exit(2);
    }
    await walkOn(baseUrl, { a: tokenA, b: tokenB });
  }

  const failed = results.filter((result) => !result.ok).length;
  if (json) console.log(JSON.stringify({ baseUrl, results, failed }, null, 2));
  else console.log(failed ? failed + " step(s) failed" : "all steps passed");
  // Let the HTTP server and fetch handles finish closing on Windows.
  process.exitCode = failed ? 1 : 0;
}

async function walkOn(target, tokens) {
  const saved = baseUrl;
  baseUrl = target; // eslint-disable-line no-global-assign
  try {
    await walk(tokens);
  } finally {
    baseUrl = saved; // eslint-disable-line no-global-assign
  }
}

main().catch((error) => {
  console.error("The family test stopped: " + (error?.message ?? error));
  process.exit(1);
});
