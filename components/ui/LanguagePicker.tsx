"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import { languages, names, type Language } from "../../lib/languages";
import { useApp } from "../i18n/AppProviders";
import s from "./languagePicker.module.css";

type Props = {
  value: Language;
  label: string;
  choose: (language: Language) => void;
  variant?: "header" | "caption" | "field";
};

export function LanguagePicker({
  value,
  label,
  choose,
  variant = "header",
}: Props) {
  const { dir, lang } = useApp();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const search = useRef({ term: "", time: 0 });
  const optionId = (code: Language) => id + "-" + code;

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = trigger.current!,
      box = menu.current!;
    function position() {
      const rect = anchor.getBoundingClientRect();
      const margin = 12,
        gap = 8;
      const above = rect.top - margin - gap;
      const below = innerHeight - rect.bottom - margin - gap;
      if (rect.bottom < 0 || rect.top > innerHeight) {
        setOpen(false);
        return;
      }
      const up = below < 340 && above > below;
      const width = box.offsetWidth;
      const left = Math.max(
        margin,
        Math.min(
          innerWidth - width - margin,
          dir === "rtl" ? rect.right - width : rect.left,
        ),
      );
      box.dataset.side = up ? "above" : "below";
      box.style.left = left + "px";
      box.style.maxHeight =
        Math.max(88, Math.min(352, up ? above : below)) + "px";
      box.style.top = up ? "auto" : rect.bottom + gap + "px";
      box.style.bottom = up ? innerHeight - rect.top + gap + "px" : "auto";
      box.style.transformOrigin =
        rect.left + rect.width / 2 - left + "px " + (up ? "bottom" : "top");
    }
    function dismiss(event: Event) {
      if (
        event.target instanceof Node &&
        !anchor.contains(event.target) &&
        !box.contains(event.target)
      )
        setOpen(false);
    }
    function reposition(event: Event) {
      if (event.target !== box) position();
    }
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", reposition, true);
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("focusin", dismiss);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", reposition, true);
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open, dir]);

  useLayoutEffect(() => {
    const box = menu.current,
      item = document.getElementById(optionId(active));
    if (!open || !box || !item) return;
    const top = item.offsetTop - 6;
    const bottom = item.offsetTop + item.offsetHeight + 6;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (bottom > box.scrollTop + box.clientHeight)
      box.scrollTop = bottom - box.clientHeight;
  }, [active, open]);

  function show(code: Language) {
    setActive(code);
    setOpen(true);
  }
  function select(code: Language) {
    choose(code);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function keydown(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key;
    if (key === "Tab") {
      setOpen(false);
      return;
    }
    if (key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (open) select(active);
      else show(value);
      return;
    }
    const pos = languages.indexOf(open ? active : value);
    const moves: Record<string, number> = {
      ArrowDown: pos + 1,
      ArrowUp: pos - 1,
      Home: 0,
      End: languages.length - 1,
      PageDown: pos + 6,
      PageUp: pos - 6,
    };
    if (Object.hasOwn(moves, key)) {
      event.preventDefault();
      show(languages[Math.max(0, Math.min(moves[key], languages.length - 1))]);
    } else if (key.length === 1) {
      event.preventDefault();
      const now = Date.now();
      const term =
        (now - search.current.time < 700 ? search.current.term : "") +
        key.toLocaleLowerCase();
      search.current = { term, time: now };
      const match = languages.find((l) =>
        names[l].some((n) => n.toLowerCase().startsWith(term)),
      );
      if (match) show(match);
    }
  }

  return (
    <>
      <button
        type="button"
        className={s.trigger}
        data-variant={variant}
        ref={trigger}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-haspopup="listbox"
        value={value}
        onClick={() => (open ? setOpen(false) : show(value))}
        onKeyDown={keydown}
      >
        {variant !== "field" && <Globe2 size={17} />}
        <bdi lang={value}>{names[value][1]}</bdi>
        <ChevronDown size={15} />
      </button>
      {open &&
        createPortal(
          <div
            id={id}
            role="listbox"
            aria-label={label}
            ref={menu}
            dir={dir}
            lang={lang}
            className={s.list}
            data-variant={variant}
            onMouseDown={(e) => e.preventDefault()}
          >
            {languages.map((code) => (
              <div
                key={code}
                id={optionId(code)}
                data-lang={code}
                role="option"
                aria-selected={value === code}
                data-active={active === code}
                onClick={() => select(code)}
              >
                <bdi lang={code}>{names[code][1]}</bdi>
                {code !== "en" && (
                  <span lang="en" dir="ltr">
                    {names[code][0]}
                  </span>
                )}
                {code === value && <Check size={17} strokeWidth={2.4} />}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
