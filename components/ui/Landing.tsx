"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  ChevronRight,
  Menu,
  X,
  Pause,
  Play,
  Plus,
  Volume2,
  KeyRound,
  Mic,
  Users,
  BookOpen,
  Phone,
} from "lucide-react";
import { LanguagePicker } from "./LanguagePicker";
import type { Language } from "../../lib/languages";
import { demoVoices } from "../../lib/voices";
import en from "../../messages/shell/en.json";
import translations from "../../messages/shell/candidates.json";
import { useApp } from "../i18n/AppProviders";
import { Wordmark } from "./Wordmark";
import s from "./landing.module.css";

const pictures = ["neem", "charpai", "radio", "courtyard"] as const;

function Masthead() {
  const { t, lang, setLang, user } = useApp();
  const [open, toggle] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  return (
    <header
      className={s.header}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          toggle(false);
          menu.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <a className={s.logo} href="#start" aria-label="Kissa">
        <Wordmark />
      </a>
      <div className={s.account}>
        <LanguagePicker label={t.language} value={lang} choose={setLang} />
        <Link
          className={s.sign}
          prefetch={user ? null : true}
          href={user ? "/dashboard" : "/login"}
        >
          {user ? t.places : t.login}
        </Link>
        <button
          className={s.menu}
          ref={menu}
          aria-label={t.menu}
          aria-expanded={open}
          aria-controls="chapters"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <nav
        id="chapters"
        className={open ? s.open : ""}
        onClick={() => toggle(false)}
      >
        <a href="#build">{t.how}</a>
        <a href="#listen">{t.memories}</a>
        <a href="#languages">{t.tongues}</a>
        <a href="#questions">{t.faq}</a>
      </nav>
    </header>
  );
}

function Hero() {
  const { t, user } = useApp();
  return (
    <section className={s.cover} id="start">
      <div className={s.land}>
        <Image
          src="/story/summer.webp"
          alt={t.homeAlt}
          width={1672}
          height={941}
          priority
          sizes="100vw"
          unoptimized
        />
      </div>
      <Masthead />
      <div className={s.title}>
        <h1>
          <span>{t.headline}</span> <em>{t.accent}</em>
        </h1>
        <p>{t.intro}</p>
        <div className={s.actions}>
          <Link className={s.primary} href="/demo">
            <Play size={16} fill="currentColor" />
            {t.tryDemo}
          </Link>
          <Link
            className={s.secondary}
            prefetch={user ? null : true}
            href={user ? "/dashboard" : "/login"}
          >
            {user ? t.places : t.start}
            <ArrowRight size={19} />
          </Link>
        </div>
      </div>
      <a className={s.scroll} href="#build" aria-label={t.scroll}>
        <ArrowDown size={21} />
      </a>
    </section>
  );
}

