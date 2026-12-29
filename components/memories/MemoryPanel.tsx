"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { LockKeyhole } from "lucide-react";
import { Recorder, VoicePlayer, type Take } from "./PrivateAudio";
import { MemoryTools } from "../studio/MemoryTools";
import { FamilyMedia, GeneratedVoice, Transcript } from "./FamilyMedia";
import type { FamilyTarget } from "../../lib/placement/family";
import { memoryPrompt, journal } from "../../lib/memories/prompts";
import { MemoryCaption } from "./MemoryCaption";
import { useApp } from "../i18n/AppProviders";
import { QuestionCard } from "../questions/QuestionCard";
import { StoryCard } from "../stories/StoryCard";
import type {
  MemoryPanelClient,
  ObjectMemories,
  Question,
  Story,
} from "../../lib/memories/types";
import {
  isMemoryAccessError,
  readMemories,
  type MemoryLoadResult,
} from "../../lib/memories/load";
import { languages, names, languageSchema, type Language } from "../../lib/languages";
import { captionMemory } from "../../lib/memories/caption";
import { memoryMessages, type MemoryMessages } from "../../lib/memories/messages";
import { findNewMemories, type NewMemoryIds } from "../../lib/memories/updates";
import styles from "./MemoryPanel.module.css";

type MemoryTab = "stories" | "questions";

export type MemoryPanelProps = {
  roomId: string;
  objectId: string;
  objectLabel: string;
  target?: FamilyTarget;
  initialReply?: string;
  arrival?: { tab: MemoryTab; id: string };
  client: MemoryPanelClient;
  initialLanguage?: Language;
  practice?: boolean;
  onClose: () => void;
  onChanged: (objectId: string) => void;
};

type PanelState = (MemoryLoadResult | { status: "loading" }) & {
  scopeKey: string;
  client: MemoryPanelClient;
  newItems?: NewMemoryIds;
};

type RemoteMemories =
  | { status: "changed"; basedOn: ObjectMemories; memories: ObjectMemories }
  | { status: "offline" | "error" };

function describeUpdate(items: NewMemoryIds, messages: MemoryMessages, objectLabel: string) {
  const { stories, questions, replies } = items;
  const added = stories.size + questions.size + replies.size;
  if (added !== 1) return messages.memoriesUpdated;
  const message = stories.size ? messages.newStory : questions.size ? messages.newQuestion : messages.newReply;
  return message.replace("{object}", objectLabel);
}

