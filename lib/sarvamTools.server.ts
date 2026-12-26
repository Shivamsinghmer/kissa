import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import { providerCode, type Language } from "./languages";
import type { Result, Story } from "./memoryTools";

const root = "https://api.sarvam.ai/";
const agents = "https://chat.sarvamclaw.sarvam.ai";
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/);
const words = z.string().trim().min(1);

export class ProviderError extends Error {
  constructor(readonly status: number) {
    super("Sarvam request failed (" + status + ")");
  }
}

export function closest(vectors: unknown, count: number) {
  const rows = z
    .array(
      z.object({
        index: z.number().int(),
        embedding: z.array(z.number()).min(1),
      }),
    )
    .length(count + 1)
    .parse(vectors)
    .sort((a, b) => a.index - b.index);
  const query = rows[count].embedding;
  if (rows.some((v, i) => v.index !== i || v.embedding.length !== query.length))
    throw Error("Invalid ranking");
  // EmbeddingGemma returns unit length vectors.
  const scores = rows
    .slice(0, count)
    .map(({ embedding }) =>
      embedding.reduce((sum, n, i) => sum + n * query[i], 0),
    );
  return scores.indexOf(Math.max(...scores));
}

function storageUrl(value: unknown) {
  const u = new URL(z.string().parse(value));
  if (
    u.protocol !== "https:" ||
    !(
      u.hostname.endsWith(".blob.core.windows.net") ||
      /^saas-prod-studio-app\.s3([.-][a-z0-9-]+)?\.amazonaws\.com$/.test(
        u.hostname,
      )
    ) ||
    u.username ||
    u.password ||
    u.port
  )
    throw Error("Unexpected media storage");
  return u;
}

// One operation per explicit request. Job creation is never retried automatically.
export function sarvamTools(key: string, signal: AbortSignal) {
  async function send(url: string | URL, init: RequestInit) {
    const response = await fetch(url, {
      ...init,
      signal,
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) throw new ProviderError(response.status);
    return response;
  }
  async function api(path: string, body?: FormData | object) {
    const form = body instanceof FormData;
    const r = await send(root + path, {
      method: body ? "POST" : "GET",
      headers: {
        "api-subscription-key": key,
        ...(body && !form ? { "Content-Type": "application/json" } : {}),
      },
      body: form ? body : body ? JSON.stringify(body) : undefined,
    });
    return r.json();
  }
  async function agent(path: string, body: object) {
    return send(agents + "/v1/" + path, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "X-Panja-Origin": "managed_agents",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }
  async function poll<T>(read: () => Promise<T | undefined>): Promise<T> {
    for (let i = 0; i < 48; i++) {
      await wait(2500, undefined, { signal });
      const value = await read();
      if (value !== undefined) return value;
    }
    throw new ProviderError(504);
  }
  return {
    async search(stories: Story[], query: string): Promise<Result> {
      const input = stories.map(
        (s) => "title: none | text: " + s.objectId + " " + s.original,
      );
      input.push("task: search result | query: " + query);
      const r = await api("v2/embeddings", {
        model: "embeddinggemma-2",
        input,
      });
      return { index: closest(r.data, stories.length) };
    },
    async dictate(file: File): Promise<Result> {
      const form = new FormData();
      const extension = file.type
        .split("/")[1]
        .replace("x-wav", "wav")
        .replace("mpeg", "mp3")
        .replace("mp4", "m4a");
      form.set("file", file, "memory." + extension);
      form.set("style", JSON.stringify({ preset: "clean" }));
      const r = await api("v2/dictate", form);
      return {
        text: words.parse(r.text),
        raw: words.parse(r.transcript),
        degraded: !!r.degraded,
      };
    },
    async document(file: File, language: Language): Promise<Result> {
      const form = new FormData();
      form.set(
        "file",
        file,
        file.type === "image/png" ? "note.png" : "note.jpg",
      );
      form.set("language", providerCode(language));
      form.set("output_format", "json");
      form.set(
        "schema",
        JSON.stringify({
          type: "object",
          properties: {
            memory: {
              type: "string",
              description:
                "Transcribe the entire note, letter or recipe verbatim in its original language. Do not infer missing content.",
            },
          },
        }),
      );
      const job = await api("doc-ai/v1/job/extract", form);
      const base = "doc-ai/v1/job/" + id.parse(job.job_id);
      return poll(async () => {
        const { status } = await api(base + "/status");
        if (["failed", "rejected", "partially_completed"].includes(status))
          throw new ProviderError(422);
        if (status !== "completed") return;
        const output = await api(base + "/results");
        return { text: words.parse(output.result?.memory) };
      });
    },
    async archive(agentId: string, stories: Story[]): Promise<Result> {
      const session = await (await agent("/conversations", { agentId })).json();
      const reply = await agent("/responses", {
        id: id.parse(session.id),
        agentId,
        message: {
          id: crypto.randomUUID(),
          role: "user",
          parts: [{ type: "text", text: JSON.stringify(stories) }],
        },
      });
      let text = "";
      for (const line of (await reply.text()).split(/\r?\n/)) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        const event = JSON.parse(data);
        if (event.type === "error") throw new ProviderError(502);
        if (event.type === "text-delta") text += z.string().parse(event.delta);
      }
      return { text: words.max(500).parse(text) };
    },
    async dub(file: File, target: string): Promise<Result> {
      const job = await api("dubbing/jobs", {
        job_name: "Kissa memory",
        src_lang: "auto",
        target_langs: [target + "-IN"],
        num_speakers: 1,
        voice_cloning: false,
        voice_id: "ishita",
        editor_flow: false,
        export_options: ["audio"],
      });
      const path = "dubbing/jobs/" + id.parse(job.data?.job_id);
      await send(storageUrl(job.data.upload_url), {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type, "x-ms-blob-type": "BlockBlob" },
      });
      await api(path + "/start", {});
      let completed = false;
      return poll(async () => {
        if (!completed) {
          const state = (await api(path + "/live-status")).data.status;
          if (
            ["failed", "cancelled", "partial_failure", "deleted"].includes(
              state,
            )
          )
            throw new ProviderError(422);
          if (state !== "completed") return;
          completed = true;
        }
        const exports = (await api(path + "/export-status")).data.exports ?? [];
        const audio = exports.find(
          (e: { export_type: string; target_language: string }) =>
            e.export_type === "audio" && e.target_language === target + "-IN",
        );
        if (audio?.status === "failed" || audio?.is_stale)
          throw new ProviderError(422);
        if (audio?.status !== "completed") return;
        const response = await send(storageUrl(audio.download_url), {});
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length || bytes.length > 3000000)
          throw new ProviderError(413);
        const mime =
          bytes.toString("ascii", 0, 4) === "RIFF"
            ? "wav"
            : bytes.toString("ascii", 4, 8) === "ftyp"
              ? "mp4"
              : "mpeg";
        return {
          audio: "data:audio/" + mime + ";base64," + bytes.toString("base64"),
        };
      });
    },
  };
}
