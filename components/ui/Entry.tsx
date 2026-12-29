"use client";
import { Wordmark } from "./Wordmark";
import { FamilyPath } from "./FamilyPath";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Plus,
  ArrowLeft,
  UserPlus,
  Trash2,
  LockKeyhole,
  Monitor,
  Check,
  Settings as Gear,
  Mail,
  House,
  UserRound,
  KeyRound,
  LoaderCircle,
  LogOut,
} from "lucide-react";
import { LanguagePicker } from "./LanguagePicker";
import {
  DEFAULT_PREFERENCES,
  isKissaError,
  type RoomSummary,
} from "../../lib/contracts/rooms";
import { useApp } from "../i18n/AppProviders";
import { watchDashboard } from "../../lib/i18n/dashboardRefresh";
import { InviteDialog } from "../invites/InviteDialog";
import s from "./entry.module.css";
import "./welcomeMotion.css";
import d from "./places.module.css";
import { entryPhrase } from "./entryPhrase";
import { Welcome, Listen, SpeakName } from "./Welcome";
import { FamilyHighlights, useOverview } from "./FamilyHighlights";
import { Doorway } from "./Doorway";
function Frame({ children, onSignIn }: { children: ReactNode; onSignIn?: () => void }) {
  const { t, dir, lang, setLang, live, user } = useApp();
  return (
    <main className={s.entry} lang={lang} dir={dir}>
      <header className={s.bar}>
        <Link href="/" className={s.logo}>
          <Wordmark />
        </Link>
        <LanguagePicker label={t.language} value={lang} choose={setLang} />
        {user ? (
          <Link aria-label={t.settings} href="/settings">
            <Gear size={21} />
          </Link>
        ) : (
          onSignIn ? <button onClick={onSignIn}>{t.login}</button> : <Link href="/login">{t.login}</Link>
        )}
      </header>
      <section className={s.body}>
        {!live && <span className={s.tag}>{t.fixture}</span>}
        {children}
      </section>
      {lang !== "en" && <footer>{t.unreviewed}</footer>}
    </main>
  );
}
function AccessFrame({
  children,
  onboarding = false,
  account,
  placeName,
}: {
  children: ReactNode;
  onboarding?: boolean;
  account?: ReactNode;
  placeName?: string;
}) {
  const { t, lang, dir, live, setLang } = useApp();
  return (
    <main
      className={`${s.entry} ${s.access}`}
      lang={lang}
      dir={dir}
      data-onboarding={onboarding}
      data-naming={placeName !== undefined}
    >
      <aside className={s.scene} aria-hidden="true">
        <Image
          src="/story/summer.webp"
          width={1672}
          height={941}
          unoptimized
          priority
          alt=""
        />
        {placeName !== undefined ? (
          <div className={d.plaque} data-filled={!!placeName}>
            <bdi>{placeName || t.hint}</bdi>
          </div>
        ) : (
          <p>
            {onboarding ? (
              lang === "en" ? (
                <>
                  One story,<em>many languages.</em>
                </>
              ) : (
                t.languageTitle
              )
            ) : (
              <>
                {t.headline}
                <em>{t.accent}</em>
              </>
            )}
          </p>
        )}
      </aside>
      <header className={s.mast}>
        <Link className={s.logo} href="/" aria-label={t.backHome}>
          <Wordmark />
        </Link>
        {account ?? (
          <LanguagePicker label={t.language} value={lang} choose={setLang} />
        )}
      </header>
      <section className={s.sheet}>
        <div className={s.content}>
          {!live && <span className={s.tag}>{t.fixture}</span>}
          {children}
          {lang !== "en" && <footer>{t.unreviewed}</footer>}
        </div>
      </section>
    </main>
  );
}

