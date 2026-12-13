"use client";

// The quick questions of the scent guide: five taps give the picks; six more are there for who wants a
// closer match. The picks come from fixed rules on the backend, no AI.
import { useState } from "react";
import { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { KwConfig } from "@/lib/khushbuwaali";

export type Answers = {
  forWhom: "me" | "gift";
  gender: "MALE" | "FEMALE" | "ANY";
  occasions: string[];
  likes: string[];
  dislikes: string[];
  strength: number | null;
  sweetness: number | null;
  season: string | null;
  budget: number | null;
  level: "new" | "some" | "expert";
  loves: string;
};

const EMPTY: Answers = {
  forWhom: "me",
  gender: "ANY",
  occasions: [],
  likes: [],
  dislikes: [],
  strength: null,
  sweetness: null,
  season: null,
  budget: null,
  level: "some",
  loves: "",
};

/** The questions that matter most; the rest are extras. */
const MAIN = 5;

const FAMILY_ICON: Record<string, string> = {
  fresh: "🍋",
  floral: "🌸",
  fruity: "🍑",
  sweet: "🍯",
  amber: "🕯️",
  woody: "🪵",
  oud: "🌳",
  musk: "☁️",
};

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-12 rounded-xl border px-3.5 py-3 text-left text-[15px] font-medium transition-colors ${
        active ? "border-emerald-700 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-700" : "border-gray-200 bg-white text-gray-800 hover:border-gray-400"
      }`}
    >
      {children}
    </button>
  );
}

type Props = {
  vocab: Extract<KwConfig, { open: true }>["vocab"];
  busy: boolean;
  error: string;
  onLeave: () => void;
  onDone: (a: Answers) => void;
};

export function GuideQuiz({ vocab, busy, error, onLeave, onDone }: Props) {
  const t = useT().kw;
  const locale = useLocale();
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [step, setStep] = useState(0);
  const [more, setMore] = useState(false);

  const label = (w: { en: string; bn: string }) => (locale === "bn" ? w.bn : w.en);
  const toggle = (k: "occasions" | "likes" | "dislikes", key: string, max: number) =>
    setAnswers((a) => {
      const list = a[k];
      if (list.includes(key)) return { ...a, [k]: list.filter((x) => x !== key) };
      if (list.length >= max) return a;
      // a liked family cannot also be disliked
      const other = k === "likes" ? { dislikes: a.dislikes.filter((x) => x !== key) } : k === "dislikes" ? { likes: a.likes.filter((x) => x !== key) } : {};
      return { ...a, ...other, [k]: [...list, key] };
    });

  const seasonWords: Record<string, string> = { summer: t.seasonSummer, monsoon: t.seasonMonsoon, winter: t.seasonWinter, all: t.seasonAll };

  /** A question with one answer: a tap on it moves on by itself (except on the last one). */
  function one<K extends keyof Answers>(k: K, cols: string, choices: readonly (readonly [Answers[K], React.ReactNode])[]) {
    return (
      <div className={`grid gap-2 ${cols}`}>
        {choices.map(([val, word]) => (
          <Choice
            key={String(val)}
            active={touched.has(k) && answers[k] === val}
            onClick={() => {
              setAnswers((a) => ({ ...a, [k]: val }));
              setTouched((s) => new Set(s).add(k));
              const at = step;
              if (at + 1 !== MAIN && at + 1 < total) setTimeout(() => setStep((s) => (s === at ? s + 1 : s)), 140);
            }}
          >
            {word}
          </Choice>
        ))}
      </div>
    );
  }
  const families = (k: "likes" | "dislikes", max: number) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {vocab.families
        .filter((f) => k === "likes" || !answers.likes.includes(f.key))
        .map((f) => (
          <Choice key={f.key} active={answers[k].includes(f.key)} onClick={() => toggle(k, f.key, max)}>
            <span aria-hidden className="mr-1">{FAMILY_ICON[f.key] ?? "•"}</span> {label(f)}
          </Choice>
        ))}
    </div>
  );

  type Step = { title: string; hint?: string; body: () => React.ReactNode };
  const steps: Step[] = [
    { title: t.qForWhom, body: () => one("forWhom", "grid-cols-2", [["me", t.forMe], ["gift", t.forGift]]) },
    { title: t.qGender, body: () => one("gender", "sm:grid-cols-3", [["MALE", t.genderMale], ["FEMALE", t.genderFemale], ["ANY", t.genderAny]]) },
    { title: t.qLikes, hint: fill(t.upTo, { n: 3 }), body: () => families("likes", 3) },
    {
      title: t.qOccasions,
      hint: fill(t.upTo, { n: 4 }),
      body: () => (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {vocab.occasions.map((o) => (
            <Choice key={o.key} active={answers.occasions.includes(o.key)} onClick={() => toggle("occasions", o.key, 4)}>{label(o)}</Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qBudget,
      body: () => one("budget", "grid-cols-2", [...[200, 300, 500, 1000].map((n) => [n, fill(t.budgetUpTo, { n })] as const), [null, t.budgetAny] as const]),
    },
    { title: t.qDislikes, hint: t.optional, body: () => families("dislikes", 4) },
    { title: t.qStrength, body: () => one("strength", "sm:grid-cols-2", [[2, t.strengthLight], [3, t.strengthMedium], [5, t.strengthStrong], [null, t.noPreference]]) },
    { title: t.qSweet, body: () => one("sweetness", "sm:grid-cols-2", [[1, t.sweetLow], [3, t.sweetMid], [5, t.sweetHigh], [null, t.noPreference]]) },
    { title: t.qSeason, body: () => one("season", "grid-cols-2", vocab.seasons.map((s) => [s.key, seasonWords[s.key] ?? s.key] as const)) },
    { title: t.qLevel, body: () => one("level", "sm:grid-cols-3", [["new", t.levelNew], ["some", t.levelSome], ["expert", t.levelExpert]]) },
    {
      title: t.qLoves,
      hint: t.optional,
      body: () => (
        <input
          value={answers.loves}
          onChange={(e) => setAnswers((a) => ({ ...a, loves: e.target.value.slice(0, 80) }))}
          onKeyDown={(e) => e.key === "Enter" && !busy && onDone(answers)}
          placeholder={t.lovesPlaceholder}
          aria-label={t.qLoves}
          className="h-12 w-full rounded-xl border border-gray-300 px-4 text-base outline-none focus:border-emerald-700"
        />
      ),
    },
  ];
  const total = more ? steps.length : MAIN;
  const last = step >= total - 1;
  const current = steps[Math.min(step, steps.length - 1)];

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex items-center justify-between text-[13px] text-gray-500">
        <button
          type="button"
          onClick={() => (step === 0 ? onLeave() : setStep((s) => s - 1))}
          className="-ml-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 font-medium text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" /> {t.back}
        </button>
        <span>{fill(t.step, { n: step + 1, total })}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-emerald-700 transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <h2 className="mt-5 text-lg font-bold text-gray-900 sm:text-xl">{current.title}</h2>
      {current.hint && <p className="mt-0.5 text-sm text-gray-500">{current.hint}</p>}
      <div className="mt-4">{current.body()}</div>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
        {step === MAIN - 1 && !more && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setMore(true);
              setStep(MAIN);
            }}
            className="mr-auto h-11 text-emerald-800"
          >
            {t.quizMore}
          </Button>
        )}
        {step >= MAIN && !last && (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => onDone(answers)} className="mr-auto h-11 text-emerald-800">
            {t.quizNow}
          </Button>
        )}
        {last ? (
          <Button type="button" disabled={busy} onClick={() => onDone(answers)} className="h-12 px-6 text-base font-bold">
            {busy && <Loader2 className="animate-spin" />} {t.seeResults}
          </Button>
        ) : (
          <Button type="button" onClick={() => setStep((s) => s + 1)} className="h-11 px-6">
            {t.next}
          </Button>
        )}
      </div>
    </section>
  );
}
