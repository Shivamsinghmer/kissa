import { Check, House, BookHeart, Send, Users } from "lucide-react";
import { useApp } from "../i18n/AppProviders";
import { entryPhrase } from "./entryPhrase";
import ui from "./familyPath.module.css";

type Stage = "name" | "describe" | "check" | "share" | "invite" | "join";

export function FamilyPath({ stage }: { stage: Stage }) {
  const { lang, t, live } = useApp();
  const hindi = lang === "hi";
  const en = lang === "en";
  const tr = (a: string, b: string, other: string) =>
    en ? a : hindi ? b : other;
  if (stage === "join" || stage === "invite") {
    const invite = stage === "invite";
    const items = invite
      ? ([
          [
            Send,
            tr(
              "Send the link privately to one person.",
              "लिंक निजी तौर पर एक व्यक्ति को भेजें।",
              t.oneUse,
            ),
          ],
          [
            Users,
            live
              ? tr(
                  "They sign in and join this home.",
                  "वे साइन इन करके इस घर से जुड़ेंगे।",
                  t.joinInfo,
                )
              : t.sameBrowser,
          ],
          [
            BookHeart,
            tr(
              "Everyone in the home can hear or add stories.",
              "घर के सभी सदस्य यादें सुन और जोड़ सकते हैं।",
              t.privacy,
            ),
          ],
        ] as const)
      : ([
          [
            House,
            tr(
              "Join the home your family shared.",
              "परिवार के भेजे घर से जुड़ें।",
              t.join,
            ),
          ],
          [
            BookHeart,
            tr(
              "Choose an object to hear a story or leave your own.",
              "कोई चीज़ चुनकर याद सुनें या अपनी कहानी जोड़ें।",
              t.joinInfo,
            ),
          ],
        ] as const);
    return (
      <ol className={ui.tips}>
        {items.map(([Icon, line], i) => (
          <li key={i}>
            <Icon size={21} aria-hidden />
            {line}
          </li>
        ))}
      </ol>
    );
  }
  const current = ["name", "describe", "check", "share"].indexOf(stage);
  const labels = live
    ? [
        ["Name", "नाम"],
        ["Describe", "बताएँ"],
        ["Check", "देखें"],
        ["Share", "बाँटें"],
      ]
    : [
        ["Name", "नाम"],
        ["Describe", "बताएँ"],
        ["Check", "देखें"],
        ["Stories", "यादें"],
      ];
  return (
    <ol
      className={ui.progress}
      aria-label={entryPhrase(lang, "Your home progress", "घर बनाने के चरण")}
    >
      {labels.map(([eng, hi], i) => (
        <li
          key={eng}
          aria-current={i === current ? "step" : undefined}
          data-done={i < current}
        >
          <span>{i < current ? <Check aria-hidden size={15} /> : i + 1}</span>
          {entryPhrase(lang, eng, hi)}
        </li>
      ))}
    </ol>
  );
}
