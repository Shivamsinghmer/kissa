"use client";
import {
  createContext,
  useState,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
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
  live: boolean;
};
const Context = createContext<Ctx | null>(null);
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
  function setLang(next: Language) {
    choose(next);
    try {
      localStorage.setItem("kissa:interface", next);
    } catch {}
  }
  useEffect(() => {
    let stopped = false;
    let stop: () => void = () => {};
    try {
      choose(
        languageSchema
          .catch("en")
          .parse(localStorage.getItem("kissa:interface")),
      );
    } catch {}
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
  return (
    <Context.Provider value={{ api, live, user, lang, setLang }}>
      {children}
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
