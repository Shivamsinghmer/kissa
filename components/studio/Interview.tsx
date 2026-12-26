import { useRef, useEffect, useState } from "react";
import type { VoiceConfig } from "../../lib/memoryTools";
import { accessToken } from "../../lib/client/kissa";
import type { ConversationAgent } from "./interview.generated.js";

export function Interview({
  voice,
  consent,
  onAnswer,
}: {
  voice: VoiceConfig;
  consent: boolean;
  onAnswer: (text: string) => void;
}) {
  const [status, setStatus] = useState("");
  const [active, setActive] = useState(false);
  const current = useRef<{ agent?: ConversationAgent } | null>(null);
  function stop() {
    const call = current.current;
    current.current = null;
    void call?.agent?.stop().catch(() => {});
  }
  useEffect(() => () => stop(), []);
  async function start() {
    if (!consent || current.current) return;
    const call: { agent?: ConversationAgent } = {};
    current.current = call;
    setActive(true);
    setStatus("Connecting…");
    let transcript = "";
    try {
      const [sdk, token] = await Promise.all([
        import("./interview.generated.js"),
        accessToken(),
      ]);
      if (current.current !== call) return;
      const audio = new sdk.BrowserAudioInterface();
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
            msg.role === "user" &&
            msg.content.trim()
          ) {
            transcript = (transcript + " " + msg.content.trim()).trim();
            onAnswer(transcript);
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
        setStatus("Microphone on · Tell a story about this object.");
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
        {active ? "Stop interview" : "Start interview"}
      </button>
      <span role="status">{status}</span>
    </>
  );
}
