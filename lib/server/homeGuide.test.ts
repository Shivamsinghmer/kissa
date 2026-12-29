import { afterEach, expect, test, vi } from "vitest";
import { POST } from "../../app/api/rooms/[roomId]/guide/route";
import { KissaError } from "../contracts/rooms";
import { spokenEdit, localCallPlan } from "../placement/interview";
import {
  collectAnswer,
  conversationPlan,
  parsePlan,
  type Exchange,
} from "../placement/guideTurn";

test("streaming revisions collapse before a long bilingual interview reaches the API", () => {
  let turns: Exchange[] = [];
  for (let i = 1; i <= 50; i++)
    turns = collectAnswer(turns, {
      question: "Where is the entrance?",
      answer: "दरवाज़े के पास " + "a ".repeat(i),
    });
  expect(turns).toHaveLength(1);
  expect(
    collectAnswer(turns, { question: "How many floors?", answer: "Two" }),
  ).toHaveLength(2);
});
import { preview } from "../placement/room";
import { floorBoard } from "../placement/floorBoard";

test("a local sketch keeps room facts without carrying conversation text", () => {
  const utterance =
    "Our village home had a kitchen on the left and a prayer room on the right.";
  const plan = localCallPlan(
    [{ question: "City or village?", answer: utterance }],
    "en",
  );
  expect(plan.levels).toEqual([
    { level: 1, rooms: "kitchen on the left, puja room on the right" },
  ]);
  expect(JSON.stringify(plan)).not.toContain("Our village home");
  const sketch = spokenEdit({
    ...plan,
    levels: [{ level: 1, rooms: "rasoi on the left, mandir on the right" }],
  })!;
  const board = floorBoard(preview([], sketch)!, 0, false)!;
  expect(board.rooms.find((r) => r.side === "left")?.kind).toBe("kitchen");
  expect(board.rooms.find((r) => r.side === "right")?.feature?.kind).toBe(
    "puja",
  );
  expect(() =>
    parsePlan(
      JSON.stringify({ topic: "conversation", turns: [{ answer: utterance }] }),
    ),
  ).toThrow();
});

test("a bilingual answer preserves the floor of each room and its keepsake", () => {
  const plan = localCallPlan(
    [
      {
        question: "What came next?",
        answer:
          "Ground floor par hall hai, uske baad kitchen. Upstairs there was a study with a kite.",
      },
    ],
    "en",
  );
  const layout = preview([], spokenEdit(plan)!)!;
  expect(floorBoard(layout, 0, false)?.rooms.map((r) => r.kind)).toEqual(
    expect.arrayContaining(["kitchen", "living"]),
  );
  expect([...floorBoard(layout, 0, true)!.inside.values()][0]?.item.label).toBe(
    "Kite",
  );
});

test("separate questions can have identical answers", () => {
  const answer = "Two bedrooms and one bathroom";
  expect(
    collectAnswer([{ question: "Ground floor?", answer }], {
      question: "Upstairs?",
      answer,
    }),
  ).toHaveLength(2);
});

test("a later side keeps the contents of a fifth floor room", () => {
  const plan = localCallPlan(
    [
      {
        question: "Which rooms?",
        answer: "Ground floor kitchen, fifth floor storeroom with a kite",
      },
      { question: "Which side?", answer: "right" },
    ],
    "en",
  );
  expect(plan.levels.map((l) => l.level)).toEqual([1, 5]);
  expect(plan.levels[1].rooms).toMatch(/kite.*right/);
  expect(spokenEdit(plan)?.markers?.map((m) => m.label)).toContain(
    "Floor 5 · Storeroom · Kite",
  );
});

test("guide rejects an oversized body with no declared size", async () => {
  const request = new Request("http://localhost/guide", {
    method: "POST",
    body: "र".repeat(22000),
  });
  expect(request.headers.has("content-length")).toBe(false);
  expect(
    (
      await POST(request, {
        params: Promise.resolve({ roomId: crypto.randomUUID() }),
      })
    ).status,
  ).toBe(413);
});

test("voice plan repairs split floor rows and reserves the mandir side before unspecified rooms", () => {
  const plan = parsePlan(
    JSON.stringify({
      setting: "city",
      floors: "3",
      outside: null,
      levels: [
        { level: "1", rooms: ["puja room on the left with a diya", "kitchen"] },
        { level: 1, rooms: "large hall at the back" },
        { level: 2, rooms: "two bedrooms, bathroom" },
        { level: 3, rooms: "storeroom with a kite, study" },
      ],
    }),
  );
  const edit = spokenEdit(plan)!;
  const layout = preview([], edit)!;
  const ground = floorBoard(layout, 0, false)!;
  expect(ground.rooms.map((r) => r.feature?.kind ?? r.kind)).toEqual([
    "puja",
    "living",
    "kitchen",
  ]);
  expect([...ground.inside.values()][0]).toMatchObject({
    side: "left",
    item: { label: "Diya" },
  });
  expect(
    floorBoard(layout, 0, true)?.rooms.filter((r) => r.kind === "bedroom"),
  ).toHaveLength(2);
  expect([...floorBoard(layout, 1, false)!.inside.values()][0].item.label).toBe(
    "Kite",
  );
  expect(() => parsePlan('{"levels":[],"approve":true}')).toThrow();
});

