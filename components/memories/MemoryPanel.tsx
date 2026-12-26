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
import styles from "./MemoryPanel.module.css";

type MemoryTab = "stories" | "questions";

export type MemoryPanelProps = {
  roomId: string;
  objectId: string;
  objectLabel: string;
  client: MemoryPanelClient;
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
  onClose,
}: MemoryPanelProps) {
  const scopeKey = JSON.stringify([roomId, objectId]);
  const [state, setState] = useState<PanelState>({
    status: "loading",
    scopeKey,
  });
  const [tab, setTab] = useState<MemoryTab>("stories");
  const [attempt, setAttempt] = useState(0);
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
    setState({ status: "loading", scopeKey });
    readMemories(client, roomId, objectId).then((result) => {
      if (active) {
        setState({ ...result, scopeKey });
        setTab(
          result.status === "ready" &&
            result.memories.stories.length === 0 &&
            result.memories.questions.length > 0
            ? "questions"
            : "stories",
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
        onClose();
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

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
    nextButton.focus();
    setTab(nextButton.dataset.tab === "questions" ? "questions" : "stories");
  }

  function keepFocusInPanel(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [tabindex="0"]',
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
        if (event.target === event.currentTarget) onClose();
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
            onClick={onClose}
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
            onClick={() => setTab("stories")}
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
            onClick={() => setTab("questions")}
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
                  <QuestionCard key={question.id} question={question} />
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