function ProfileProgress() {
  const { t } = useApp();
  return (
    <div role="status" aria-label={t.preferences}>
      <LoaderCircle className={s.spinner} size={24} />
    </div>
  );
}
function Feedback({ error, retry }: { error: string; retry?: () => void }) {
  const { t } = useApp();
  return error ? (
    <div className={s.error} role="alert">
      {error}{" "}
      {retry && (
        <button type="button" onClick={retry}>
          {t.retry}
        </button>
      )}
    </div>
  ) : null;
}
function Guard({
  children,
  onboarding = false,
}: {
  children: ReactNode;
  onboarding?: boolean;
}) {
  const { user, t } = useApp(),
    router = useRouter();
  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);
  return user ? (
    <div key={user.id}>{children}</div>
  ) : onboarding ? (
    <AccessFrame onboarding>
      <ProfileProgress />
    </AccessFrame>
  ) : (
    <main className={d.waiting} role="status" aria-label={t.loading}>
      <Wordmark />
    </main>
  );
}
export function Login({ invitation = false }: { invitation?: boolean } = {}) {
  const { api, live, user, t, setLang, lang, languageVersion } = useApp(),
    router = useRouter();
  const [email, setEmail] = useState(""),
    [passwordMode, setPasswordMode] = useState(false),
    [code, setCode] = useState(""),
    [sent, mark] = useState(0),
    [now, tick] = useState(0),
    [busy, wait] = useState(false),
    [error, say] = useState(""),
    [retry, attempt] = useState(0);
  const password = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const awaitingSession = live && user === undefined;
  const remain = Math.max(0, 30 - Math.floor((now - sent) / 1000));
  useEffect(() => {
    if (!sent || !remain) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sent, remain]);
  useEffect(() => {
    if (!user || invitation) return;
    if (!api.canCreate(user)) {
      router.replace("/dashboard");
      return;
    }
    const version = languageVersion();
    let current = true;
    api.client
      .getProfile()
      .then((p) => {
        if (!current) return;
        if (p && languageVersion() === version) setLang(p.preferences.interface);
        router.replace(p ? "/dashboard" : "/onboarding");
      })
      .catch(() => {
        if (current) say(t.failed);
      });
    return () => {
      current = false;
    };
  }, [user, api, router, retry, invitation]);
  useEffect(() => {
    if (
      location.hash.includes("error=") ||
      new URLSearchParams(location.search).has("error")
    ) {
      say(t.linkError);
      if (!invitation) history.replaceState(null, "", "/login");
    }
  }, []);
  async function send() {
    if (busy || !email.trim() || (sent && remain)) return;
    wait(true);
    say("");
    try {
      if (passwordMode) {
        if (!password.current?.value || !api.client.signInWithPassword) return;
        await api.client.signInWithPassword(email.trim(), password.current.value);
        return;
      }
      await api.client.requestSignIn(email.trim());
      const at = Date.now();
      mark(at);
      tick(at);
      setCode("");
    } catch {
      say(passwordMode ? t.passwordError : t.failed);
    } finally {
      if (password.current) password.current.value = "";
      wait(false);
    }
  }
  async function verify() {
    if (busy || !code.trim()) return;
    if (!live && Date.now() - sent > 600000) {
      say(t.expiredCode);
      return;
    }
    wait(true);
    say("");
    try {
      await api.client.verifyCode(email.trim(), code.trim());
    } catch {
      say(t.invalid);
    } finally {
      wait(false);
    }
  }
  return (
    <AccessFrame>
      <div className={s.panel} key={sent ? "verify" : "email"}>
        <div className={s.intro}>
          <h1>
            {lang === "en" ? (
              sent ? (
                <>
                  Enter your <em>code.</em>
                </>
              ) : (
                <>
                  {t.login} to <em>Kissa.</em>
                </>
              )
            ) : sent ? (
              t.verify
            ) : (
              t.login
            )}
          </h1>
          {!sent && <Welcome />}
          {!sent && <p>{invitation ? t.joinInfo : t.signPrompt}</p>}
          {!!sent && (
            <p>
              {live && (invitation ? (entryPhrase(lang, "Enter the email code here to return to this invitation.", "ईमेल का कोड यहीं डालें।") + " ") : t.paste + " ")}
              <bdi>{email}</bdi>
            </p>
          )}
        </div>
        <form
          aria-busy={busy || !!user || awaitingSession}
          onSubmit={(e) => {
            e.preventDefault();
            if (!user && !awaitingSession) void (sent ? verify() : send());
          }}
        >
          {!!sent && !live ? (
            <p className={s.practice}>
              {t.sampleCode} · <b dir="ltr">123456</b>
            </p>
          ) : null}
          <label>
            {sent ? t.code : t.email}
            <span className={s.inputWrap}>
              {sent ? <KeyRound size={19} /> : <Mail size={19} />}
              {sent ? (
                <input
                  autoFocus
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  dir="ltr"
                  required
                  className={s.otp}
                  maxLength={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value.trim())}
                  readOnly={!!user || busy}
                />
              ) : (
                <input
                  ref={emailInput}
                  type="email"
                  dir="ltr"
                  required
                  autoComplete="email"
                  value={email}
                  placeholder={
                    live ? "name@example.com" : "riya@example.invalid"
                  }
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={!!user || busy}
                />
              )}
            </span>
          </label>
          {passwordMode && (
            <label>
              {t.password}
              <span className={s.inputWrap}>
                <KeyRound size={19} />
                <input ref={password} type="password" dir="ltr" autoComplete="current-password"
                  required readOnly={!!user || busy} />
              </span>
            </label>
          )}
          <Feedback
            error={error}
            retry={
              user
                ? () => {
                    say("");
                    attempt((x) => x + 1);
                  }
                : undefined
            }
          />
          <button
            className={s.primary}
            disabled={busy || !!user || awaitingSession}
          >
            {sent ? t.verify : passwordMode ? t.login : t.send}
            {busy || user ? (
              <LoaderCircle className={s.spinner} size={19} />
            ) : (
              <ArrowRight size={19} />
            )}
          </button>
        </form>
        {user && error && (
          <button onClick={() => void api.client.signOut()}>{t.logout}</button>
        )}
        {!!sent && !user && (
          <div className={s.actions}>
            <button
              disabled={busy}
              onClick={() => {
                mark(0);
                say("");
                setCode("");
                requestAnimationFrame(() => emailInput.current?.focus());
              }}
            >
              {t.change}
            </button>
            <button disabled={busy || remain > 0} onClick={send}>
              {t.resend} {remain ? <bdi>{remain}s</bdi> : null}
            </button>
          </div>
        )}
        {!live && !sent && <small className={s.note}>{t.demoInfo}</small>}
        {live && !invitation && !sent && !user && api.client.signInWithPassword && (
          <div className={s.actions}>
            <button type="button" disabled={busy} onClick={() => {
              say("");
              setPasswordMode(!passwordMode);
              requestAnimationFrame(() => (email && !passwordMode ? password : emailInput).current?.focus());
            }}>
              {passwordMode ? t.code : t.usePassword}
            </button>
          </div>
        )}
      </div>
    </AccessFrame>
  );
}
function inLanguage(lang: typeof DEFAULT_PREFERENCES.interface) {
  return { interface: lang, captions: lang, prompt: lang, speech: lang };
}
function PreferencesForm({ first }: { first: boolean }) {
  const { api, t, setLang, lang, user } = useApp(),
    router = useRouter();
  const [name, write] = useState(""),
    [prefs, change] = useState(() => inLanguage(lang)),
    [auto, detect] = useState(true);
  const [speaking, speak] = useState(false);
  const [custom, customize] = useState(!first);
  const [busy, wait] = useState(false),
    [error, say] = useState(""),
    [ready, load] = useState(false),
    [retry, attempt] = useState(0);
  useEffect(() => {
    let current = true;
    api.client
      .getProfile()
      .then((p) => {
        if (!current) return;
        if (p) {
          write(p.displayName ?? "");
          change(p.preferences);
          detect(api.choices().auto);
        }
        load(true);
      })
      .catch(() => {
        if (current) say(t.failed);
      });
    return () => {
      current = false;
    };
  }, [api, retry]);
  async function submit() {
    if (!name.trim() || speaking || busy || !ready) return;
    wait(true);
    say("");
    try {
      await api.save({ displayName: name.trim(), preferences: prefs, auto }, user?.id);
      setLang(prefs.interface);
      router.replace("/dashboard");
    } catch {
      say(t.failed);
      wait(false);
    }
  }
  async function logout() {
    try {
      await api.client.signOut();
      router.replace("/");
    } catch {
      say(t.failed);
    }
  }
  const signOut = (
    <button type="button" onClick={logout} disabled={busy}>
      <LogOut size={17} /> {t.logout}
    </button>
  );
  return (
    <AccessFrame onboarding account={signOut}>
      <div className={s.panel}>
        <div className={s.intro}>
          <h1>
            {!first ? (
              t.settings
            ) : lang === "en" ? (
              <>
                Make yourself <em>at home.</em>
              </>
            ) : (
              t.welcome
            )}
          </h1>
          <p>{t.guide}</p>
          {first && <Listen text={t.guide} />}
        </div>
        <Feedback
          error={error}
          retry={
            ready
              ? undefined
              : () => {
                  say("");
                  attempt((x) => x + 1);
                }
          }
        />
        {!ready && !error && <ProfileProgress />}
        {ready && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label>
              {t.name}
              <span className={s.inputWrap}>
                <UserRound size={19} />
                <input
                  required
                  maxLength={80}
                  value={name}
                  readOnly={speaking || busy}
                  dir="auto"
                  onChange={(e) => write(e.target.value)}
                  placeholder="Riya"
                />
              </span>
            </label>
            {first && <SpeakName write={write} limit={80} active={speaking} onActive={speak} busy={busy} />}
            {first && <>
              <label>{t.language}
                <LanguagePicker variant="field" label={t.language} value={prefs.interface}
                  choose={v => { setLang(v); change(inLanguage(v)); }} />
              </label>
              <button type="button" className={s.options} aria-expanded={custom}
                onClick={() => customize(!custom)}>{t.preferences} {custom ? "−" : "+"}</button>
            </>}
            {custom && <div className="t-panel-slide" data-welcome data-open="true">
            <div className={s.columns}>
              {(["interface", "speech", "captions", "prompt"] as const).map(
                (k) => {
                  if (first && k === "interface") return null;
                  const title = k === "interface" ? t.language : t[k];
                  return (
                    <label key={k}>
                      {title}
                      <LanguagePicker
                        variant="field"
                        label={title}
                        value={prefs[k]}
                        choose={(v) => change({ ...prefs, [k]: v })}
                      />
                    </label>
                  );
                },
              )}
            </div>
            <label className={first ? s.check : d.toggle}>
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => detect(e.target.checked)}
              />
              {t.auto}
            </label>
            <small className={s.help}>{t.explain}</small>
            </div>}
            <div className={first ? d.continue : d.commit}>
              {!first && <Link href="/dashboard">{t.cancel}</Link>}
              <button className={s.primary} disabled={speaking || busy || !name.trim()}>
                {first ? t.continue : t.save}
                {busy ? (
                  <LoaderCircle className={s.spinner} size={19} />
                ) : first ? (
                  <ArrowRight size={19} />
                ) : (
                  <Check size={19} />
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </AccessFrame>
  );
}
export function Settings() {
  return (
    <Guard onboarding>
      <PreferencesForm first={false} />
    </Guard>
  );
}
export function Onboarding() {
  return (
    <Guard onboarding>
      <PreferencesForm first />
    </Guard>
  );
}

function DeletePlace({place,duplicate,done}:{place:RoomSummary;duplicate:boolean;done:()=>void}) {
  const {api,user,lang} = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirming,confirm] = useState(false);
  const [audio,showAudio] = useState(false);
  const [included,include] = useState(false);
  const opened = useRef(place);
  useEffect(()=>{ if(confirming)dialog.current?.showModal(); },[confirming]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const phrase = (en:string,hi:string)=>entryPhrase(lang,en,hi);
  const label = phrase("Delete place","जगह हटाएँ");
  async function remove(){
    if (busy || !user || (audio && !included)) return;
    setBusy(true);
    try {
      const result = await api.deletePlace(opened.current,user.id,audio && included);
      if (result==="audio" && !audio) {
        showAudio(true);
        return;
      }
      if (result==="deleted"){dialog.current?.close(); done();return;}
      setError(result==="audio" ? phrase("Some recordings remain. Close this dialog and retry from My places.","कुछ रिकॉर्डिंग बची हैं। मेरी जगहें से फिर कोशिश करें।") : phrase("This place changed. Close this window and open My places again.","इस जगह में बदलाव हुआ है। मेरी जगहें दोबारा खोलें।"));
    }catch{
      setError(audio ? phrase("Removal stopped. Some recordings may already be gone. Reopen My places and retry.", "कुछ रिकॉर्डिंग हट चुकी होंगी। मेरी जगहें खोलकर फिर कोशिश करें।") : phrase("Couldn’t confirm deletion. Check My places again.","जगह हटने की पुष्टि नहीं हुई। मेरी जगहें फिर देखें।"));
    }finally{setBusy(false)}
  }
  return <>
    <button type="button" aria-describedby={duplicate ? `room-${place.id} suffix-${place.id}` : "room-"+place.id} className={d.delete} aria-haspopup="dialog"
      onClick={()=>{opened.current=place;showAudio(false);include(false);setError("");confirm(true)}}><Trash2 size={17}/>{label}</button>
    {confirming && <dialog onClose={()=>confirm(false)} className={d.confirm} ref={dialog} aria-labelledby={"delete-"+place.id} onCancel={e=>{if(busy)e.preventDefault()}}>
      <h2 id={"delete-"+place.id}>{phrase("Delete this place?","यह जगह हटाएँ?")}</h2>
      <strong><bdi>{place.title}</bdi>{duplicate && <> · <bdi dir="ltr">{place.id.slice(-6)}</bdi></>}</strong>
      <p>{phrase("Everyone will lose access. All rooms, stories and invitations here will be permanently deleted. You can’t undo this.","सभी की पहुँच खत्म हो जाएगी। यहाँ के सभी कमरे, कहानियाँ और निमंत्रण हमेशा के लिए हट जाएँगे। इसे वापस नहीं ला सकते।")}</p>
      {audio && <label className={d.audioConsent}>
        <input type="checkbox" disabled={busy} checked={included} onChange={e=>include(e.target.checked)}/>
        {phrase("Also permanently delete every voice recording here, including recordings from guests.", "मेहमानों की आवाज़ सहित यहाँ की सभी रिकॉर्डिंग हमेशा के लिए हटाएँ।")}
      </label>}
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>{phrase("Keep this place","जगह रहने दें")}</button>
      <button type="button" className={d.erase} disabled={busy || !!error || (audio && !included)} onClick={remove}>{busy ? phrase("Deleting…","हटा रहे हैं…") : audio ? phrase("Delete place and recordings","जगह और रिकॉर्डिंग हटाएँ") : phrase("Delete permanently","हमेशा के लिए हटाएँ")}</button>
    </dialog>}
  </>;
}

function List() {
  const { api, t, live, lang, dir, setLang, user } = useApp();
  const [rooms, set] = useState<RoomSummary[]>(),
    [error, say] = useState(""),
    [n, retry] = useState(0),
    [dialog, open] = useState("");
  useEffect(() => {
    return watchDashboard(
      live,
      () => api.client.getMyRooms(),
      (list) => {
        set(list);
        say("");
        open((id) =>
          list.some((r) => r.id === id && r.role === "host") ? id : "",
        );
      },
      (e) => {
        set(undefined);
        const lost = isKissaError(e, "denied") || isKissaError(e, "unauthenticated");
        if (lost) open("");
        say(lost ? t.denied : t.failed);
      },
    );
  }, [api, live, n, t.denied, t.failed]);
  const overview = useOverview(live && !!rooms?.length, user?.id);
  const host = api.canCreate(user);
  const counts = new Map<string, number>();
  rooms?.forEach((r) => counts.set(r.title, (counts.get(r.title) ?? 0) + 1));
  const invitedRoom = rooms?.find((r) => r.id === dialog && r.role === "host");
  const duplicate = (room: RoomSummary) => (counts.get(room.title) ?? 0) > 1;
  return (
    <main className={`${s.entry} ${d.dashboard}`} lang={lang} dir={dir}>
      <header className={d.header}>
        <Link href="/" className={s.logo} aria-label={t.backHome}>
          <Wordmark />
        </Link>
        <LanguagePicker label={t.language} value={lang} choose={setLang} />
        <Link className={d.settings} href="/settings" aria-label={t.settings}>
          <Gear size={18} />
          <span>{t.settings}</span>
        </Link>
      </header>
      <section className={d.banner} data-returning={!!rooms?.length}>
        <Image
          priority
          unoptimized
          src="/story/summer.webp"
          width={1672}
          height={941}
          alt=""
        />
        <div className={d.summary}>
          {!live && <span className={s.tag}>{t.fixture}</span>}
          <h1>
            {lang === "en" ? (
              <>
                My <em>places</em>
              </>
            ) : (
              t.places
            )}
          </h1>
          {!!rooms?.length && api.choices().displayName && <p className={d.greeting}>
            {entryPhrase(lang, "Welcome", "नमस्ते")}, <bdi>{api.choices().displayName}</bdi>
          </p>}
          <p>{live ? t.privacy : t.sample}</p>
          {host && (
            <Link href="/create" className={s.primary}>
              <Plus size={19} />
              {t.newPlace}
            </Link>
          )}
        </div>
      </section>
      <section className={d.collection} aria-label={t.places}>
        <Feedback error={error} retry={() => retry((i) => i + 1)} />
        {!rooms && !error && <p role="status">{t.loading}</p>}
        {rooms?.length === 0 && (
          <div className={d.empty}>
            <div className={d.print}>
              <Image
                src="/story/courtyard.webp"
                width={1200}
                height={900}
                unoptimized
                alt={t.yardPicture}
              />
            </div>
            <div>
              <h2>{t.empty}</h2>
              {host && <p>{lang==="en"?"Start with a name. Mithu will help you draw the rooms. Then choose an object and tell its story.":lang==="hi"?"घर का नाम दें। मिट्ठू कमरे बनाने में मदद करेगा। फिर कोई चीज़ चुनकर उसकी कहानी सुनाएँ।":t.emptyNote}</p>}
            </div>
          </div>
        )}
        {!!rooms?.length && (
          <ul className={d.shelf}>
            {rooms.map((r) => (
              <li key={r.id} className={d.place}>
                <Link
                  className={d.open}
                  title={r.title}
                  href={"/room/" + encodeURIComponent(r.id)}
                  prefetch={false}
                >
                  <Doorway id={r.id} />
                  <span>
                    <bdi id={"room-" + r.id}>{r.title}</bdi>
                    <small>
                      <strong>{t.open}</strong> · <time dateTime={r.updatedAt}>
                        {new Date(r.updatedAt).toLocaleDateString(lang, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                      {duplicate(r) && (
                        <>
                          {" "}
                          · <bdi id={"suffix-" + r.id} dir="ltr">{r.id.slice(-6)}</bdi>
                        </>
                      )}
                    </small>
                  </span>
                  <ArrowRight size={20} />
                </Link>
                {overview?.[r.id] && <FamilyHighlights id={r.id} home={overview[r.id]} lang={lang} />}
                {r.role === "host" && (
                  <div className={d.actions}>
                  <button
                    className={d.invite}
                    aria-describedby={
                      duplicate(r) ? `room-${r.id} suffix-${r.id}` : "room-" + r.id
                    }
                    aria-haspopup="dialog"
                    onClick={() => open(r.id)}
                  >
                    <UserPlus size={17} />
                    {t.invite}
                  </button>
                  <DeletePlace place={r} duplicate={duplicate(r)} done={()=>{
                    set(list=>list?.filter(item=>item.id!==r.id));
                    retry(i=>i+1);
                  }}/>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {lang !== "en" && <footer>{t.unreviewed}</footer>}
      </section>
      {/* A transient list error must not discard a generated one-use link. */}
      {dialog && (
        <InviteDialog
          key={dialog}
          roomId={dialog}
          roomTitle={invitedRoom?.title}
          showSuffix={invitedRoom && duplicate(invitedRoom)}
          client={api.client}
          onClose={() => open("")}
        />
      )}
    </main>
  );
}
export function Dashboard() {
  return (
    <Guard>
      <List />
    </Guard>
  );
}
function CreateForm() {
  const { api, t, live, lang } = useApp(),
    router = useRouter();
  const [speaking, speak] = useState(false);
  const [spokenLanguage, setSpokenLanguage] = useState<typeof lang>();
  const instruction = lang === "en" ? "Give it a name your family will recognise." : lang==="hi"?"घर को ऐसा नाम दें जिसे परिवार पहचानता हो। फिर मिट्ठू कमरों के बारे में पूछेगा।":t.emptyNote;
  const [title, edit] = useState(""),
    [busy, wait] = useState(false),
    [error, say] = useState("");
  const locked = useRef(false);
  async function submit() {
    if (locked.current || speaking || !title.trim() || title.trim().length > 120) return;
    locked.current = true;
    wait(true);
    say("");
    try {
      const room = await api.client.createRoom(title.trim());
      router.replace("/room/" + encodeURIComponent(room.id));
    } catch {
      say(t.failed);
      wait(false);
      locked.current = false;
    }
  }
  return (
    <AccessFrame
      placeName={title.trim()}
      account={
        <Link className={d.back} href="/dashboard">
          <ArrowLeft size={18} />
          {t.places}
        </Link>
      }
    >
      <div className={s.panel}>
        <div className={s.intro}>
          <h1>
            {lang === "en" ? (
              <>
                Create <em>a place</em>
              </>
            ) : (
              t.newPlace
            )}
          </h1>
          <p>{instruction}</p>
          <FamilyPath stage="name"/>
        </div>
        <form
          aria-busy={busy}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label>
            {t.title}
            <span className={s.inputWrap}>
              <House size={19} />
              <input
                autoFocus
                required
                dir="auto"
                maxLength={120}
                value={title}
                readOnly={busy || speaking}
                onChange={(e) => {
                  const next = e.target.value;
                  setSpokenLanguage(undefined);
                  edit(next);
                }}
                placeholder={t.hint}
              />
            </span>
          </label>
          <SpeakName
            write={(value, language) => { edit(value); setSpokenLanguage(language); }}
            limit={120} active={speaking} onActive={speak} busy={busy}
          />
          <Listen text={instruction} place={{ value: title, language: spokenLanguage }} disabled={speaking || busy} />
          <small className={d.privacy}>
            {live ? <LockKeyhole size={16} /> : <Monitor size={16} />}{" "}
            {live ? t.privacy : t.sample}
          </small>
          <Feedback error={error} />
          <button className={s.primary} disabled={!title.trim() || speaking || busy}>
            {t.newPlace}
            {busy ? (
              <LoaderCircle className={s.spinner} size={19} />
            ) : (
              <ArrowRight size={19} />
            )}
          </button>
        </form>
        <Link href="/dashboard" className={d.cancel}>
          {t.cancel}
        </Link>
      </div>
    </AccessFrame>
  );
}
export function Create() {
  const { api, user } = useApp();
  const router = useRouter();
  const allowed = api.canCreate(user);
  useEffect(() => {
    if (user && !allowed) router.replace("/dashboard");
  }, [user, allowed, router]);
  return (
    <Guard>
      {allowed && <CreateForm />}
    </Guard>
  );
}
export function Join({ token }: { token: string }) {
  const { api, t, live, user, lang } = useApp(),
    router = useRouter();
  const [busy, wait] = useState(false),
    [error, say] = useState("");
  const locked = useRef(false);
  const [emailJoin, setEmailJoin] = useState(false);
  // OTP stays on this page. Never copy the token into storage or a redirect.
  if (live && emailJoin && !user) return <Login invitation />;
  async function submit() {
    if (locked.current || user === undefined) return;
    locked.current = true;
    wait(true);
    say("");
    let release: (() => Promise<void>) | undefined;
    try {
      if (!user) release = await api.guest();
      const room = await api.client.joinRoom(token);
      router.replace("/room/" + encodeURIComponent(room.roomId));
    } catch (e) {
      // A lost response can hide a committed join. Keep the anonymous
      // identity until the server has explicitly rejected the invitation.
      const rejected = (e instanceof Error && "code" in e && e.code === "invite_revoked") ||
        (["invite_expired", "invite_used", "denied", "not_found"] as const)
          .some((code) => isKissaError(e, code));
      if (rejected) await release?.().catch(() => {});
      say(
        e instanceof Error && "code" in e && e.code === "invite_revoked"
          ? t.revoked
          : isKissaError(e, "invite_expired")
            ? t.expired
            : isKissaError(e, "invite_used")
              ? t.used
              : isKissaError(e, "denied")
                ? t.denied
                : isKissaError(e, "not_found")
                  ? t.missing
                  : isKissaError(e, "unavailable")
                    ? t.liveInvite
                    : t.failed,
      );
      wait(false);
      locked.current = false;
    }
  }
  return (
    <Frame onSignIn={live && !busy ? () => { say(""); setEmailJoin(true); } : undefined}>
      <div className={s.panel}>
        <Mail />
        <h1>{t.join}</h1>
        <p>{t.joinInfo}</p>
        <FamilyPath stage="join"/>
        <Listen text={t.joinInfo} />
        {!live && <small>{t.sameBrowser}</small>}
        <Feedback error={error === t.liveInvite && !user ? (entryPhrase(lang, "Use your email to sign in and return to this invitation.", "ईमेल से साइन इन करके इसी निमंत्रण पर लौटें।")) : error} />
        {error && error !== t.liveInvite && <p>{t.ask}</p>}
        {live && !user && (
          <button className={s.primary} disabled={busy || user === undefined}
            onClick={() => { say(""); setEmailJoin(true); }}>
            <Mail size={22} /> {t.login} · {t.email}
          </button>
        )}
        <button
          className={live && !user ? s.options : s.primary}
          disabled={busy || user === undefined}
          onClick={submit}
        >
          {user ? t.join : t.guest}
        </button>
        <Link href="/">{t.backHome}</Link>
      </div>
    </Frame>
  );
}
