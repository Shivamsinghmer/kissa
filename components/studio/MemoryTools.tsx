"use client";
import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  BookOpen,
  ChevronDown,
  Languages,
  MessageCircle,
  Mic,
  ScanText,
  Search,
} from "lucide-react";
import { accessToken } from "../../lib/client/kissa";
import { languages, names, type Language } from "../../lib/languages";
import {
  coworkBrief,
  dubLanguages,
  offline,
  readQuestion,
  sampleResult,
  tools,
  type Capabilities,
  type Result,
  type Story,
  type Tool,
} from "../../lib/memoryTools";
import { spokenClip } from "../../lib/memories/clip";
import { Interview } from "./Interview";
import s from "./MemoryTools.module.css";

const options = {
  dictate: [
    AudioLines,
    "Dictate",
    "Clean up a spoken memory. Compare the transcript with the edited words.",
  ],
  document: [
    ScanText,
    "Read a note",
    "Read a recipe, postcard or letter in its original language.",
  ],
  search: [
    Search,
    "Find a story",
    "Look for a memory by meaning and visit the object it belongs to.",
  ],
  archive: [
    MessageCircle,
    "Follow up",
    "Find one detail to ask about on your next family call.",
  ],
  dub: [
    Languages,
    "Dub a clip",
    "Hear a single speaker in another language using a preset voice.",
  ],
  interview: [
    Mic,
    "Interview",
    "Talk to Kissa’s AI interviewer. Only your answers go into the draft.",
  ],
} as const;

type Props = {
  stories: Story[];
  family?: boolean;
  practice?: boolean;
  take?: Blob;
  onQuestion?: (question: string) => void;
  only?: Tool[];
  defaultTool?: Tool;
  lang: Language;
  draft: string;
  onDraft: (text: string) => void;
  onFind: (id: string) => void;
};

export function MemoryTools(props: Props) {
  const single = props.only?.length === 1;
  const [open, setOpen] = useState(!!single);
  const [config, configure] = useState<Capabilities>();
  const [tool, choose] = useState<Tool>(props.defaultTool ?? "dictate");
  useEffect(() => {
    if (props.practice) {
      configure(offline);
      return;
    }
    const controller = new AbortController();
    fetch("/api/story-tools", { signal: controller.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : offline))
      .then(configure)
      .catch(() => configure(offline));
    return () => controller.abort();
  }, []);
  return (
    <div className={s.tools}>
      {!single && (
        <button
          type="button"
          className={s.toggle}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <BookOpen size={18} />
          Story tools
          <ChevronDown size={16} />
        </button>
      )}
      {open && (
        <>
          {!single && (
            <div className={s.choices}>
              {tools
                .filter((id) => !props.only || props.only.includes(id))
                .map((id) => {
                  const [Icon, label] = options[id];
                  return (
                    <button
                      type="button"
                      key={id}
                      aria-pressed={id === tool}
                      onClick={() => choose(id)}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  );
                })}
            </div>
          )}
          {config ? (
            <Panel
              key={tool}
              {...props}
              tool={tool}
              config={config}
              close={() => setOpen(false)}
            />
          ) : (
            <span role="status">Checking availability…</span>
          )}
        </>
      )}
    </div>
  );
}

