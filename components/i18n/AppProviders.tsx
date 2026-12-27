"use client";
import {
  createContext,
  useState,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { NextIntlClientProvider } from "next-intl";
import { studioMessages } from "../../lib/i18n/studioMessages";
import { entryClient } from "../../lib/i18n/entryClient";
import type { SessionUser } from "../../lib/contracts/rooms";
import { languageSchema, type Language } from "../../lib/languages";
import en from "../../messages/shell/en.json";
import candidates from "../../messages/shell/candidates.json";

type Ctx = {
  api: ReturnType<typeof entryClient>;
  user: SessionUser | null | undefined;
  lang: Language;
  setLang: (l: Language) => void;
  languageVersion: () => number;
  live: boolean;
};
const Context = createContext<Ctx | null>(null);
function deviceLanguage(): Language {
  try {
    return languageSchema.catch("en").parse(localStorage.getItem("kissa:interface"));
  } catch {
    return "en";
  }
}
export function AppProviders({
  live,
  children,
}: {
  live: boolean;
  children: ReactNode;
}) {
  const [api] = useState(() => entryClient(live));
  const [user, setUser] = useState<SessionUser | null>();
  const [lang, choose] = useState<Language>("en");
  const messages = useMemo(() => ({ studio: studioMessages(lang) }), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const edits = useRef(0);
  function setLang(next: Language) {
    edits.current++;
    choose(next);
    if (live && user) return;
    try {
      localStorage.setItem("kissa:interface", next);
    } catch {}
  }
  useEffect(() => {
    let stopped = false;
    let stop: () => void = () => {};
    choose(deviceLanguage());
    void api
      .restore()
      .catch(() => {})
      .then(() => {
        if (!stopped)
          stop = api.client.onSessionChange((u) => {
            if (!stopped) setUser(u);
          });
      });
    return () => {
      stopped = true;
      stop();
    };
  }, [api]);
  const account = user && user.id;
  useEffect(() => {
    if (!live || account === undefined) return;
    let active = true;
    const version = edits.current;
    // A restored session can open a private page without visiting /login.
    // Keep an account's interface choice out of shared device storage.
    choose(deviceLanguage());
    if (!account) return;
    void api.client
      .getProfile()
      .then((profile) => {
        if (active && version === edits.current && profile?.id === account)
          choose(profile.preferences.interface);
      })
      .catch(() => {
        // Keep the device language. The profile form provides retry controls.
      });
    return () => {
      active = false;
    };
  }, [account, api, live]);
  return (
    <Context.Provider value={{ api, live, user, lang, setLang, languageVersion: () => edits.current }}>
      <NextIntlClientProvider locale={lang} messages={messages} timeZone="Asia/Kolkata">
        {children}
      </NextIntlClientProvider>
    </Context.Provider>
  );
}
export function useApp() {
  const c = useContext(Context)!;
  const candidate = (candidates as Partial<Record<Language, typeof en>>)[
    c.lang
  ];
  return {
    ...c,
    t: { ...en, ...candidate },
    dir: ["ur", "sd", "ks"].includes(c.lang)
      ? ("rtl" as const)
      : ("ltr" as const),
  };
}