function Tour() {
  const { t } = useApp();
  const [index, set] = useState(0);
  const slides = [
    ["exterior", t.house],
    ["gallery", t.plan],
    ["room", t.bed],
  ];
  return (
    <section id="build" data-chapter="" className={s.spread}>
      <div className={s.copy}>
        <p className={s.kicker}>{t.how}</p>
        <h2>{t.buildTitle}</h2>
        <p>{t.buildCopy}</p>
        <Link href="/demo" className={s.more}>
          {t.walk}
          <ArrowRight size={18} />
        </Link>
      </div>
      <div className={s.art}>
        <div className={s.photos}>
          {slides.map(([image, label], i) => (
            <Image
              key={image}
              unoptimized
              src={"/story/" + image + ".jpg"}
              alt={label}
              aria-hidden={index !== i}
              data-selected={i === index}
              width={1280}
              height={720}
            />
          ))}
        </div>
        <div className={s.options}>
          {slides.map(([key, label], i) => (
            <button key={key} aria-pressed={index === i} onClick={() => set(i)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

const STORY_INTERVAL_MS = 5_000;

function Stories() {
  const { t, lang } = useApp();
  const [caption, setCaption] = useState<Language>();
  const target = caption ?? lang;
  const text = target === "en" ? en : translations[target];
  const [index, set] = useState(0),
    [playing, play] = useState(false),
    [error, warn] = useState(false);
  const titles = [t.neemPicture, t.bedPicture, t.radioPicture, t.yardPicture];
  const audio = useRef<HTMLAudioElement>(null);
  const progress = useRef<SVGCircleElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const rotating = visible && automatic && !playing;
  const voice = demoVoices[index];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setAutomatic(!motion.matches);
    syncMotion();
    motion.addEventListener("change", syncMotion);
    let inView = false;
    const syncVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.5;
        syncVisibility();
      },
      { threshold: 0.5 },
    );
    observer.observe(gallery.current!);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
      motion.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => {
      const sound = audio.current;
      if (!sound?.paused || document.hidden) return;
      // Advancing a picture never starts a voice or leaves the old clip selected.
      if (sound.hasAttribute("src")) {
        sound.removeAttribute("src");
        sound.load();
      }
      progress.current?.setAttribute("stroke-dashoffset", "1");
      warn(false);
      set((current) => (current + 1) % pictures.length);
    }, STORY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [rotating, index]);

  const quote =
    target === "hi"
      ? voice.original
      : [text.demoQuote, text.bedQuote, text.radioQuote, text.floorQuote][
          index
        ];
  function toggle(i: number) {
    const sound = audio.current!;
    warn(false);
    if (i === index && !sound.paused) {
      sound.pause();
      return;
    }
    if (i !== index || !sound.getAttribute("src") || sound.error) {
      sound.src = demoVoices[i].audio!;
      set(i);
    }
    void sound.play().catch((err) => {
      if (err.name !== "AbortError") {
        warn(true);
        play(false);
      }
    });
  }
  return (
    <>
      <section data-chapter="" id="listen" className={s.spread}>
        <div className={s.copy}>
          <p className={s.kicker}>{t.memories}</p>
          <h2>{t.listenTitle}</h2>
          <p>{t.listenCopy}</p>
          <p>{t.record}</p>
        </div>
        <div className={s.art} dir="ltr" ref={gallery}>
          <div className={s.postcard}>
            <div className={s.storyImage}>
              <button
                className={s.scene}
                onClick={() => toggle(index)}
                aria-label={
                  (playing ? t.pause : t.listen) + " · " + titles[index]
                }
              >
                {pictures.map((pic, i) => (
                  <Image
                    key={pic}
                    src={"/story/" + pic + ".webp"}
                    width={1200}
                    height={800}
                    alt={titles[i]}
                    aria-hidden={index !== i}
                    data-selected={index === i}
                    unoptimized
                  />
                ))}
              </button>
              <button
                type="button"
                className={s.rotation}
                aria-label={
                  lang === "en"
                    ? "Auto-advance memories"
                    : t.memories + " · 5 s"
                }
                title={
                  lang === "en"
                    ? automatic
                      ? "Pause slideshow"
                      : "Start slideshow"
                    : t.memories + " · 5 s"
                }
                aria-pressed={automatic}
                onClick={() => setAutomatic((on) => !on)}
              >
                {automatic ? (
                  <Pause size={15} fill="currentColor" />
                ) : (
                  <Play size={15} fill="currentColor" />
                )}
              </button>
            </div>
            <div className={s.player}>
              <button
                className={s.play}
                aria-label={playing ? t.pause : t.listen}
                onClick={() => toggle(index)}
              >
                <svg
                  className={s.progress}
                  viewBox="0 0 50 50"
                  aria-hidden="true"
                >
                  <circle
                    ref={progress}
                    cx="25"
                    cy="25"
                    r="23"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="1"
                  />
                </svg>
                {playing ? <Pause /> : <Play fill="currentColor" />}
              </button>
              <div aria-live={rotating ? "off" : "polite"} aria-atomic="true">
                <small>
                  {voice.speaker} · {t.demoVoice}
                </small>
                <p key={index + "-" + target} dir="auto" lang={target}>
                  {error ? t.problem : quote}
                </p>
              </div>
              <button
                aria-label={t.nextStory}
                onClick={() => toggle((index + 1) % demoVoices.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className={s.reel} role="group" aria-label={t.memories}>
            {pictures.map((pic, i) => (
              <button
                key={pic}
                aria-pressed={index === i}
                aria-label={titles[i]}
                onClick={() => toggle(i)}
              >
                <Image
                  src={"/story/" + pic + ".webp"}
                  width={92}
                  height={60}
                  alt=""
                  unoptimized
                />
              </button>
            ))}
          </div>
        </div>
      </section>
      <section id="languages" className={s.language}>
        <div data-chapter="" className={s.spread}>
          <div className={s.copy}>
            <p className={s.kicker}>{t.tongues}</p>
            <h2>{t.languageTitle}</h2>
            <p>{t.languageCopy}</p>
          </div>
          <div className={s.art}>
            <div className={s.caption}>
              <button className={s.read} onClick={() => toggle(index)}>
                {playing ? <Pause size={17} /> : <Volume2 size={20} />}
                {playing ? t.pause : t.listenHindi}
              </button>
              <p lang="hi" dir="ltr">
                {voice.original}
              </p>
              <div className={s.reading}>
                {t.read}
                <LanguagePicker
                  variant="caption"
                  label={t.captions}
                  value={target}
                  choose={setCaption}
                />
              </div>
              <blockquote
                key={target + index}
                dir="auto"
                lang={target}
                aria-live={rotating ? "off" : "polite"}
              >
                {quote}
              </blockquote>
              {target !== "en" && target !== "hi" && (
                <small>{t.unreviewed}</small>
              )}
            </div>
          </div>
        </div>
      </section>
      <audio
        ref={audio}
        onTimeUpdate={({ currentTarget: a }) => {
          const fraction =
            a.duration && !a.ended ? a.currentTime / a.duration : 0;
          progress.current?.setAttribute(
            "stroke-dashoffset",
            String(1 - fraction),
          );
        }}
        onPlay={() => play(true)}
        onPause={() => play(false)}
        onEnded={() => play(false)}
      />
    </>
  );
}

function Family() {
  const { user, t, live } = useApp();
  return (
    <section className={s.spread} data-chapter="">
      <div className={s.copy}>
        <p className={s.kicker}>{t.together}</p>
        <h2>{t.familyTitle}</h2>
        <p>{t.familyCopy}</p>
        <Link
          className={s.primary}
          prefetch={user ? null : true}
          href={user ? "/dashboard" : "/login"}
        >
          {user ? t.places : t.start}
          <ArrowRight size={18} />
        </Link>
        {!live && <small>{t.sameBrowser}</small>}
      </div>
      <div className={s.art}>
        <figure className={s.album}>
          <Image
            src="/story/family.webp"
            alt={t.yardPicture}
            width={1200}
            height={800}
            unoptimized
          />
          <figcaption>{t.yardPicture}</figcaption>
        </figure>
      </div>
    </section>
  );
}

function Questions() {
  const { t } = useApp();
  return (
    <section className={s.questions} data-chapter="" id="questions">
      <div className={s.copy}>
        <p className={s.kicker}>{t.faq}</p>
        <h2>{t.answers}</h2>
      </div>
      <div className={s.art}>
        {(
          [
            [KeyRound, t.tryQ, t.tryA],
            [Mic, t.voiceQ, t.voiceA],
            [Users, t.inviteQ, t.inviteA],
            [BookOpen, t.saveQ, t.saveA],
            [Phone, t.callQ, t.callA],
          ] as const
        ).map(([Icon, q, a]) => (
          <details key={q}>
            <summary>
              <Icon className={s.topic} size={22} strokeWidth={1.65} />
              <span>{q}</span>
              <span className={s.expand}>
                <Plus size={18} />
              </span>
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Closing() {
  const { t, lang, user } = useApp();
  const [city, setCity] = useState(false);
  return (
    <footer data-chapter="">
      <div className={s.sunset}>
        <div className={s.copy}>
          <h2>{t.ending}</h2>
          <p>{t.endingNote}</p>
          <div className={s.actions}>
            <Link
              prefetch={user ? null : true}
              href={user ? "/dashboard" : "/login"}
              className={s.primary}
            >
              {user ? t.places : t.start}
              <ArrowRight size={18} />
            </Link>
            <Link href="/demo" className={s.secondary}>
              {t.walk}
            </Link>
          </div>
        </div>
        <div className={s.art}>
          <div className={s.window}>
            <Image
              src="/story/street.webp"
              alt={t.placeVillage}
              aria-hidden={city}
              data-selected={!city}
              width={1760}
              height={720}
              unoptimized
            />
            <Image
              src="/story/city.webp"
              alt={t.placeCity}
              aria-hidden={!city}
              data-selected={city}
              width={1760}
              height={720}
              unoptimized
            />
          </div>
          <div className={s.views}>
            <button aria-pressed={!city} onClick={() => setCity(false)}>
              {t.placeVillage}
            </button>
            <button aria-pressed={city} onClick={() => setCity(true)}>
              {t.placeCity}
            </button>
          </div>
        </div>
      </div>
      <div className={s.end}>
        <a href="#start" className={s.logo} aria-label="Kissa">
          <Wordmark />
        </a>
        <nav aria-label="Kissa">
          <a href="#build">{t.how}</a>
          <a href="#listen">{t.memories}</a>
          <a href="#languages">{t.tongues}</a>
          <a href="#questions">{t.faq}</a>
        </nav>
        <a href="#start" className={s.back}>
          {t.top}
          <ArrowUp size={17} />
        </a>
        {lang !== "en" && <small>{t.unreviewed}</small>}
      </div>
    </footer>
  );
}

export default function Landing() {
  const { lang, dir } = useApp();
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (items) =>
        items.forEach((item) => {
          if (item.isIntersecting) {
            item.target.removeAttribute("data-waiting");
            observer.unobserve(item.target);
          }
        }),
      { rootMargin: "0px 0px -5% 0px" },
    );
    const groups = root.current!.querySelectorAll("[data-chapter]");
    groups.forEach((el) => {
      if (el.getBoundingClientRect().top >= innerHeight) {
        el.setAttribute("data-waiting", "");
        observer.observe(el);
      }
    });
    return () => observer.disconnect();
  }, []);
  return (
    <main ref={root} className={s.page} dir={dir} lang={lang}>
      <Hero />
      <Tour />
      <Stories />
      <Family />
      <Questions />
      <Closing />
    </main>
  );
}
