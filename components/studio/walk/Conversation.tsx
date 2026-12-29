import { useEffect, useRef, useState } from "react";
import { memoryPrompt } from "../../../lib/memories/prompts";
import { useStoryLanguage, translate } from "../StoryLanguage";
import { Send, Volume2, X } from "lucide-react";
import type { Encounter as PlacedObject } from "../../../lib/placement/walk";
import { interiors } from "../../../lib/placement/interiors";
import { followUp } from "./guide";
import { ListenMemory, type ReadMemory } from "./ListenMemory";
import { accessToken } from "../../../lib/client/kissa";
import type { Language } from "../../../lib/languages";
import notices from "../../../messages/studio/walkNotice.json";
import { Voice } from "./Voice";
import ui from "./walk.module.css";

type Pair = [string, string];
const questions: Partial<Record<PlacedObject["asset"], Pair[]>> = {
  marker: [
    ["Who used to keep this here?", "इसे यहाँ कौन रखा करता था?"],
    ["What do you remember about using it?", "इसे इस्तेमाल करने की कौन सी बात आपको याद है?"],
  ],
  chai: [
    [
      "Ginger or cardamom? How did your family make chai?",
      "अदरक या इलायची? आपके घर में चाय कैसे बनती थी?",
    ],
    ["Who would sit down for a cup with you?", "आपके साथ बैठकर चाय कौन पीता था?"],
  ],
  flowers: [
    [
      "What flowers grew near your front door?",
      "आपके घर के दरवाज़े के पास कौन से फूल खिलते थे?",
    ],
    [
      "Tell me about a day you decorated the house.",
      "घर सजाने के किसी ख़ास दिन के बारे में बताइए।",
    ],
  ],
  charpai: [
    [
      "Who stretched out on this charpai after lunch?",
      "दोपहर के खाने के बाद इस चारपाई पर कौन लेटता था?",
    ],
    [
      "What did they talk about as the evening cooled?",
      "शाम ढलते ही वे क्या बातें करते थे?",
    ],
  ],
  radio: [
    [
      "The dial lights up. What would you listen to together?",
      "रेडियो जल उठा। सब मिलकर क्या सुनते थे?",
    ],
    ["Who was always changing the station?", "स्टेशन बार-बार कौन बदलता था?"],
  ],
  pump: [
    [
      "The bucket is filling. Who came here for water?",
      "बाल्टी भर रही है। यहाँ पानी भरने कौन आता था?",
    ],
    [
      "What happened while you waited for your turn?",
      "अपनी बारी आने तक आप क्या करते थे?",
    ],
  ],
  neem: [
    [
      "What happened under this tree on summer afternoons?",
      "गर्मियों की दोपहर में इस पेड़ के नीचे क्या होता था?",
    ],
    ["Who planted it?", "इसे किसने लगाया था?"],
  ],
  matka: [
    [
      "How did that first sip of cool water taste?",
      "मटके के ठंडे पानी का पहला घूँट कैसा लगता था?",
    ],
    ["Who filled the matka in the morning?", "सुबह मटका कौन भरता था?"],
  ],
  chair: [
    ["Whose favourite chair was this?", "यह किसकी पसंदीदा कुर्सी थी?"],
    ["What could they see from here?", "उन्हें यहाँ से क्या दिखता था?"],
  ],
  lantern: [
    [
      "When the power went out, who lit the lantern?",
      "बिजली जाती थी तो लालटेन कौन जलाता था?",
    ],
    [
      "What stories did you hear by its light?",
      "इसकी रोशनी में आपने कौन सी कहानियाँ सुनीं?",
    ],
  ],
  tea: [
    ["Who made the evening chai?", "शाम की चाय कौन बनाता था?"],
    ["What did you talk about over tea?", "चाय पर आप लोग क्या बातें करते थे?"],
  ],
  trunk: [
    [
      "The lid opens. What did your family keep inside?",
      "संदूक खुल गया। घरवाले इसमें क्या रखते थे?",
    ],
    ["Who held the key?", "चाबी किसके पास रहती थी?"],
  ],
  tulsi: [
    ["Who took care of the tulsi plant?", "तुलसी की देखभाल कौन करता था?"],
    ["What else could you smell nearby?", "पास में और किस चीज़ की खुशबू आती थी?"],
  ],
};
export type Turn = {
  question: string;
  reply: string;
  caption?: string;
  next: string;
};
export function Conversation({
  hi,
  item,
  switched,
  toggle,
  name,
  live,
  turns,
  remember,
  family,
  readMemory,
  close,
}: {
  hi: boolean;
  item: PlacedObject;
  family?: (reply?: string) => void;
  readMemory?: ReadMemory;
  switched: boolean;
  toggle: () => void;
  name: string;
  live: boolean;
  turns: Turn[];
  remember: (t: Turn) => void;
  close: () => void;
}) {
  const [detected, detect] = useState<Language>();
  const [text, write] = useState(""),
    [busy, wait] = useState(false),
    [failed, fail] = useState(false),
    [speaking, speak] = useState(false),
    [mute, noVoice] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.speechSynthesis?.cancel();
    };
  }, []);
  const furniture = "interior" in item ? interiors[item.asset] : null;
  const prompts = furniture?.questions ?? questions[item.asset]!;
  const latest = turns.at(-1);
  const {
    lang: speech,
    ui: lang,
    auto,
    target,
    copy,
    promptSample: sample,
    prompt: readLanguage,
  } = useStoryLanguage();
  const [prompt, setPrompt] = useState<{ key: string; text: string }>();
  const promptKey = lang + ":" + item.asset;
  const [caption, setCaption] = useState("");
  const markerPrompt = item.asset==="marker" && !copy ? memoryPrompt({
    asset:item.asset, title:item.label, id:item.id, walkId:item.id, interior:false
  },hi) : undefined;
  const question =
    latest?.next ?? markerPrompt ?? (live && prompt?.key === promptKey ? prompt.text : undefined) ?? (copy ? sample[3] : prompts[0][hi ? 1 : 0]);
  useEffect(() => {
    if (!live || !copy || latest) return;
    const ctrl = new AbortController();
    translate(prompts[0][0], "en", lang, true, ctrl.signal)
      .then((value) => {
        if (!ctrl.signal.aborted) setPrompt({ key: promptKey, text: value });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [lang, live, copy, latest, promptKey]);
  useEffect(() => {
    setCaption("");
    if (!live || lang === target) return;
    const ctrl = new AbortController();
    translate(question, lang, target, true, ctrl.signal)
      .then((value) => {
        if (!ctrl.signal.aborted) setCaption(value);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [question, lang, target, live]);
  const stopMemory=useRef<(()=>void)|null>(null);
  async function listen() {
    stopMemory.current?.();
    const synth = window.speechSynthesis;
    if (!synth) {
      noVoice(true);
      return;
    }
    synth.cancel();
    if (speaking) {
      speak(false);
      return;
    }
    const spoken = readLanguage ?? lang;
    const voice = synth
      .getVoices()
      .find((v) => v.localService && v.lang.split("-")[0] === spoken);
    if (!voice) {
      noVoice(true);
      return;
    }
    let words = question;
    if (spoken !== lang) {
      try {
        if (!latest && (spoken === "hi" || spoken === "en"))
          words = prompts[0][spoken === "hi" ? 1 : 0];
        else if (spoken === target && caption) words = caption;
        else words = await translate(question, lang, spoken, live);
      } catch {
        noVoice(true);
        return;
      }
    }
    if (!alive.current) return;
    const line = new SpeechSynthesisUtterance(words);
    line.voice = voice;
    line.lang = voice.lang;
    line.onend = () => speak(false);
    line.onerror = () => {
      speak(false);
      noVoice(true);
    };
    speak(true);
    noVoice(false);
    synth.speak(line);
  }
  async function send() {
    const reply = text.trim();
    if (!reply || busy) return;
    wait(true);
    fail(false);
    const token = live ? await accessToken().catch(() => null) : null;
    if (!alive.current) return;
    const source = auto && detected ? detected : speech;
    const translated =
      token && target !== source
        ? translate(reply, source, target, true).catch(() => undefined)
        : undefined;
    // A custom marker has no asset code in the server's follow-up catalogue.
    const response = token && item.asset !== "marker"
      ? await followUp({
          asset: item.asset,
          language: lang,
          hi,
          turns: [
            ...turns
              .slice(-3)
              .map(({ question, reply }) => ({ question, reply })),
            { question, reply },
          ],
        }, token).catch(() => null)
      : null;
    const replyCaption = await translated;
    if (!alive.current) return;
    wait(false);
    if (token && item.asset !== "marker" && !response) {
      fail(true);
      return;
    }
    const next =
      response ??
      (copy
        ? turns.length
          ? copy.ask
          : copy.follow
        : turns.length === 0
          ? prompts[1][hi ? 1 : 0]
          : hi
            ? "इस याद की और कौन सी बात आप बताना चाहेंगे?"
            : "What else would you like to remember about that moment?");
    remember({ question, reply, next, caption: replyCaption });
    detect(undefined);
    write("");
  }
  return (
    <>
      {furniture && (
        <button
          className={ui.action}
          aria-pressed={switched}
          type="button"
          onClick={toggle}
        >
          {copy && "interior" in item
            ? copy[`${item.asset}${switched ? "stop" : "start"}`]
            : (switched ? furniture.stop : furniture.start)[hi ? 1 : 0]}
        </button>
      )}
      <section className={ui.dialog} aria-label={name}>
        <div className={ui.row}>
          <strong>
            {name} · {hi ? "किस्सा" : "Kissa"}
          </strong>
          <button
            onClick={listen}
            aria-label={hi ? "सुनें" : "Read aloud"}
            aria-pressed={speaking}
          >
            <Volume2 />
          </button>
          <button
            onClick={close}
            aria-label={hi ? "बंद करें" : "Close conversation"}
          >
            <X />
          </button>
        </div>
        <div className={ui.memoryActions}>
        {family && <button type="button" onClick={() => family(latest?.reply)}>
          {latest ? hi ? "जवाब को कहानी बनाएं" : "Review reply as a story" : hi ? "यादें पढ़ें" : "Open memories"}
        </button>}
        {readMemory && !speaking && <ListenMemory id={item.id} read={readMemory} stop={stopMemory}/>}
        </div>
        {latest && (
          <details>
            <summary>
              {hi ? "आपकी बातें" : (copy?.inRoom ?? "Your replies")} (
              {turns.length}) · {latest.reply.slice(0, 52)}
            </summary>
            {turns.map((turn, i) => (
              <p key={i}>
                {turn.question}
                <br />
                <b dir="auto">{turn.reply}</b>
                {turn.caption && (
                  <span lang={target} dir="auto">
                    <br />
                    {turn.caption}
                  </span>
                )}
              </p>
            ))}
          </details>
        )}
        <p dir="auto" aria-live="polite">
          {question}
        </p>
        {caption && (
          <p dir="auto" lang={target} className={ui.caption}>
            {caption}
          </p>
        )}
        <form
          className={ui.row}
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            dir="auto"
            value={text}
            disabled={busy}
            maxLength={500}
            onChange={(e) => { detect(undefined); write(e.target.value); }}
            aria-label={hi ? "आपका जवाब" : (copy?.reply ?? "Your reply")}
            placeholder={copy?.reply ?? (hi ? "जवाब लिखें…" : "Tell Kissa…")}
          />
          {live && !busy && <Voice hi={hi} onText={(value, language) => { detect(language); write(value); }} />}
          <button
            className={ui.green}
            disabled={busy || !text.trim()}
            aria-label={hi ? "भेजें" : "Send reply"}
          >
            {busy ? "…" : <Send />}
          </button>
        </form>
        <small>
          {failed
            ? hi
              ? "जवाब नहीं आया। फिर कोशिश करें।"
              : "No response. Try again."
            : mute
              ? hi
                ? "इस भाषा की आवाज़ उपलब्ध नहीं है।"
                : "No local voice for this language."
              : live
                ? hi
                  ? "आवाज़ और बातचीत Sarvam को भेजी जाती हैं।"
                  : "Recording sends audio to Sarvam. Sending shares this conversation with Sarvam."
                : family
                  ? hi ? "जवाब इस सैर तक रहेगा। सहेजने के लिए यादें खोलें।" : notices[lang as keyof typeof notices] ?? "Replies last for this walk. Open memories to save a story."
                : hi
                  ? "डेमो के सवाल · बातें केवल इस सैर तक।"
                  : "Guided demo · replies last only for this walk."}
        </small>
      </section>
    </>
  );
}
