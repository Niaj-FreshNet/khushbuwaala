"use client";

// Small parts of the Khushbuwaala AI chat page: the text of an answer, replies to tap, the question box,
// and two helpers that keep the page smooth (text that flows in, a page that fits above the keyboard).
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

/** **bold** and "- " lists in the answers; everything else is plain text (React escapes it). */
export function RichText({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
      ) : (
        <Fragment key={i}>{part.replace(/\*\*/g, "")}</Fragment>
      )
    );
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`l${blocks.length}`} className="list-disc space-y-1 pl-5 marker:text-gray-400">
          {list.map((l, i) => <li key={i}>{bold(l)}</li>)}
        </ul>
      );
    }
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (/^\s*[-•]\s+/.test(line)) list.push(line.replace(/^\s*[-•]\s+/, ""));
    else {
      flush();
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{bold(line)}</p>);
    }
  }
  flush();
  return <div className="space-y-3 break-words text-[15px] leading-relaxed text-gray-900 sm:text-base sm:leading-relaxed">{blocks}</div>;
}

/** Replies the visitor can tap instead of typing. */
export function Asks({ items, onPick }: { items: string[]; onPick: (text: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className="min-h-11 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-left text-sm font-medium text-gray-800 transition-colors hover:border-gray-400 hover:bg-gray-50"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

type AskBoxProps = {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  disabled: boolean;
  waiting: boolean;
  placeholder: string;
  sendLabel: string;
  max: number;
};

/** The question box: grows with the text; Enter sends, Shift + Enter starts a new line. */
export function AskBox({ value, onChange, onSend, disabled, waiting, placeholder, sendLabel, max }: AskBoxProps) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 144)}px`;
  }, [value]);
  // with a mouse the visitor can start typing at once; on a phone this would throw up the keyboard
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) box.current?.focus({ preventScroll: true });
  }, []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!waiting) onSend();
      }}
      className="relative"
    >
      <textarea
        ref={box}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
        onKeyDown={(e) => {
          // while a Bangla keyboard is still putting a word together, Enter belongs to the keyboard
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
          e.preventDefault();
          if (!waiting) onSend();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        disabled={disabled}
        enterKeyHint="send"
        autoComplete="off"
        className="block min-h-13 w-full resize-none rounded-2xl border border-gray-300 bg-white py-3.5 pl-4 pr-14 text-base leading-6 text-gray-900 placeholder:text-gray-500 disabled:bg-gray-100"
      />
      <button
        type="submit"
        disabled={disabled || waiting || !value.trim()}
        aria-label={sendLabel}
        className="absolute bottom-1.5 right-1.5 flex h-10 min-h-0! w-10 items-center justify-center rounded-xl bg-emerald-700 text-white transition-colors hover:bg-emerald-800 disabled:bg-gray-200 disabled:text-gray-500"
      >
        <ArrowUp className="h-5 w-5" />
      </button>
    </form>
  );
}

/**
 * The answer arrives in lumps; this lets it flow in evenly. `text` is what has arrived (null = nothing is
 * being written). `settled` waits until everything that arrived is also on the screen.
 */
export function useFlowingText(text: string | null) {
  const [shown, setShown] = useState(0);
  const at = useRef({ goal: 0, shown: 0 });
  const active = text !== null;
  useEffect(() => {
    at.current.goal = text?.length ?? 0;
  }, [text]);
  useEffect(() => {
    if (!active) return;
    const now = at.current;
    now.shown = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    const step = () => {
      if (now.shown < now.goal) {
        now.shown = still ? now.goal : Math.min(now.goal, now.shown + Math.max(2, Math.ceil((now.goal - now.shown) / 14)));
        setShown(now.shown);
      }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(id);
      setShown(0);
    };
  }, [active]);
  const settled = async () => {
    const until = Date.now() + 800;
    while (at.current.shown < at.current.goal && Date.now() < until) await new Promise((r) => setTimeout(r, 30));
  };
  return { flowing: text === null ? null : text.slice(0, shown), settled };
}

/** Keeps a full-screen element exactly as tall as what is visible, so the phone's keyboard never covers the question box. */
export function useVisibleHeight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = window.visualViewport;
    const el = ref.current;
    if (!view || !el) return;
    const fit = () => {
      if (view.scale > 1.01) return; // zoomed in by the visitor
      el.style.height = `${view.height}px`;
      el.style.transform = view.offsetTop ? `translateY(${view.offsetTop}px)` : "";
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);
  return ref;
}
