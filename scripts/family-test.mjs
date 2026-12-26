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
import { isDeepStrictEqual as same } from "node:util";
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

  if (joined.status !== 200) return;
  const layout = (token, action, fields = {}) => call("/api/rooms/" + room.id + "/layout", {
    token, method: "POST", body: { action, ...fields },
  });
  const base = room.revision;
  const objects = [
    { id: crypto.randomUUID(), asset: "floor", x: 0, z: 0, rotation: 0, size: [8, 0.1, 6] },
    ...[-1.5, 1.5].map((x) => ({
      id: crypto.randomUUID(), asset: "charpai", x, z: 0, rotation: 0, size: [2, 0.5, 1],
    })),
  ];
  const moved = structuredClone(objects);
  moved[2].z = 0.75;
  moved[2].rotation = 0.5;
  const agrees = async (revision, expected, pending = null) => {
    const reads = await Promise.all([layout(a, "read"), layout(b, "read")]);
    return reads.every(({ status, body }) =>
      status === 200 && body?.roomId === room.id && body.revision === revision &&
      same(body.objects, expected) && same(body.pending ?? null, pending));
  };
  const first = await layout(a, "share", { baseRevision: base, objects });
  const preview = first.body?.pending;
  record("Both see a preview and an empty confirmed room",
    !!preview?.id && same(preview.objects, objects) && await agrees(base, [], preview));
  if (!preview?.id) return;
  const competing = await layout(b, "share", { baseRevision: base, objects: moved });
  record("Competing preview refused", competing.status === 409 && competing.body?.error === "stale_revision");
  const accepted = await layout(b, "accept", { id: preview.id });
  record("Both reopen two distinct charpais", accepted.status === 200 && await agrees(base + 1, objects));
  const stale = await layout(b, "share", { baseRevision: base, objects: moved });
  record("Stale edit refused", stale.status === 409 && stale.body?.error === "stale_revision");
  const change = await layout(b, "share", { baseRevision: base + 1, objects: moved });
  const next = change.body?.pending;
  record("Both see the second bed move only in preview",
    !!next?.id && same(next.objects, moved) && await agrees(base + 1, objects, next));
  if (!next?.id) return;
  const kept = await layout(a, "accept", { id: next.id });
  record("Both see saved IDs, positions and rotations", kept.status === 200 && await agrees(base + 2, moved));
  const undone = await layout(a, "undo", { baseRevision: base + 2 });
  record("Undo restores both original objects", undone.status === 200 && await agrees(base + 3, objects));
}

/** A stand-in for the four flows, so the script itself can be checked offline. */
function standIn() {
  const rooms = new Map();
  const invites = new Map();
  const histories = new Map();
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
    if (req.method === "POST" && parts[3] === "layout") {
      const room = rooms.get(parts[2]);
      if (!room) return send(res, 404, { error: "not_found" });
      const history = histories.get(room.id) ?? [[]];
      const stale = () => send(res, 409, { error: "stale_revision" });
      if (body.action === "share") {
        if (room.pending || room.revision !== body.baseRevision) return stale();
        room.pending = { id: crypto.randomUUID(), objects: body.objects, baseRevision: body.baseRevision };
      } else if (body.action === "accept") {
        if (!room.pending || room.pending.id !== body.id) return stale();
        history.push(room.pending.objects);
        room.pending = null;
        room.revision++;
      } else if (body.action === "undo") {
        if (history.length < 2 || room.pending || room.revision !== body.baseRevision) return stale();
        history.pop();
        room.revision++;
      } else if (body.action !== "read") return send(res, 400, { error: "invalid" });
      histories.set(room.id, history);
      return send(res, 200, { roomId: room.id, objects: history.at(-1), revision: room.revision,
        pending: room.pending ?? null });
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