export function MemoryPanel({
  roomId,
  objectId,
  objectLabel,
  client,
  onClose, onChanged, practice, target, initialReply, initialLanguage, arrival,
}: MemoryPanelProps) {
  const { api, lang, user } = useApp();
  const messages = memoryMessages(lang);
  const hi = lang === "hi";
  const incoming = useRef(initialReply);
  const destination = useRef(arrival);
  const [clipKey, newClip] = useState(0);
  const [preferredCaption, chooseCaption] = useState<Language>(
    () => api.choices().preferences.captions,
  );
  const accountId = user?.id;
  useEffect(() => {
    let active = true;
    chooseCaption(api.choices().preferences.captions);
    if (accountId) {
      void api.client.getProfile().then(
        (profile) => {
          if (active && profile?.id === accountId) chooseCaption(profile.preferences.captions);
        },
        () => {},
      );
    }
    return () => { active = false; };
  }, [api, accountId]);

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
    take?: Take; recording?: boolean; date?: string;
  }>();
  const [failed, fail] = useState(false);
  const [busy, wait] = useState(false);
  const [playing, play] = useState<string>();
  const [withdraw, confirmWithdrawal] = useState(false);
  const [notice, announce] = useState("");
  const [remoteMemories, setRemoteMemories] = useState<RemoteMemories | null>(null);
  const checkRemote = useRef<(() => Promise<void>) | null>(null);
  const saving = useRef(false);
  const writeVersion = useRef(0);
  // A slow read must not override a tab the visitor has already chosen.
  const requestedTab = useRef<MemoryTab | null>(null);
  function chooseTab(next: MemoryTab) {
    requestedTab.current = next;
    setTab(next);
  }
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
    requestedTab.current = null;
    edit(undefined);
    fail(false);
    saving.current = false;
    wait(false);
    play(undefined);
    confirmWithdrawal(false);
    setRemoteMemories(null);
    setState({ status: "loading", scopeKey, client });
    const controller = new AbortController();
    readMemories(client, roomId, objectId, controller).then((result) => {
      if (active) {
        setState({ ...result, scopeKey, client });
        if (result.status === "inaccessible") closeRef.current?.focus();
        if (incoming.current && result.status === "ready" && client.addStory) {
          edit({kind:"story", scope:scopeKey, text:incoming.current.slice(0,2000),
            id:crypto.randomUUID(), language:initialLanguage ?? lang});
          incoming.current = undefined;
          setTab("stories");
          return;
        }
        const preferred = requestedTab.current ?? afterSave.current ?? destination.current?.tab;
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
      controller.abort();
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
  }, [onClose, draft, busy, messages]);

  function discard() {
    if (saving.current) return false;
    if (draft?.take || draft?.recording) {
      if (!window.confirm(messages.confirmDiscardRecording)) return false;
    } else if (draft?.text.trim() && !window.confirm(messages.confirmDiscard)) return false;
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
  function start(kind: "story" | "question" | "answer", question?: string, text = "") {
    announce("");
    play(undefined);
    confirmWithdrawal(false);
    edit({ kind, question, scope: scopeKey, text, id: crypto.randomUUID(), language: lang });
  }
  const hideMemories = useCallback(() => {
    writeVersion.current += 1;
    saving.current = false;
    wait(false);
    edit(undefined);
    fail(false);
    play(undefined);
    confirmWithdrawal(false);
    announce("");
    setRemoteMemories(null);
    setState({ status: "inaccessible", scopeKey, client });
    contentRef.current?.focus();
  }, [scopeKey, client]);

  async function submit() {
    if (!draft || draft.scope !== scopeKey || !draft.text.trim() || saving.current) return;
    if (draft.recording || (draft.take && !draft.take.allowed)) return;
    saving.current = true;
    const version = ++writeVersion.current;
    wait(true);
    fail(false);
    const { language, id, kind, question } = draft;
    const text = (draft.date ? draft.date + " · " : "") + draft.text.trim();
    if (text.length > 2000) { saving.current = false; wait(false); fail(true); return; }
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
      if (!window.confirm(story.audioRef ? messages.confirmDeleteVoice : messages.confirmDeleteStory)) return;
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
        announce(messages.storyRemoved);
      } else {
        if (!client.setAudioConsent) return;
        const result = await client.setAudioConsent(roomId, false);
        if (version !== writeVersion.current) return;
        if (result.consent) throw Error();
        announce(messages.withdrawn);
      }
      afterSave.current = "stories";
      retryMemories();
      onChanged(objectId);
    } catch (error) {
      if (version !== writeVersion.current) return;
      if (isMemoryAccessError(error)) hideMemories();
      else announce(story ? messages.deleteError : messages.withdrawError);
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
    chooseTab(nextButton.dataset.tab === "questions" ? "questions" : "stories");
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
    } else if (!event.shiftKey && (document.activeElement === last || (document.activeElement && !!(last.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING)))) {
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
  const book = target && journal(target);
  const ordered = book==="timeline" ? [...stories].sort((a,b)=>{
    const date = (s: Story) => /^\d{4}-\d\d-\d\d · /.test(s.text) ? s.text.slice(0,10) : s.createdAt;
    return date(a).localeCompare(date(b));
  }) : stories;
  const excerpts = stories.map(story => ({ objectId:story.id, original:story.text.slice(0,500) }));
  const questions =
    viewState.status === "ready" ? viewState.memories.questions : [];
  const currentMemories = viewState.status === "ready" ? viewState.memories : undefined;
  const liveMemories = client.mode === "live" && !practice;
  const refreshBlocked = Boolean(draft || busy || withdraw);
  const captionRequest = liveMemories ? client.captionMemory ?? captionMemory : undefined;
  const captionTargets = [...new Set([lang, preferredCaption])];

  function renderCaptions(original: Pick<Question, "text" | "language">, storyId?: string) {
    const source = original.language;
    if (!captionRequest || !source) return null;
    return captionTargets.filter((target) => target !== source).map((target) => (
      <MemoryCaption
        key={JSON.stringify([storyId, original.text, original.language, target])}
        roomId={roomId}
        content={storyId ? { storyId } : { text: original.text, source }}
        target={target}
        request={captionRequest}
        messages={messages}
        onAccessLost={hideMemories}
      />
    ));
  }

  useEffect(() => {
    if (!liveMemories || !currentMemories) return;
    const basedOn = currentMemories;
    const current = JSON.stringify(basedOn);
    let active = true;
    let pending: AbortController | undefined;

    async function checkForChanges() {
      if (!active || pending || document.hidden) return;
      if (!navigator.onLine) {
        offline();
        return;
      }
      const request = new AbortController();
      pending = request;
      const result = await readMemories(client, roomId, objectId, request);
      if (!active || pending !== request) return;
      pending = undefined;
      if (result.status === "inaccessible") hideMemories();
      else if (result.status === "ready") {
        setRemoteMemories(JSON.stringify(result.memories) === current
          ? null
          : { status: "changed", basedOn, memories: result.memories });
      } else {
        setRemoteMemories({ status: navigator.onLine ? "error" : "offline" });
      }
    }

    function offline() {
      pending?.abort();
      pending = undefined;
      setRemoteMemories({ status: "offline" });
    }

    checkRemote.current = checkForChanges;
    const timer = window.setInterval(checkForChanges, 5000);
    window.addEventListener("offline", offline);
    window.addEventListener("online", checkForChanges);
    window.addEventListener("focus", checkForChanges);
    document.addEventListener("visibilitychange", checkForChanges);
    if (!navigator.onLine) offline();
    return () => {
      active = false;
      pending?.abort();
      checkRemote.current = null;
      window.clearInterval(timer);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", checkForChanges);
      window.removeEventListener("focus", checkForChanges);
      document.removeEventListener("visibilitychange", checkForChanges);
    };
  }, [client, roomId, objectId, liveMemories, currentMemories, hideMemories]);

  useEffect(() => {
    if (refreshBlocked || saving.current || remoteMemories?.status !== "changed"
      || remoteMemories.basedOn !== currentMemories) return;
    const { basedOn, memories } = remoteMemories;
    setState((current) => current.status === "ready" && current.memories === basedOn
      ? { ...current, memories, newItems: findNewMemories(basedOn, memories) }
      : current);
    setRemoteMemories(null);
  }, [refreshBlocked, remoteMemories, currentMemories]);

  useEffect(() => {
    const target = destination.current;
    if (!target || viewState.status !== "ready" || tab !== target.tab) return;
    destination.current = undefined;
    document.getElementById("memory-" + (tab === "questions" ? "question-" : "story-") + target.id)?.focus();
  }, [viewState.status, tab]);
  const newItems = viewState.newItems;
  const syncStatus = viewState.status !== "ready" ? ""
    : remoteMemories?.status === "offline" ? messages.reconnect
    : remoteMemories?.status === "error" ? messages.updateError
    : remoteMemories?.status === "changed" && refreshBlocked
      ? draft ? messages.newMemories + " " + messages.finishDraft : messages.newMemories
      : newItems ? describeUpdate(newItems, messages, objectLabel) : "";
  const announcementKey = newItems
    ? JSON.stringify([[...newItems.stories], [...newItems.questions], [...newItems.replies]])
    : "";

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-panel-title"
        lang={lang === "hi" ? "hi" : "en"}
        onKeyDown={keepFocusInPanel}
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{messages.memories}</p>
            <h2 id="memory-panel-title">{objectLabel}</h2>
          </div>
          <button
            ref={closeRef}
            className={styles.close}
            type="button"
            disabled={busy}
            aria-label={messages.close.replace("{object}", objectLabel)}
            onClick={close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div
          className={styles.tabs}
          role="tablist"
          aria-label={messages.memoriesFor.replace("{object}", objectLabel)}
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
            onClick={() => tab !== "stories" && discard() && chooseTab("stories")}
            onKeyDown={moveTab}
          >
            {messages.stories} {viewState.status === "ready" ? `(${stories.length})` : ""}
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
            onClick={() => tab !== "questions" && discard() && chooseTab("questions")}
            onKeyDown={moveTab}
          >
            {messages.questions} {viewState.status === "ready" ? `(${questions.length})` : ""}
          </button>
        </div>

        {liveMemories && viewState.status === "ready" && (
          <div className={syncStatus ? styles.updateNotice : undefined}>
            <div role="status">{syncStatus && <span key={announcementKey}>{syncStatus}</span>}</div>
            {remoteMemories?.status === "error" && (
              <button type="button" onClick={() => {
                contentRef.current?.focus();
                void checkRemote.current?.();
              }}>{messages.retry}</button>
            )}
          </div>
        )}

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
              {messages.loading}
            </p>
          )}
          {viewState.status === "error" && (
            <div className={styles.notice} role="alert">
              <p>{messages.loadError}</p>
              <button
                className={styles.retry}
                type="button"
                onClick={retryMemories}
              >
                {messages.retry}
              </button>
            </div>
          )}
          {viewState.status === "inaccessible" && (
            <p className={styles.notice} role="alert">
              {messages.noAccess}
            </p>
          )}
          {viewState.status === "ready" && target && tab === "stories" && <>
            <FamilyMedia target={target} hi={hi} />
            {!draft && client.addQuestion && <div className={styles.prompt}>
              <p dir="auto">{memoryPrompt(target,hi)}</p>
              <button type="button" onClick={()=>{setTab("questions"); start("question",undefined,memoryPrompt(target,hi));}}>
                {hi ? "परिवार से पूछें" : "Ask the family"}</button>
            </div>}
          </>}
          {viewState.status === "ready" && draft?.scope === scopeKey && (
          <form className={styles.compose} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            {draft.question && <strong dir="auto">{questions.find((q) => q.id === draft.question)?.text}</strong>}
            {draft.kind === "story" && book==="timeline" && <label>{hi ? "याद की तारीख" : "Date of this memory"}
              <input type="date" disabled={busy} value={draft.date ?? ""} onChange={e=>
                edit({...draft,id:crypto.randomUUID(),date:e.target.value})}/>
            </label>}
            <label>
              {draft.kind === "story" ? messages.yourStory : draft.kind === "question" ? messages.yourQuestion : messages.yourAnswer}
              <textarea required autoFocus
                placeholder={draft.kind !== "story" ? undefined : book==="recipe" ? hi ? "सामग्री, विधि, और दादी की एक तरकीब…" : "Ingredients, steps and Dadi’s secret…" : book==="letter" ? hi ? "चिट्ठी किसने लिखी थी?" : "Who wrote it? What did they say?" : audio ? messages.voicePlaceholder : undefined} dir="auto" disabled={busy} value={draft.text}
                maxLength={draft.kind === "story" ? book==="timeline" ? 1987 : 2000 : draft.kind === "question" ? 300 : 1000}
                onChange={(e) => edit({ ...draft, text: e.target.value, id: crypto.randomUUID() })} />
            </label>
            <label>{messages.language}
              <select value={draft.language} disabled={busy} onChange={(e) =>
                edit({ ...draft, language: languageSchema.parse(e.target.value), id: crypto.randomUUID() })}>
                {languages.map((code) => <option key={code} value={code}>{names[code][1]}</option>)}
              </select>
            </label>
            {audio && draft.kind === "story" && <Recorder messages={messages} take={draft.take} recording={!!draft.recording}
              busy={busy} onChange={(take, recording) => {
                fail(false);
                if (take?.blob !== draft.take?.blob) newClip(n=>n+1);
                const id = crypto.randomUUID();
                edit((current) => current?.scope === scopeKey && current.kind === "story"
                  ? { ...current, take, recording, id: take && take.blob === current.take?.blob ? current.id : id }
                  : current);
              }} />}
            {target && !practice && draft.kind === "story" && !draft.recording && !busy && <div key={clipKey}>
              {draft.take && <Transcript blob={draft.take.blob} hi={hi} apply={(text,language)=>{
                edit({...draft, text, language: languageSchema.safeParse(language).data ?? draft.language, id:crypto.randomUUID()});
              }}/>}
              <MemoryTools family stories={[]} lang={draft.language} draft={draft.text}
                take={draft.take?.blob} only={["dictate","document","interview","dub"]}
                defaultTool={book==="letter" || book==="recipe" ? "document" : /phone|फ़ोन/.test(target.title.toLowerCase()) ? "interview" : "dictate"}
                onFind={()=>{}} onDraft={text=>edit({...draft,text,id:crypto.randomUUID()})} />
            </div>}
            {failed && <p role="alert">{messages.saveError}{draft.take && " " + messages.uploadRetry}</p>}
            <div className={styles.actions}>
              <button type="submit" className={styles.retry} disabled={busy || (!!draft.date && draft.text.length > 1987) || !draft.text.trim() || draft.recording || (draft.take && !draft.take.allowed)}>
                {busy ? messages.saving : failed ? messages.retrySave : draft.take ? messages.saveVoice : messages.save}
              </button>
              <button type="button" disabled={busy} onClick={() => {
                if ((draft.take || draft.recording) && !discard()) return;
                edit(undefined);
                fail(false);
                contentRef.current?.focus();
              }}>{messages.cancel}</button>
            </div>
          </form>
        )}
        {viewState.status === "ready" && !draft && client.addStory && client.addQuestion && (
          <div className={styles.compose}>
            <button className={styles.retry} type="button" disabled={busy} onClick={() => start(tab === "stories" ? "story" : "question")}>
              {tab === "stories" ? messages.addStory : messages.askQuestion}
            </button>
            {target && !practice && tab==="stories" && !!stories.length && <MemoryTools key={JSON.stringify(excerpts)} family lang={lang}
              stories={excerpts} draft="" only={["search","archive"]} defaultTool="search"
              onQuestion={text=>{setTab("questions"); start("question",undefined,text.slice(0,300));contentRef.current?.scrollTo(0,0);}}
              onFind={id=>document.getElementById("memory-story-"+id)?.focus()} onDraft={()=>{}} />}
            {tab==="stories" && book && book!=="story" && <small>{book==="timeline" ? hi ? "तारीख से क्रमबद्ध यादें" : "Timeline · stories in date order" :
              book==="letter" ? hi ? "चिट्ठियाँ · शब्द लिखें या पढ़वाएँ।" : "Letters · transcribe a note or type its words." :
                hi ? "घर की रसोई · अपनी विधि लिखें।" : "Family cookbook · keep ingredients and steps together."}</small>}
            {tab === "stories" && audio?.consent && <div className={styles.privacy}>
              <button type="button" aria-expanded={withdraw} disabled={busy} onClick={() => {
                confirmWithdrawal(!withdraw); announce(""); play(undefined);
              }}><LockKeyhole size={15} /> {messages.voicePrivacy}</button>
              {withdraw && <>
                <p>{messages.withdrawDetails}</p>
                <button type="button" disabled={busy} onClick={() => removeAccess()}>{busy ? messages.withdrawing : messages.withdraw}</button>
              </>}
            </div>}
            {notice && tab === "stories" && <small role="status">{notice}</small>}
          </div>
        )}
        {viewState.status === "ready" && tab === "stories" && !draft &&
            (stories.length ? (
              <div className={styles.list}>
                {ordered.map((story) => (
                  <div id={"memory-story-"+story.id} key={story.id} tabIndex={-1}>
                  <StoryCard story={story} messages={messages} isNew={newItems?.stories.has(story.id)}>
                    {renderCaptions(story, story.id)}
                    {audio && story.audioRef && client.getPlaybackUrl && (
                      <VoicePlayer messages={messages} active={playing === story.id} activate={() => play(story.id)}
                        onAccessLost={hideMemories}
                        disabled={busy} source={async () => {
                          if (!client.getPlaybackUrl) throw Error();
                          return (await client.getPlaybackUrl(roomId, story.id)).url;
                        }} />
                    )}
                    {target && liveMemories && !story.audioRef && <GeneratedVoice hi={hi} text={story.text} language={story.language} />}
                    {story.isMine && client.deleteStory && (
                      <button type="button" className={styles.remove} disabled={busy}
                        onClick={() => removeAccess(story)}>
                        {story.audioRef ? messages.deleteVoiceStory : messages.deleteStory}
                      </button>
                    )}
                  </StoryCard>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.notice}>{messages.emptyStories}</p>
            ))}
          {viewState.status === "ready" && tab === "questions" &&
            (questions.length ? (
              <div className={styles.list}>
                {questions.map((question) => (
                  <div key={question.id} id={"memory-question-" + question.id} tabIndex={-1}>
                <QuestionCard question={question} messages={messages} renderCaptions={renderCaptions}
                  isNew={newItems?.questions.has(question.id)} newReplyIds={newItems?.replies} />
                {!draft && client.answerQuestion && (
                  <button className={styles.retry} type="button" onClick={() => {
                    start("answer", question.id);
                    contentRef.current?.scrollTo(0, 0);
                  }}>{question.answer ? messages.addReply : messages.answer}</button>
                )}
              </div>
                ))}
              </div>
            ) : (
              <p className={styles.notice}>{messages.emptyQuestions}</p>
            ))}
        </div>
      </div>
    </div>
  );
}