function Panel({
  stories,
  family,
  take,
  onQuestion,
  lang,
  draft,
  onDraft,
  onFind,
  config,
  tool,
  close,
}: Props & { config: Capabilities; tool: Tool; close: () => void }) {
  const connected =
    tool === "interview"
      ? config.interview
      : tool === "archive"
        ? config.archive
        : config.live;
  const upload = tool === "dictate" || tool === "document" || tool === "dub";
  const collection = tool === "search" || tool === "archive";
  const recent = stories
    .slice(-12)
    .map(({ objectId, original }) => ({ objectId, original }));
  const [chosen, select] = useState(recent.map((_, i) => i));
  const excerpts = recent.filter((_, i) => chosen.includes(i));
  const shareable = family
    ? excerpts.map(({ original }, i) => ({
        objectId: "Story " + (i + 1),
        original,
      }))
    : excerpts;
  const [file, setFile] = useState<File>();
  const [usingTake, useRecording] = useState(false);
  const [language, setLanguage] = useState<string>(
    tool === "dub" ? "en" : lang,
  );
  const [query, setQuery] = useState("");
  const [consent, allow] = useState(false);
  const [busy, working] = useState(false);
  const [error, fail] = useState("");
  const [result, show] = useState<Result>({});
  const [paste, setPaste] = useState("");
  const [copied, setCopied] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  function reset() {
    show({});
    fail("");
    allow(false);
    setCopied(false);
  }
  async function run() {
    if (busy) return;
    fail("");
    show({});
    if (!connected) {
      show(sampleResult(tool, excerpts, query));
      return;
    }
    if (!consent) return;
    if (file && (!file.size || file.size > 4000000)) {
      fail("Choose a non-empty file under 4 MB.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    working(true);
    try {
      const token = await accessToken().catch(() => null);
      if (!token) {
        fail("Sign in to use this tool.");
        return;
      }
      if (file && tool !== "document") {
        const src = URL.createObjectURL(file);
        try {
          const audio = new Audio();
          audio.preload = "metadata";
          const length = await new Promise<number>((resolve, reject) => {
            audio.onloadedmetadata = () => resolve(audio.duration);
            audio.onerror = () => reject(Error());
            audio.src = src;
          });
          if (length > 30) {
            fail("Choose a clip lasting 30 seconds or less.");
            return;
          }
        } catch {
          fail("This browser cannot read the clip. Try a WAV or MP3 file.");
          return;
        } finally {
          URL.revokeObjectURL(src);
        }
      }
      const body = new FormData();
      body.set("tool", tool);
      body.set("consent", "yes");
      if (collection) body.set("stories", JSON.stringify(shareable));
      if (tool === "search") body.set("query", query.trim());
      if (upload && file) {
        body.set("file", file, "memory");
        body.set("language", language);
      }
      const response = await fetch("/api/story-tools", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body,
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        fail(data.error || "Try again later.");
        return;
      }
      show(data);
    } catch {
      fail("Connection interrupted. Your draft is unchanged.");
    } finally {
      working(false);
      pending.current = null;
    }
  }
  const match = result.index === undefined ? null : excerpts[result.index];
  const formats =
    tool === "document"
      ? "image/jpeg,image/png"
      : tool === "dub"
        ? "audio/wav,audio/x-wav,audio/mpeg,audio/mp4"
        : "audio/wav,audio/x-wav,audio/mpeg,audio/mp4,audio/webm,audio/ogg";
  const actions = {
    dictate: "Transcribe clip",
    document: "Read note",
    dub: "Create dub",
    search: "Search stories",
    archive: "Suggest a question",
    interview: "Start interview",
  };
  if (family && !connected && !collection)
    return (
      <small role="status">
        This tool is unavailable. Your draft stays editable.
      </small>
    );
  return (
    <div className={s.panel}>
      <p>{options[tool][2]}</p>
      {family && collection && (
        <small>
          Up to 12 recent stories, first 500 characters each. Review the
          selection before sending.
        </small>
      )}
      {!connected && (
        <small>
          {family && tool === "search" ? "On this device" : "Sample mode"} ·{" "}
          {tool === "search" ? "Local keyword search." : "Example only."} No
          upload or microphone.
        </small>
      )}
      {collection && (
        <details>
          <summary>
            {excerpts.length} of {recent.length} recent stories selected
          </summary>
          {recent.map((story, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={chosen.includes(i)}
                disabled={busy}
                onChange={(e) => {
                  select(
                    e.target.checked
                      ? [...chosen, i]
                      : chosen.filter((n) => n !== i),
                  );
                  setPaste("");
                  reset();
                }}
              />
              <span dir="auto">
                {family ? i + 1 : story.objectId} · {story.original}
              </span>
            </label>
          ))}
        </details>
      )}
      {tool === "search" && (
        <input
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          aria-label="Search memories"
          placeholder={connected ? "What did we listen to?" : "Try radio"}
          maxLength={200}
          value={query}
          disabled={busy}
          onChange={(e) => {
            setQuery(e.target.value);
            if (family) allow(false);
            show({});
          }}
        />
      )}
      {connected && upload && (
        <>
          {take && tool !== "document" && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                reset();
                working(true);
                setFile(undefined);
                useRecording(false);
                try {
                  setFile(await spokenClip(take));
                  useRecording(true);
                } catch {
                  fail(
                    "Use a recording up to 30 seconds in a supported audio format.",
                  );
                } finally {
                  working(false);
                }
              }}
            >
              {usingTake ? "Current take selected" : "Use current recording"}
            </button>
          )}
          <label>
            {tool === "document" ? "JPG or PNG" : "Audio · up to 30 seconds"} ·
            4 MB max
            <input
              key={String(usingTake)}
              type="file"
              accept={formats}
              disabled={busy}
              onChange={(e) => {
                useRecording(false);
                setFile(e.target.files?.[0]);
                reset();
              }}
            />
          </label>
          {tool !== "dictate" && (
            <label>
              {tool === "document" ? "Written in" : "Dub into"}
              <select
                disabled={busy}
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  reset();
                }}
              >
                {(tool === "document" ? languages : dubLanguages).map(
                  (code) => (
                    <option key={code} value={code}>
                      {names[code][0]}
                    </option>
                  ),
                )}
              </select>
            </label>
          )}
        </>
      )}
      {connected && (
        <label>
          <input
            type="checkbox"
            checked={consent}
            disabled={busy}
            onChange={(e) => allow(e.target.checked)}
          />
          I have permission to send{" "}
          {collection
            ? "these selected stories" +
              (tool === "search" ? " and my query" : "")
            : upload
              ? "this file"
              : "microphone audio"}{" "}
          to Sarvam. Sessions or files may be retained and usage may cost
          credits.
        </label>
      )}
      {tool === "interview" && config.voice ? (
        consent ? (
          <Interview
            voice={config.voice}
            consent={consent}
            onAnswer={(text) => show({ text })}
          />
        ) : (
          <small>Allow audio to start an interview.</small>
        )
      ) : (
        <button
          type="button"
          className={s.action}
          disabled={
            busy ||
            (family && !connected && tool !== "search") ||
            (connected && (!consent || (upload && !file))) ||
            (collection && !excerpts.length) ||
            (tool === "search" && !query.trim())
          }
          onClick={run}
        >
          {busy
            ? "Working…"
            : connected || tool === "search"
              ? actions[tool]
              : family
                ? "Use the manual brief below"
                : "Try sample"}
        </button>
      )}
      {busy && (
        <small role="status">
          Keep this open. Processing can take a couple of minutes.
        </small>
      )}
      {tool === "archive" && !!excerpts.length && (
        <details>
          <summary>Prepare a call with Indus Cowork</summary>
          <p>
            With permission, paste the brief into{" "}
            <a
              href="https://indus.sarvam.ai/indus"
              target="_blank"
              rel="noreferrer"
            >
              Indus Cowork
            </a>
            . Bring its JSON reply back here with the same stories selected.
          </p>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(coworkBrief(shareable));
                fail("");
                setCopied(true);
              } catch {
                fail("Clipboard unavailable. Download the brief instead.");
              }
            }}
          >
            {copied ? "Brief copied" : "Copy brief"}
          </button>
          <a
            href={
              "data:text/plain;charset=utf-8," +
              encodeURIComponent(coworkBrief(shareable))
            }
            download="kissa-brief.txt"
          >
            Download private brief
          </a>
          <textarea
            aria-label="Cowork reply"
            value={paste}
            maxLength={2000}
            onChange={(e) => setPaste(e.target.value)}
          />
          <button
            type="button"
            disabled={busy || !paste.trim()}
            onClick={() => {
              try {
                show(readQuestion(paste, excerpts.length));
                fail("");
              } catch {
                show({});
                fail("Check the story number and question in the JSON reply.");
              }
            }}
          >
            Read reply
          </button>
        </details>
      )}
      {error && (
        <span role="alert">
          {error}{" "}
          {error.includes("Sign in") && (
            <a href="/login" target="_blank" rel="noreferrer">
              Sign in
            </a>
          )}
        </span>
      )}
      {result.index !== undefined &&
        (match ? (
          <div>
            <blockquote dir="auto">{match.original}</blockquote>
            <button type="button" onClick={() => onFind(match.objectId)}>
              {family ? "Open matching memory" : "Visit " + match.objectId}
            </button>
          </div>
        ) : (
          <span role="status">No match. Try a different word.</span>
        ))}
      {result.raw && (
        <details>
          <summary>
            {result.degraded
              ? "Cleanup unavailable · raw transcript"
              : "Original transcript"}
          </summary>
          <p dir="auto">{result.raw}</p>
          {family && (
            <button
              type="button"
              onClick={() => show({ ...result, text: result.raw })}
            >
              Review original wording
            </button>
          )}
        </details>
      )}
      {result.audio && (
        <>
          <audio controls src={result.audio} />
          {connected && (
            <a
              href={result.audio}
              download={
                "kissa-dub." +
                (result.audio.startsWith("data:audio/wav")
                  ? "wav"
                  : result.audio.startsWith("data:audio/mp4")
                    ? "m4a"
                    : "mp3")
              }
            >
              Download dub
            </a>
          )}
        </>
      )}
      {result.text !== undefined &&
        (tool === "archive" ? (
          <>
            <blockquote dir="auto" role="status">
              {result.text}
            </blockquote>
            {onQuestion && (
              <button
                type="button"
                onClick={() => {
                  onQuestion(result.text!);
                  close();
                }}
              >
                Review as question
              </button>
            )}
          </>
        ) : (
          <>
            <label>
              Review before saving
              <textarea
                dir="auto"
                value={result.text}
                onChange={(e) => show({ ...result, text: e.target.value })}
              />
            </label>
            {result.text.length > 500 && (
              <small>Shorten to 500 characters before using this draft.</small>
            )}
            <button
              type="button"
              disabled={!result.text.trim() || result.text.length > 500}
              onClick={() => {
                onDraft(result.text!.trim());
                close();
              }}
            >
              {draft ? "Replace draft" : "Use as draft"}
            </button>
          </>
        ))}
    </div>
  );
}
