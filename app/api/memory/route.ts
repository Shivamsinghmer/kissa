import { z } from "zod";
import { descriptionLimit, positionsSchema } from "../../../lib/placement/description";
import { homeSchema } from "../../../lib/placement/homeSchema";
import { schema, fixture, assets } from "../../../lib/scene";
import {
  languageSchema,
  providerCode,
  fromProvider,
} from "../../../lib/languages";
import { translateCaption } from "../../../lib/server/captions";
import { shortSceneClip } from "../../../lib/server/sceneClip";
export async function POST(req: Request) {
  const key =
    process.env.KISSA_FIXTURE_MODE === "1"
      ? undefined
      : process.env.SARVAM_API_KEY;
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (Number(req.headers.get("content-length")) > 4000000)
    return fail("Clip too large");
  const form = await req.formData().catch(() => null);
  if (!form) return fail("Invalid input");
  const detailed = form.has("home") && form.get("translate") !== "yes";
  const input = z.string().trim().min(1).max(detailed ? descriptionLimit : 500).safeParse(form.get("text"));
  const scene = schema.safeParse(form.getAll("asset"));
  if (!scene.success) return fail("Invalid scene");
  const home = form.has("home")
    ? homeSchema.strict().safeParse(
        (() => {
          try {
            return JSON.parse(String(form.get("home")));
          } catch {
            return null;
          }
        })(),
      )
    : null;
  if (home && !home.success) return fail("Invalid house");
  const file = form.get("file");
  const translate = form.get("translate") === "yes";
  const source = languageSchema
    .optional()
    .safeParse(form.get("source") ?? undefined);
  const target = languageSchema
    .optional()
    .safeParse(form.get("target") ?? undefined);
  if (!source.success || !target.success)
    return fail("Choose a supported language");
  if (!key && (file || translate))
    return fail("Configure SARVAM_API_KEY in .env.local first", 503);
  async function call(path: string, data: object) {
    const audio = data instanceof FormData;
    const res = await fetch("https://api.sarvam.ai/" + path, {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      headers: {
        "api-subscription-key": key!,
        ...(audio ? {} : { "Content-Type": "application/json" }),
      },
      body: audio ? data : JSON.stringify(data),
    });
    if (!res.ok) throw Error();
    return res.json();
  }
  try {
    if (file instanceof File) {
      if (!(await shortSceneClip(file)))
        return fail("Select a readable audio clip under 30 seconds.");
      const body = new FormData();
      // Chrome includes codec parameters that Saaras rejects. Keep the original
      // bytes and filename and send just the container media type.
      const mime = file.type.split(";", 1)[0].trim();
      body.set("file", file.slice(0, file.size, mime), file.name);
      body.set("model", "saaras:v4");
      body.set("mode", source.data ? "transcribe" : "codemix");
      body.set(
        "language_code",
        source.data ? providerCode(source.data) : "unknown",
      );
      const transcript = await call("speech-to-text", body);
      return Response.json({
        text: z.string().trim().min(1).parse(transcript.transcript),
        language: fromProvider(transcript.language_code),
        engine: "saaras",
      });
    }
    if (!input.success) return fail("Enter a description");
    const text = input.data;
    if (translate) {
      const to = target.data ?? "en";
      const from = source.data ?? (to === "hi" ? "en" : "hi");
      if (from === to) return Response.json({ caption: text, engine: null });
      const caption = await translateCaption({
        key: key!,
        text,
        source: from,
        target: to,
      });
      return Response.json({ caption, engine: "translate" });
    }
    if (!key)
      return Response.json({ actions: fixture(text), engine: "parser" });
    // Describing an absent object should never cause it to appear in the
    // preview. Only ask Prism about possible corrections, never audio or captions.
    if (
      /\b(no|not|never|without|remove|delete|nahi+n?|mat)\b|n['’]t\b|नहीं|नही|हटाओ|(?:^|\s)मत(?:\s|$|[।,.!?])/iu.test(
        text,
      )
    ) {
      const decision = await call("v2/systemone", {
        model: "sarvam-prism",
        state: text,
        questions: {
          absent: {
            type: "noul",
            instructions:
              "Is the speaker denying an object was present or asking not to add it?",
          },
        },
      });
      const absent = z
        .number()
        .min(0)
        .max(1)
        .parse(decision?.answers?.absent?.noul);
      if (absent >= 0.5)
        return Response.json({
          actions: [],
          clarification: "absence",
          engine: "prism",
        });
    }
    const result = await call("v2/chat/completions", {
      model: "sarvam-105b",
      temperature: 0,
      response_format: { type: "json_object" },
      reasoning_effort: null,
      max_tokens: home ? 1000 : 180,
      messages: [
        {
          role: "system",
          content:
            'Extract scene additions from a family memory in any language. Past tense describes things to add. Return a JSON object with key "actions" containing an array of strings chosen from ' +
            assets.join(", ") +
            ". आँगन, आंगन, aangan, courtyard all mean floor. नीम, पेड़, ped or tree mean neem. तीन दीवारें or three walls means back,left,right. दो चारपाई or two beds means charpai twice. रेडियो means radio. Include the floor when a courtyard is mentioned even as context. For corrections or unsupported input return no actions. Existing objects: " +
            (scene.data.join(", ") || "none") +
            (home
              ? ". Also return home, the full updated plan based on " +
                JSON.stringify(home.data) +
                ". Keep unmentioned fields. If a room has no direction, assign it to the first empty wing (left, back, right). Do not create rooms the user did not mention. For unrelated text return unchanged home and empty actions. setting village|city, finish ochre|blue|rose. left,right,back each kitchen|bedroom|living|none. Optional upper with those three wings for two storeys. Read the entire description including the final sentence. Keep upstairs and downstairs separate. Use living for a hall, preferring back for a large hall unless directed. Treat common misspellings of bedroom as bedroom. Wells (kuan, कुआँ) are not hand pumps. Wells, mango trees, storerooms, bathrooms, toilets, dining rooms, puja rooms, studies and laundry areas are handled as separate named models by the client. Never replace them with neem, other objects or bedrooms. Leave those wings empty. For two bedrooms assign two distinct wings. Do not add beds just because a bedroom is mentioned. For explicit courtyard object locations include positions, an array of {\"asset\":\"neem\",\"x\":\"left\",\"z\":\"back\"} with optional x (left|middle|right), optional z (back|middle|front), index 1 or 2 for charpai. Only position objects explicitly located in the description. No walls or floor in positions. Omit unspecified axes. Do not add rooms, walls or objects based on the example."
              : ""),
        },
        ...(home
          ? [
              { role: "user", content: "बाईं ओर बैठक, आँगन में एक नीम था" },
              {
                role: "assistant",
                content: JSON.stringify({
                  actions: ["floor", "neem"],
                  home: { ...home.data, left: "living" },
                }),
              },
              {
                role: "system",
                content:
                  "Return only actions, home and optional positions. Rooms belong only inside home. Do not include upper unless specified or already present. Never output null. Include all five fields setting, finish, left, right, back.",
              },
            ]
          : [
              { role: "user", content: "आंगन में एक रेडियो था" },
              { role: "assistant", content: '{"actions":["floor","radio"]}' },
              { role: "user", content: "Ped ke paas ek khat thi" },
              { role: "assistant", content: '{"actions":["neem","charpai"]}' },
            ]),
        { role: "user", content: text },
      ],
    });
    const output = JSON.parse(result.choices[0].message.content);
    return Response.json({
      actions: schema.parse(output.actions),
      ...(home && output.home
        ? { home: homeSchema.strict().parse(output.home) }
        : {}),
      ...(home && output.positions != null ? {positions: positionsSchema.parse(output.positions)} : {}),
      engine: "105b",
    });
  } catch {
    return fail(
      "Sarvam request failed or returned an invalid answer. Check credentials and retry.",
      502,
    );
  }
}
