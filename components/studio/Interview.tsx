import { useRef, useEffect, useState } from "react";
import type { VoiceConfig } from "../../lib/memoryTools";
import { mithuVoice } from "../../lib/mithuVoice";
import { accessToken } from "../../lib/client/kissa";
import type { ConversationAgent } from "./interview.generated.js";
import type { InteractionConfig } from "@sarvam/voice-agents-sdk/browser";
import { names, type SpokenLanguage } from "../../lib/languages";

export function Interview({
  voice,
  consent,
  onAnswer,
  home,
}: {
  voice: VoiceConfig;
  consent: boolean;
  onAnswer?: (text: string) => void;
  home?: {
    language: SpokenLanguage;
    turn: (role: "user" | "bot", text: string) => void;
    active: (value: boolean) => void;
    speaking: (value: boolean) => void;
  };
}) {
  const [status, setStatus] = useState("");
  const [active, setActive] = useState(false);
  const current = useRef<{ agent?: ConversationAgent } | null>(null);
  const playback = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hi = home?.language === "hi";
  function stop() {
    const call = current.current;
    current.current = null;
    clearTimeout(playback.current);
    if (call) {
      home?.active(false);
      home?.speaking(false);
    }
    void call?.agent?.stop().catch(() => {});
  }
  useEffect(() => {
    function hide() {
      if (!current.current) return;
      stop();
      setActive(false);
      setStatus("Microphone off");
    }
    function visibility() {
      if (document.hidden) hide();
    }
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", hide);
      document.removeEventListener("visibilitychange", visibility);
      stop();
    };
  }, []);
  useEffect(() => {
    if (!consent) {
      stop();
      setActive(false);
      setStatus("");
    }
  }, [consent]);
  async function start() {
    if (!consent || current.current) return;
    const call: { agent?: ConversationAgent } = {};
    current.current = call;
    setActive(true);
    home?.active(true);
    setStatus("Connecting…");
    let transcript = "";
    try {
      const [sdk, token] = await Promise.all([
        import("./interview.generated.js"),
        accessToken(),
      ]);
      if (current.current !== call) return;
      const audio = new sdk.BrowserAudioInterface();
      if (home) {
        let voiceEffect = mithuVoice();
        let queuedUntil = 0;
        const output = audio.output.bind(audio),
          interrupt = audio.interrupt.bind(audio);
        audio.output = async (bytes, rate = 16000) => {
          if (current.current !== call) return;
          home.speaking(true);
          clearTimeout(playback.current);
          const now = performance.now();
          queuedUntil = Math.max(now, queuedUntil) + (500 * bytes.byteLength) / rate;
          playback.current = setTimeout(
            () => home.speaking(false),
            100 + queuedUntil - now,
          );
          await output(voiceEffect(bytes, rate), rate);
        };
        audio.interrupt = () => {
          queuedUntil = 0;
          voiceEffect = mithuVoice();
          if (current.current === call) {
            clearTimeout(playback.current);
            home.speaking(false);
          }
          interrupt();
        };
      }
      // Permission can be granted after the dialog was closed. Always release
      // a late microphone stream and never forward it to an old session.
      const capture = audio.start.bind(audio);
      audio.start = async (callback) => {
        if (current.current !== call) return;
        try {
          await capture(async (bytes, frames) => {
            if (current.current === call) await callback(bytes, frames);
          });
        } catch {
          if (current.current === call) {
            stop();
            setActive(false);
            setStatus(
              "Couldn’t access the microphone. Check permission and try again.",
            );
          }
        } finally {
          if (current.current !== call) await audio.stop().catch(() => {});
        }
      };
      const agent = new sdk.ConversationAgent({
        apiKey: "",
        baseUrl: "/api/interview/",
        customHeaders: { Authorization: "Bearer " + token },
        config: {
          ...voice,
          ...(home
            ? {
                initial_language_name: names[
                  home.language
                ][0] as InteractionConfig["initial_language_name"],
                initial_bot_message: hi
                  ? "नमस्ते! मैं मिट्ठू, आपका एआई तोता। घर गाँव में था या शहर में?"
                  : home.language === "en"
                    ? "Hi, I’m Mithu, your AI parrot! Village or city?"
                    : undefined,
              }
            : {}),
          user_identifier: crypto.randomUUID(),
          user_identifier_type: "custom",
          interaction_type: sdk.InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
        },
        audioInterface: audio,
        transcriptCallback: async (msg) => {
          if (
            current.current === call &&
            msg.content.trim() &&
            (msg.role === "user" || msg.role === "bot")
          )
            home?.turn(msg.role, msg.content.trim());
          if (
            current.current === call &&
            msg.role === "user" &&
            msg.content.trim()
          ) {
            transcript = home ? "received" : (transcript + " " + msg.content.trim()).trim();
            onAnswer?.(transcript);
          }
        },
        endCallback: async () => {
          if (current.current !== call) return;
          stop();
          setActive(false);
          setStatus(
            transcript
              ? "Interview ended. Review your words."
              : "Interview ended without a transcript.",
          );
        },
      });
      call.agent = agent;
      await agent.start();
      if (current.current !== call) {
        await agent.stop();
        return;
      }
      void agent.waitForDisconnect().then(() => {
        if (current.current !== call) return;
        stop();
        setActive(false);
        setStatus(
          transcript
            ? "Interview ended. Review your words."
            : "Disconnected. Check microphone permission and try again.",
        );
      });
      if (!(await agent.waitForConnect(18))) throw Error();
      if (current.current === call)
        setStatus(
          home
            ? hi
              ? "माइक चालू है"
              : "Microphone on"
            : "Microphone on · Tell a story about this object.",
        );
    } catch {
      if (current.current !== call) return;
      stop();
      setActive(false);
      setStatus(
        "Couldn’t connect. Check sign-in, microphone permission and the published agent.",
      );
    }
  }
  return (
    <>
      <button
        type="button"
        disabled={!active && !consent}
        onClick={() => {
          if (active) {
            stop();
            setActive(false);
            setStatus("Interview stopped.");
          } else void start();
        }}
      >
        {home
          ? active
            ? hi
              ? "रुकें और देखें"
              : "Stop and review"
            : hi
              ? "बात शुरू करें"
              : "Start voice interview"
          : active
            ? "Stop interview"
            : "Start interview"}
      </button>
      <span role="status">{status}</span>
    </>
  );
}
