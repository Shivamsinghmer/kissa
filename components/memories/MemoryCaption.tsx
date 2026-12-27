import { useEffect, useId, useRef, useState } from "react";
import { names, type Language } from "../../lib/languages";
import { isMemoryAccessError } from "../../lib/memories/load";
import type { MemoryMessages } from "../../lib/memories/messages";
import type { CaptionSource, MemoryCaptionRequest } from "../../lib/memories/types";
import styles from "./MemoryPanel.module.css";

type CaptionState =
  | { status: "idle" | "loading" | "error" }
  | { status: "ready"; caption: string; language: Language };

export function MemoryCaption({
  roomId,
  content,
  target,
  request,
  messages,
  onAccessLost,
}: {
  roomId: string;
  content: CaptionSource;
  target: Language;
  request: MemoryCaptionRequest;
  messages: MemoryMessages;
  onAccessLost: () => void;
}) {
  const [state, setState] = useState<CaptionState>({ status: "idle" });
  const [visible, setVisible] = useState(false);
  const pending = useRef<symbol | null>(null);
  const captionId = useId();

  useEffect(() => () => { pending.current = null; }, []);

  async function toggle() {
    if (state.status === "ready") {
      setVisible(!visible);
      return;
    }
    if (pending.current) return;
    const token = Symbol();
    pending.current = token;
    setState({ status: "loading" });
    try {
      const result = await request(roomId, content, target);
      if (pending.current !== token) return;
      if (result.language !== target || !result.caption?.trim()) throw new Error();
      setState({ status: "ready", caption: result.caption, language: result.language });
      setVisible(true);
    } catch (error) {
      if (pending.current !== token) return;
      if (isMemoryAccessError(error)) onAccessLost();
      else setState({ status: "error" });
    } finally {
      if (pending.current === token) pending.current = null;
    }
  }

  return (
    <div className={styles.caption}>
      <button
        type="button"
        aria-expanded={visible}
        aria-controls={captionId}
        aria-disabled={state.status === "loading"}
        onClick={() => void toggle()}
      >
        {state.status === "loading" ? messages.captionLoading
          : state.status === "error" ? messages.retryCaption
          : visible ? messages.hideCaption
          : messages.showCaption.replace("{language}", names[target][1])}
      </button>
      <div id={captionId} aria-live="polite">
        {state.status === "error" && <p role="status">{messages.captionError}</p>}
        {state.status === "ready" && visible && (
          <>
            <span>{messages.captionLabel.replace("{language}", names[state.language][1])}</span>
            <p dir="auto" lang={state.language}>{state.caption}</p>
          </>
        )}
      </div>
    </div>
  );
}
