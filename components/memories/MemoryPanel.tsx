"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { LockKeyhole } from "lucide-react";
import { Recorder, VoicePlayer, type Take } from "./PrivateAudio";
import { QuestionCard } from "../questions/QuestionCard";
import { StoryCard } from "../stories/StoryCard";
import type {
  MemoryPanelClient,
  Story,
} from "../../lib/memories/types";
import {
  isMemoryAccessError,
  readMemories,
  type MemoryLoadResult,
} from "../../lib/memories/load";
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

type PanelState = (MemoryLoadResult | { status: "loading" }) & {
  scopeKey: string;
  client: MemoryPanelClient;
};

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
    client,
  });
  const [tab, setTab] = useState<MemoryTab>("stories");
  const [attempt, setAttempt] = useState(0);
  const [draft, edit] = useState<{
    scope: string; kind: "story" | "question" | "answer"; question?: string;
    text: string; language: Language; id: string;
    take?: Take; recording?: boolean;
  }>();
  const [failed, fail] = useState(false);
  const [busy, wait] = useState(false);
  const [playing, play] = useState<string>();
  const [withdraw, confirmWithdrawal] = useState(false);
  const [notice, announce] = useState("");
  const saving = useRef(false);
  const writeVersion = useRef(0);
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
    announce("");
    afterSave.current = null;
  }, [client, scopeKey]);

  useEffect(() => {
    let active = true;
    edit(undefined);
    fail(false);
    saving.current = false;
    wait(false);
    play(undefined);
    confirmWithdrawal(false);
    setState({ status: "loading", scopeKey, client });
    readMemories(client, roomId, objectId).then((result) => {
      if (active) {
        setState({ ...result, scopeKey, client });
        if (result.status === "inaccessible") closeRef.current?.focus();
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
      writeVersion.current += 1;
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
    if (saving.current) return false;
    if (draft?.take || draft?.recording) {
      if (!window.confirm("Discard this draft and its recording?")) return false;
    } else if (draft?.text.trim() && !window.confirm("Discard your unsaved words?")) return false;
    confirmWithdrawal(false);
    play(undefined);
    announce("");
    edit(undefined);
    fail(false);
    return true;
  }
  function close() {
    if (discard()) onClose();
  }
  function start(kind: "story" | "question" | "answer", question?: string) {
    announce("");
    play(undefined);
    confirmWithdrawal(false);
    edit({ kind, question, scope: scopeKey, text: "", id: crypto.randomUUID(), language: initialLanguage });
  }
  function hideMemories() {
    edit(undefined);
    fail(false);
    play(undefined);
    confirmWithdrawal(false);
    announce("");
    setState({ status: "inaccessible", scopeKey, client });
    contentRef.current?.focus();
  }

  async function submit() {
    if (!draft || draft.scope !== scopeKey || !draft.text.trim() || saving.current) return;
    if (draft.recording || (draft.take && !draft.take.allowed)) return;
    saving.current = true;
    const version = ++writeVersion.current;
    wait(true);
    fail(false);
    const { language, id, kind, question } = draft;
    const text = draft.text.trim();
    try {
      if (kind === "story" && client.addStory) {
        const take = draft.take;
        let audioRef = take?.audioRef;
        if (take && !audioRef) {
          if (!audio || !client.uploadRecording || !client.setAudioConsent) throw Error();
          if (!audio.consent) {
            const grant = await client.setAudioConsent(roomId, true);
            if (version !== writeVersion.current) return;
            if (!grant.consent) throw Error();
            setState((current) => current.status === "ready"
              ? { ...current, memories: { ...current.memories, audio: grant } } : current);
          }
          ({ audioRef } = await client.uploadRecording(roomId, objectId, take.blob, take.allowed));
          if (version !== writeVersion.current) return;
          // Retry a lost story response with this same upload and request ID.
          edit({ ...draft, take: { ...take, audioRef } });
        }
        await client.addStory(roomId, objectId, { text, language, requestId: id, ...(audioRef && { audioRef }) });
      } else if (kind === "question" && client.addQuestion) {
        await client.addQuestion(roomId, objectId, text, language, id);
      } else if (kind === "answer" && question && client.answerQuestion) {
        await client.answerQuestion(roomId, question, text, language, id);
      } else throw Error("Writing is unavailable.");
      if (version !== writeVersion.current) return;
      afterSave.current = kind === "story" ? "stories" : "questions";
      contentRef.current?.focus();
      setAttempt((n) => n + 1);
      onChanged(objectId);
    } catch (error) {
      if (version !== writeVersion.current) return;
      if (isMemoryAccessError(error)) hideMemories();
      else fail(true);
    } finally {
      if (version === writeVersion.current) {
        saving.current = false;
        wait(false);
      }
    }
  }

  async function removeAccess(story?: Story) {
    if (saving.current) return;
    if (story) {
      if (!story.isMine || !client.deleteStory) return;
      if (!window.confirm(story.audioRef
        ? "Delete this written story and its voice note from the room? Existing playback links may work for up to a minute."
        : "Delete this written story from the room? This cannot be undone.")) return;
    }
    play(undefined);
    saving.current = true;
    const version = ++writeVersion.current;
    wait(true);
    try {
      if (story) {
        if (!client.deleteStory) return;
        await client.deleteStory(roomId, story.id);
        if (version !== writeVersion.current) return;
        announce("Story removed.");
      } else {
        if (!client.setAudioConsent) return;
        const result = await client.setAudioConsent(roomId, false);
        if (version !== writeVersion.current) return;
        if (result.consent) throw Error();
        announce("Voice sharing withdrawn. Your written stories are still here.");
      }
      afterSave.current = "stories";
      retryMemories();
      onChanged(objectId);
    } catch (error) {
      if (version !== writeVersion.current) return;
      if (isMemoryAccessError(error)) hideMemories();
      else announce(story ? "Couldn’t confirm deletion. Reopen the room to check." : "Couldn’t confirm withdrawal. Try again.");
    } finally {
      if (version === writeVersion.current) {
        saving.current = false;
        wait(false);
      }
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
    state.scopeKey === scopeKey && state.client === client
      ? state
      : { status: "loading", scopeKey, client };
  const audio = !practice && viewState.status === "ready" && client.setAudioConsent &&
    client.uploadRecording && client.getPlaybackUrl ? viewState.memories.audio : undefined;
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
            disabled={busy}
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
          {viewState.status === "inaccessible" && (
            <p className={styles.notice} role="alert">
              You no longer have access to these memories.
            </p>
          )}
          {viewState.status === "ready" && draft?.scope === scopeKey && (
          <form className={styles.compose} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            {draft.question && <strong dir="auto">{questions.find((q) => q.id === draft.question)?.text}</strong>}
            <label>
              {draft.kind === "story" ? "Your story" : draft.kind === "question" ? "Your question" : "Your answer"}
              <textarea required autoFocus
                placeholder={audio && draft.kind === "story" ? "Write a few words, even with a voice note…" : undefined} dir="auto" disabled={busy} value={draft.text}
                maxLength={draft.kind === "story" ? 2000 : draft.kind === "question" ? 300 : 1000}
                onChange={(e) => edit({ ...draft, text: e.target.value, id: crypto.randomUUID() })} />
            </label>
            <label>Language
              <select value={draft.language} disabled={busy} onChange={(e) =>
                edit({ ...draft, language: languageSchema.parse(e.target.value), id: crypto.randomUUID() })}>
                {languages.map((code) => <option key={code} value={code}>{names[code][1]}</option>)}
              </select>
            </label>
            {audio && draft.kind === "story" && <Recorder take={draft.take} recording={!!draft.recording}
              busy={busy} onChange={(take, recording) => {
                fail(false);
                const id = crypto.randomUUID();
                edit((current) => current?.scope === scopeKey && current.kind === "story"
                  ? { ...current, take, recording, id: take && take.blob === current.take?.blob ? current.id : id }
                  : current);
              }} />}
            {failed && <p role="alert">Could not save. Your draft is still here.{draft.take && " Your voice may already be uploaded. Retry to finish saving."}</p>}
            <div className={styles.actions}>
              <button type="submit" className={styles.retry} disabled={busy || !draft.text.trim() || draft.recording || (draft.take && !draft.take.allowed)}>
                {busy ? "Saving…" : failed ? "Retry save" : draft.take ? "Save with voice" : "Save"}
              </button>
              <button type="button" disabled={busy} onClick={() => {
                if ((draft.take || draft.recording) && !discard()) return;
                edit(undefined);
                fail(false);
                contentRef.current?.focus();
              }}>Cancel</button>
            </div>
          </form>
        )}
        {viewState.status === "ready" && !draft && client.addStory && client.addQuestion && (
          <div className={styles.compose}>
            <button className={styles.retry} type="button" disabled={busy} onClick={() => start(tab === "stories" ? "story" : "question")}>
              {tab === "stories" ? "Add a story" : "Ask a question"}
            </button>
            {tab === "stories" && audio?.consent && <div className={styles.privacy}>
              <button type="button" aria-expanded={withdraw} disabled={busy} onClick={() => {
                confirmWithdrawal(!withdraw); announce(""); play(undefined);
              }}><LockKeyhole size={15} /> Voice privacy</button>
              {withdraw && <>
                <p>Withdrawing consent permanently stops new playback of all your recordings in this room. Written stories stay. Existing links can work for up to a minute.</p>
                <button type="button" disabled={busy} onClick={() => removeAccess()}>{busy ? "Withdrawing…" : "Withdraw my consent"}</button>
              </>}
            </div>}
            {notice && tab === "stories" && <small role="status">{notice}</small>}
            {practice && <small>Practice only · Saved in this browser</small>}
          </div>
        )}
        {viewState.status === "ready" && tab === "stories" && !draft &&
            (stories.length ? (
              <div className={styles.list}>
                {stories.map((story) => (
                  <StoryCard key={story.id} story={story}>
                    {audio && story.audioRef && client.getPlaybackUrl && (
                      <VoicePlayer active={playing === story.id} activate={() => play(story.id)}
                        disabled={busy} source={async () => {
                          if (!client.getPlaybackUrl) throw Error();
                          return (await client.getPlaybackUrl(roomId, story.id)).url;
                        }} />
                    )}
                    {story.isMine && client.deleteStory && (
                      <button type="button" className={styles.remove} disabled={busy}
                        onClick={() => removeAccess(story)}>
                        {story.audioRef ? "Delete story and voice note" : "Delete story"}
                      </button>
                    )}
                  </StoryCard>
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
