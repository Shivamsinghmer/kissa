"use client";
import { entryPhrase } from "./entryPhrase";
import type { Language } from "../../lib/languages";

import { useEffect, useState } from "react";
import { BookOpen, MessageCircleQuestion, Reply, Users } from "lucide-react";
import Link from "next/link";
import { routeCall } from "../../lib/client/kissa";
import type { Overview } from "../../lib/i18n/homeOverview";
import d from "./places.module.css";

export function useOverview(enabled: boolean, account?: string) {
  const [result, set] = useState<{ account: string; homes: Overview }>();
  useEffect(() => {
    if (!enabled || !account) {
      set(undefined);
      return;
    }
    const controller = new AbortController();
    const signal = controller.signal;
    let loading = false;
    async function load() {
      if (loading || document.hidden || !account) return;
      loading = true;
      try {
        const homes = await routeCall<Overview>("/api/family/overview", {
          signal,
        });
        if (!signal.aborted) set({ account, homes });
      } catch {
        if (!signal.aborted) set(undefined);
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = setInterval(load, 60000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("focus", load);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("focus", load);
    };
  }, [account, enabled]);
  return enabled && result?.account === account ? result?.homes : undefined;
}

export function PlanPrint({ map }: { map: Overview[string]["map"] }) {
  const span = Math.max(
    4,
    ...map.map((p) => Math.max(Math.abs(p.x), Math.abs(p.z))),
  );
  return (
    <svg width="104" height="116" viewBox="0 0 104 116" aria-hidden="true">
      <rect x="3" y="9" width="98" height="98" rx="19" fill="#f3dfbc" />
      <rect
        x="10"
        y="16"
        width="84"
        height="84"
        rx="12"
        fill="#fffaed"
        stroke="#bb8d60"
      />
      {map
        .filter((p) => !["floor", "back", "left", "right"].includes(p.asset))
        .map((p, i) => (
          <g
            key={i}
            transform={`translate(${52 + (35 * p.x) / span} ${58 + (35 * p.z) / span})`}
          >
            {p.asset === "neem" ? (
              <circle r="10" fill="#306754" />
            ) : (
              <rect
                x="-6"
                y="-4"
                width="12"
                height="8"
                rx="2"
                fill={p.asset === "charpai" ? "#b34d26" : "#ad8247"}
              />
            )}
          </g>
        ))}
    </svg>
  );
}

export function FamilyHighlights({
  id,
  home,
  lang,
}: {
  id: string;
  home: Overview[string];
  lang: Language;
}) {
  const t = (en: string, hi: string) => entryPhrase(lang, en, hi);
  const links = {
    story: [BookOpen, t("Latest story", "हाल की कहानी सुनें")],
    question: [
      MessageCircleQuestion,
      t("Answer a question", "सवाल का जवाब दें"),
    ],
    reply: [Reply, t("Latest reply", "हाल का जवाब पढ़ें")],
  } as const;
  return (
    <div className={d.highlights}>
      <span>
        <Users size={19} />
        {home.people} {t("Family members", "सदस्य")}
      </span>
      {home.events.map((event) => {
        const [Icon, label] = links[event.kind];
        const fragment = new URLSearchParams({
          memory: event.object,
          [event.kind === "story" ? "story" : "question"]: event.id,
        });
        return (
          <Link
            prefetch={false}
            key={event.kind}
            href={"/room/" + encodeURIComponent(id) + "#" + fragment}
          >
            <Icon size={20} />
            {label}
          </Link>
        );
      })}
    </div>
  );
}
