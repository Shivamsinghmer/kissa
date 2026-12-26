"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { QuestionCard } from "../questions/QuestionCard";
import { StoryCard } from "../stories/StoryCard";
import type {
  MemoryPanelClient,
  ObjectMemories,
} from "../../lib/memories/types";
import { readMemories } from "../../lib/memories/load";
import { languages, names, languageSchema, type Language } from "../../lib/languages";
import styles from "./MemoryPanel.module.css";

type MemoryTab = "stories" | "questions";

export type MemoryPanelProps = {
  roomId: string;
  objectId: string;
  objectLabel: string;
  client: MemoryPanelClient;
  initialLanguage?: Language;
  practice?: boolean;
  onClose: () => void;
  onChanged: (objectId: string) => void;
};

type PanelState =
  | { status: "loading"; scopeKey: string }
  | { status: "error"; scopeKey: string }
  | { status: "ready"; scopeKey: string; memories: ObjectMemories };

export function MemoryPanel({
  roomId,
  objectId,
  objectLabel,
  client,
  onClose, onChanged, initialLanguage = "en", practice,
}: MemoryPanelProps) {
  const scopeKey = JSON.stringify([roomId, objectId]);
  const [state, setState] = useState<PanelState>({
    status: "loading",
    scopeKey,
  });
  const [tab, setTab] = useState<MemoryTab>("stories");
  const [attempt, setAttempt] = useState(0);
  const [draft, edit] = useState<{
    scope: string; kind: "story" | "question" | "answer"; question?: string;
    text: string; language: Language; id: string;
  }>();
  const [failed, fail] = useState(false);
  const [busy, wait] = useState(false);
  const saving = useRef(false);
  const afterSave = useRef<MemoryTab | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeRef.current?.focus();
    return () => returnFocusRef.current?.focus();
  }, []);

  useEffect(() => {
    let active = true;
    edit(undefined);
    fail(false);
    setState({ status: "loading", scopeKey });
    readMemories(client, roomId, objectId).then((result) => {
      if (active) {
        setState({ ...result, scopeKey });
        const preferred = afterSave.current;
        afterSave.current = null;
        setTab(preferred ?? (
          result.status === "ready" &&
            result.memories.stories.length === 0 &&
            result.memories.questions.length > 0
            ? "questions"
            : "stories")
        );
      }
    });
    return () => {
      active = false;
    };
  }, [attempt, client, objectId, roomId, scopeKey]);

  useEffect(() => {
    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, draft, busy]);

  function discard() {
    if (saving.current || (draft?.text.trim() && !window.confirm("Discard your unsaved words?"))) return false;
    edit(undefined);
    fail(false);
    return true;
  }
  function close() {
    if (discard()) onClose();
  }
  function start(kind: "story" | "question" | "answer", question?: string) {
    edit({ kind, question, scope: scopeKey, text: "", id: crypto.randomUUID(), language: initialLanguage });
  }
  async function submit() {
    if (!draft || draft.scope !== scopeKey || !draft.text.trim() || saving.current) return;
    saving.current = true;
    wait(true);
    fail(false);
    const { language, id, kind, question } = draft;
    const text = draft.text.trim();
    try {
      if (kind === "story" && client.addStory) {
        await client.addStory(roomId, objectId, { text, language, requestId: id });
      } else if (kind === "question" && client.addQuestion) {
        await client.addQuestion(roomId, objectId, text, language, id);
      } else if (kind === "answer" && question && client.answerQuestion) {
        await client.answerQuestion(roomId, question, text, language, id);
      } else throw Error("Writing is unavailable.");
      afterSave.current = kind === "story" ? "stories" : "questions";
      contentRef.current?.focus();
      setAttempt((n) => n + 1);
      onChanged(objectId);
    } catch {
      fail(true);
    } finally {
      saving.current = false;
      wait(false);
    }
  }

  function retryMemories() {
    contentRef.current?.focus();
    setAttempt((current) => current + 1);
  }

  function moveTab(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const tabButtons = Array.from(
      tabListRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]") ??
        [],
    );
    const currentIndex = tabButtons.indexOf(event.currentTarget);
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabButtons.length;
    if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + tabButtons.length) % tabButtons.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabButtons.length - 1;
    if (nextIndex === currentIndex) return;
    event.preventDefault();
    const nextButton = tabButtons[nextIndex];
    if (!discard()) return;
    nextButton.focus();
    setTab(nextButton.dataset.tab === "questions" ? "questions" : "stories");
  }

  function keepFocusInPanel(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]',
      ),
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const viewState: PanelState =
    state.scopeKey === scopeKey ? state : { status: "loading", scopeKey };
  const stories = viewState.status === "ready" ? viewState.memories.stories : [];
  const questions =
    viewState.status === "ready" ? viewState.memories.questions : [];

  return (
    <div
      className={styles.backdrop}
      aria-label={`${objectLabel} memories`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-panel-title"
        onKeyDown={keepFocusInPanel}
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Object memories</p>
            <h2 id="memory-panel-title">{objectLabel}</h2>
          </div>
          <button
            ref={closeRef}
            className={styles.close}
            type="button"
            aria-label={`Close memories for ${objectLabel}`}
            onClick={close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div
          className={styles.tabs}
          role="tablist"
          aria-label={`${objectLabel} memories`}
          ref={tabListRef}
        >
          <button
            id="memory-stories-tab"
            className={styles.tab}
            type="button"
            role="tab"
            aria-selected={tab === "stories"}
            aria-controls="memory-tab-panel"
            tabIndex={tab === "stories" ? 0 : -1}
            data-tab="stories"
            onClick={() => tab !== "stories" && discard() && setTab("stories")}
            onKeyDown={moveTab}
          >
            Stories {viewState.status === "ready" ? `(${stories.length})` : ""}
          </button>
          <button
            id="memory-questions-tab"
            className={styles.tab}
            type="button"
            role="tab"
            aria-selected={tab === "questions"}
            aria-controls="memory-tab-panel"
            tabIndex={tab === "questions" ? 0 : -1}
            data-tab="questions"
            onClick={() => tab !== "questions" && discard() && setTab("questions")}
            onKeyDown={moveTab}
          >
            Questions {viewState.status === "ready" ? `(${questions.length})` : ""}
          </button>
        </div>

        <div
          className={styles.content}
          ref={contentRef}
          id="memory-tab-panel"
          role="tabpanel"
          aria-labelledby={
            tab === "stories" ? "memory-stories-tab" : "memory-questions-tab"
          }
          tabIndex={0}
        >
          {viewState.status === "loading" && (
            <p className={styles.notice} role="status" aria-live="polite">
              Loading memories…
            </p>
          )}
          {viewState.status === "error" && (
            <div className={styles.notice} role="alert">
              <p>Memories could not be loaded.</p>
              <button
                className={styles.retry}
                type="button"
                onClick={retryMemories}
              >
                Try again
              </button>
            </div>
          )}
          {viewState.status === "ready" && draft?.scope === scopeKey && (
          <form className={styles.compose} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            {draft.question && <strong dir="auto">{questions.find((q) => q.id === draft.question)?.text}</strong>}
            <label>
              {draft.kind === "story" ? "Your story" : draft.kind === "question" ? "Your question" : "Your answer"}
              <textarea required autoFocus dir="auto" disabled={busy} value={draft.text}
                maxLength={draft.kind === "story" ? 2000 : draft.kind === "question" ? 300 : 1000}
                onChange={(e) => edit({ ...draft, text: e.target.value, id: crypto.randomUUID() })} />
            </label>
            <label>Language
              <select value={draft.language} disabled={busy} onChange={(e) =>
                edit({ ...draft, language: languageSchema.parse(e.target.value), id: crypto.randomUUID() })}>
                {languages.map((code) => <option key={code} value={code}>{names[code][1]}</option>)}
              </select>
            </label>
            {failed && <p role="alert">Could not save. Your draft is still here.</p>}
            <div>
              <button type="submit" className={styles.retry} disabled={busy || !draft.text.trim()}>
                {busy ? "Saving…" : failed ? "Retry save" : "Save"}
              </button>
              <button type="button" disabled={busy} onClick={() => { if (!saving.current) {
                edit(undefined); fail(false); contentRef.current?.focus();
              } }}>Cancel</button>
            </div>
          </form>
        )}
        {viewState.status === "ready" && !draft && client.addStory && client.addQuestion && (
          <div className={styles.compose}>
            <button className={styles.retry} type="button" onClick={() => start(tab === "stories" ? "story" : "question")}>
              {tab === "stories" ? "Add a story" : "Ask a question"}
            </button>
            {practice && <small>Practice only · Saved in this browser</small>}
          </div>
        )}
        {viewState.status === "ready" && tab === "stories" &&
            (stories.length ? (
              <div className={styles.list}>
                {stories.map((story) => (
                  <StoryCard key={story.id} story={story} />
                ))}
              </div>
            ) : (
              <p className={styles.notice}>No stories for this object yet.</p>
            ))}
          {viewState.status === "ready" && tab === "questions" &&
            (questions.length ? (
              <div className={styles.list}>
                {questions.map((question) => (
                  <div key={question.id}>
                <QuestionCard question={question} />
                {!draft && client.answerQuestion && (
                  <button className={styles.retry} type="button" onClick={() => {
                    start("answer", question.id);
                    contentRef.current?.scrollTo(0, 0);
                  }}>{question.answer ? "Add a reply" : "Answer"}</button>
                )}
              </div>
                ))}
              </div>
            ) : (
              <p className={styles.notice}>No questions for this object yet.</p>
            ))}
        </div>
      </div>
    </div>
  );
}