test("a local draft can recover a mixed-floor answer without copying suggested rooms", () => {
  const plan = localCallPlan(
    [
      {
        question: "Would you like a study?",
        answer:
          "Ground floor had a large hall, kitchen and a bedroom. Upstairs a store room and a bathroom. Mango tree outside.",
      },
    ],
    "en",
  );
  const edit = spokenEdit(plan)!;
  expect(edit.home).toMatchObject({
    left: "kitchen",
    right: "bedroom",
    back: "living",
  });
  expect(edit.markers?.map((m) => m.label)).toEqual([
    "Upstairs · Storeroom",
    "Upstairs · Bathroom",
    "Mango tree",
  ]);
  expect(
    spokenEdit(
      localCallPlan(
        [{ question: "Kitchen or hall?", answer: "We are five people" }],
        "en",
      ),
    ),
  ).toBeUndefined();
});

test("voice turns use the latest full plan, including corrections, without saving a draft", async () => {
  const roomId = crypto.randomUUID();
  const empty = {
    setting: "city" as const,
    floors: null,
    focus: null,
    levels: [],
    outside: "",
  };
  expect(spokenEdit(empty)).toBeUndefined();
  const result = {
    ...empty,
    floors: 3,
    focus: 3,
    levels: [
      { level: 1, rooms: "kitchen on the right" },
      { level: 3, rooms: "storeroom with a kite" },
    ],
  };
  const call = vi.fn().mockResolvedValue(
    Response.json({
      choices: [{ message: { content: JSON.stringify(result) } }],
    }),
  );
  vi.stubGlobal("fetch", call);
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  const turns = [
    { question: "Where was the kitchen?", answer: "Left" },
    {
      question: "Anything upstairs?",
      answer:
        "Actually the kitchen was on the right. Third floor storeroom with a kite.",
    },
  ];
  const ask = (consent: boolean) =>
    POST(
      new Request("http://localhost/guide", {
        method: "POST",
        body: JSON.stringify({
          topic: "conversation",
          turns,
          language: "en",
          consent,
        }),
      }),
      { params: Promise.resolve({ roomId }) },
    );
  expect((await ask(false)).status).toBe(400);
  const response = await ask(true);
  expect(response.status).toBe(200);
  const prompt = JSON.parse(call.mock.calls[0][1].body).messages[1].content;
  expect(prompt).toContain('Resident: "Left"');
  expect(prompt).not.toContain('"turns":');
  const parsed = conversationPlan.parse(await response.json());
  const edit = spokenEdit(parsed)!;
  expect(edit.home).toMatchObject({
    setting: "city",
    right: "kitchen",
    left: "none",
  });
  expect(edit.markers?.some((m) => m.label.includes("Kite"))).toBe(true);
  expect(call).toHaveBeenCalledTimes(1);
  expect(membership).toHaveBeenCalledWith({}, roomId);
  expect(
    conversationPlan.safeParse({
      ...result,
      levels: [result.levels[0], result.levels[0]],
    }).success,
  ).toBe(false);
  expect(conversationPlan.safeParse({ ...result, approve: true }).success).toBe(
    false,
  );
});

const membership = vi.hoisted(() => vi.fn());
vi.mock("./session", () => ({
  requireCaller: async (request: Request) => ({
    client: {},
    userId: request.headers.get("test-user") ?? "tester",
  }),
  requireMember: membership,
}));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
test("guide bounds per-member paid work and reopens in a new minute", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-29T08:00:00Z"));
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  const call = vi.fn().mockResolvedValue({ ok: false });
  vi.stubGlobal("fetch", call);
  const roomId = crypto.randomUUID();
  const ask = (user: string) =>
    POST(
      new Request("http://localhost/guide", {
        method: "POST",
        headers: { "test-user": user },
        body: JSON.stringify({
          topic: "conversation",
          language: "en",
          consent: true,
          turns: [{ question: "", answer: "Kitchen" }],
        }),
      }),
      { params: Promise.resolve({ roomId }) },
    );
  for (let i = 0; i < 20; i++) await ask("first");
  expect((await ask("first")).status).toBe(429);
  expect(call).toHaveBeenCalledTimes(20);
  await ask("second");
  vi.advanceTimersByTime(60000);
  await ask("first");
  expect(call).toHaveBeenCalledTimes(22);
});
test("only consented room members can ask for a single structured interview turn", async () => {
  const roomId = crypto.randomUUID();
  const turn = {
    language: "hi",
    topic: "rooms",
    answer: "रसोई",
    setting: "village",
    people: 4,
    floors: 2,
    level: 1,
  };
  const ask = (consent: boolean) =>
    POST(
      new Request("http://localhost/guide", {
        method: "POST",
        body: JSON.stringify({ ...turn, consent }),
      }),
      { params: Promise.resolve({ roomId }) },
    );
  const result = {
    command: "kitchen",
    question: "रसोई किस तरफ थी?",
    next: "direction",
    story: "",
  };
  const call = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        choices: [{ message: { content: JSON.stringify(result) } }],
      }),
    )
    .mockResolvedValueOnce(
      Response.json({
        choices: [{ message: { content: '{"approve":true}' } }],
      }),
    );
  vi.stubGlobal("fetch", call);
  vi.stubEnv("KISSA_FIXTURE_MODE", "1");
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  expect((await ask(true)).status).toBe(503);
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  expect((await ask(false)).status).toBe(400);
  membership.mockRejectedValueOnce(new KissaError("denied", "No access"));
  expect((await ask(true)).status).toBe(403);
  expect(call).not.toHaveBeenCalled();
  expect(await (await ask(true)).json()).toEqual(result);
  expect(membership).toHaveBeenCalledWith({}, roomId);
  const sent = JSON.parse(call.mock.calls[0][1].body);
  expect(sent.model).toBe("sarvam-105b");
  expect(sent.messages[1].content).toContain("रसोई");
  expect(sent.messages[1].content).not.toContain(roomId);
  expect((await ask(true)).status).toBe(502);
});
