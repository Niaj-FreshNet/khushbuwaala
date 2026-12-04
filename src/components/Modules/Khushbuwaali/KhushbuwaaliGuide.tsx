"use client";

// The Khushbuwaala scent guide: a one-minute tap quiz picks from the shop's shelf by fixed rules, then the
// visitor can ask the AI anything. Guests are welcome; after a few answers they are invited once to sign
// in, and at the daily guest limit they must. Products are bought on their own pages (no cart here).
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link, { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { ArrowLeft, Loader2, RotateCcw, SendHorizonal, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { kwApi, KwApiError, visitorId, type ChatMessage, type KwConfig, type PickCard, localName } from "@/lib/khushbuwaali";
import { PickCardView, HomeVisitCta } from "./PickCardView";
import { siteConfig } from "@/config/site";

type Answers = {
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

const PICKS_KEY = "kwLastPicks";

/** **bold** and "- " lists in the guide's answers; everything else is plain text (React escapes it). */
function RichText({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>
    );
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={`l${blocks.length}`} className="my-1 list-disc space-y-1 pl-5">{list.map((l, i) => <li key={i}>{bold(l)}</li>)}</ul>);
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (/^\s*[-•*]\s+/.test(line)) list.push(line.replace(/^\s*[-•*]\s+/, ""));
    else {
      flush();
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{bold(line)}</p>);
    }
  }
  flush();
  return <div className="space-y-2">{blocks}</div>;
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-12 rounded-2xl border px-4 py-3 text-left text-[15px] font-medium transition ${
        active ? "border-emerald-700 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-700" : "border-stone-200 bg-white text-stone-800 hover:border-stone-400"
      }`}
    >
      {children}
    </button>
  );
}

export default function KhushbuwaaliGuide() {
  const t = useT().kw;
  const locale = useLocale();
  const [config, setConfig] = useState<KwConfig | null | "failed">(null);
  const [stage, setStage] = useState<"intro" | "quiz" | "chat">("intro");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [picks, setPicks] = useState<PickCard[] | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [nudge, setNudge] = useState(false);
  const [blocked, setBlocked] = useState<"signin" | "limit" | null>(null);
  const [rated, setRated] = useState<Record<string, number>>({});
  const endRef = useRef<HTMLDivElement>(null);

  const name = config && config !== "failed" ? localName(config, locale) : locale === "bn" ? "খুশবুওয়ালা" : "Khushbuwaala";

  // config first, then the visitor's last chat (to continue where they left off)
  useEffect(() => {
    let stop = false;
    kwApi<KwConfig>("/consultant/config")
      .then(async (c) => {
        if (stop) return;
        setConfig(c);
        if (!c.open) return;
        try {
          const saved = sessionStorage.getItem(PICKS_KEY);
          if (saved) setPicks(JSON.parse(saved) as PickCard[]);
        } catch {
          /* nothing saved */
        }
        const mine = await kwApi<{ chat: { id: string } | null; messages?: ChatMessage[] }>(`/consultant/mine?visitorId=${visitorId()}`).catch(() => null);
        if (stop || !mine?.chat) return;
        setChatId(mine.chat.id);
        if (mine.messages?.length) {
          setMessages(mine.messages);
          setStage("chat");
        }
      })
      .catch(() => !stop && setConfig("failed"));
    return () => {
      stop = true;
    };
  }, []);

  useEffect(() => {
    if (messages.length) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  const errorText = (e: unknown) => (e instanceof KwApiError && e.status === 0 ? t.errorNetwork : e instanceof KwApiError && e.status !== 500 ? e.message : t.errorGeneric);

  const runQuiz = async (a: Answers) => {
    setBusy(true);
    setError("");
    try {
      const r = await kwApi<{ chatId: string | null; picks: PickCard[] }>("/consultant/quiz", {
        method: "POST",
        body: { visitorId: visitorId(), answers: a, lang: locale, page: "scent-guide" },
      });
      setPicks(r.picks);
      try {
        sessionStorage.setItem(PICKS_KEY, JSON.stringify(r.picks));
      } catch {
        /* not kept */
      }
      if (r.chatId) setChatId(r.chatId);
      setMessages([]);
      setStage("chat");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const send = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy || blocked) return;
      setBusy(true);
      setError("");
      setText("");
      setStage("chat");
      const temp: ChatMessage = { id: `tmp-${Date.now()}`, role: "USER", text: q };
      setMessages((m) => [...m, temp]);
      try {
        const r = await kwApi<{ chatId: string | null; nudgeSignIn?: boolean; mustSignIn?: boolean; limitReached?: boolean; messages: ChatMessage[] }>("/consultant/chat", {
          method: "POST",
          body: { visitorId: visitorId(), chatId: chatId ?? undefined, text: q, lang: locale, page: "scent-guide" },
        });
        if (r.chatId) setChatId(r.chatId);
        if (r.mustSignIn || r.limitReached) {
          setMessages((m) => m.filter((x) => x.id !== temp.id));
          setText(q);
          setBlocked(r.mustSignIn ? "signin" : "limit");
          return;
        }
        setMessages((m) => [...m.filter((x) => x.id !== temp.id), ...r.messages]);
        if (r.nudgeSignIn) setNudge(true);
      } catch (e) {
        setMessages((m) => m.filter((x) => x.id !== temp.id));
        setText(q);
        setError(errorText(e));
      } finally {
        setBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busy, blocked, chatId, locale]
  );

  const rate = (id: string, rating: 1 | -1) => {
    setRated((r) => ({ ...r, [id]: rating }));
    kwApi(`/consultant/messages/${id}/feedback`, { method: "POST", body: { visitorId: visitorId(), rating } }).catch(() => undefined);
  };

  // ---------------------------------------------------------------- not open / loading
  if (config === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
      </div>
    );
  }
  if (config === "failed" || !config.open) {
    return (
      <div className="container mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center">
        <Sparkles className="mx-auto h-10 w-10 text-amber-500" strokeWidth={1.5} />
        <h1 className="mt-3 text-2xl font-bold text-stone-900">{t.closedTitle}</h1>
        <p className="mt-2 text-stone-600">{t.closedText}</p>
        <a
          href={`https://wa.me/${siteConfig.contact.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex h-11 items-center rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white"
        >
          {t.whatsapp}
        </a>
      </div>
    );
  }

  const v = config.vocab;
  const label = (w: { en: string; bn: string }) => (locale === "bn" ? w.bn : w.en);
  const set = <K extends keyof Answers>(k: K, val: Answers[K]) => setAnswers((a) => ({ ...a, [k]: val }));
  const toggle = (k: "occasions" | "likes" | "dislikes", key: string, max: number) =>
    setAnswers((a) => {
      const list = a[k];
      if (list.includes(key)) return { ...a, [k]: list.filter((x) => x !== key) };
      if (list.length >= max) return a;
      // a liked family cannot also be disliked
      const other = k === "likes" ? { dislikes: a.dislikes.filter((x) => x !== key) } : k === "dislikes" ? { likes: a.likes.filter((x) => x !== key) } : {};
      return { ...a, ...other, [k]: [...list, key] };
    });

  type Step = { title: string; hint?: string; body: React.ReactNode; single?: boolean };
  const pickOne = <K extends keyof Answers>(k: K, val: Answers[K]) => {
    set(k, val);
    // a single choice moves on by itself
    setTimeout(() => setStep((s) => s + 1), 120);
  };
  const seasonWords: Record<string, string> = { summer: t.seasonSummer, monsoon: t.seasonMonsoon, winter: t.seasonWinter, all: t.seasonAll };
  const steps: Step[] = [
    {
      title: t.qForWhom,
      single: true,
      body: (
        <div className="grid grid-cols-2 gap-2">
          <Choice active={answers.forWhom === "me"} onClick={() => pickOne("forWhom", "me")}>🙋 {t.forMe}</Choice>
          <Choice active={answers.forWhom === "gift"} onClick={() => pickOne("forWhom", "gift")}>🎁 {t.forGift}</Choice>
        </div>
      ),
    },
    {
      title: t.qGender,
      single: true,
      body: (
        <div className="grid gap-2 sm:grid-cols-3">
          <Choice active={answers.gender === "MALE"} onClick={() => pickOne("gender", "MALE")}>{t.genderMale}</Choice>
          <Choice active={answers.gender === "FEMALE"} onClick={() => pickOne("gender", "FEMALE")}>{t.genderFemale}</Choice>
          <Choice active={answers.gender === "ANY"} onClick={() => pickOne("gender", "ANY")}>{t.genderAny}</Choice>
        </div>
      ),
    },
    {
      title: t.qOccasions,
      hint: fill(t.upTo, { n: 4 }),
      body: (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {v.occasions.map((o) => (
            <Choice key={o.key} active={answers.occasions.includes(o.key)} onClick={() => toggle("occasions", o.key, 4)}>{label(o)}</Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qLikes,
      hint: fill(t.upTo, { n: 3 }),
      body: (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {v.families.map((f) => (
            <Choice key={f.key} active={answers.likes.includes(f.key)} onClick={() => toggle("likes", f.key, 3)}>
              <span className="mr-1">{FAMILY_ICON[f.key] ?? "•"}</span> {label(f)}
            </Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qDislikes,
      hint: t.optional,
      body: (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {v.families.filter((f) => !answers.likes.includes(f.key)).map((f) => (
            <Choice key={f.key} active={answers.dislikes.includes(f.key)} onClick={() => toggle("dislikes", f.key, 4)}>
              <span className="mr-1">{FAMILY_ICON[f.key] ?? "•"}</span> {label(f)}
            </Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qStrength,
      single: true,
      body: (
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            [2, t.strengthLight],
            [3, t.strengthMedium],
            [5, t.strengthStrong],
            [null, t.noPreference],
          ] as const).map(([val, word]) => (
            <Choice key={String(val)} active={answers.strength === val} onClick={() => pickOne("strength", val)}>{word}</Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qSweet,
      single: true,
      body: (
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            [1, t.sweetLow],
            [3, t.sweetMid],
            [5, t.sweetHigh],
            [null, t.noPreference],
          ] as const).map(([val, word]) => (
            <Choice key={String(val)} active={answers.sweetness === val} onClick={() => pickOne("sweetness", val)}>{word}</Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qSeason,
      single: true,
      body: (
        <div className="grid grid-cols-2 gap-2">
          {v.seasons.map((s) => (
            <Choice key={s.key} active={answers.season === s.key} onClick={() => pickOne("season", s.key)}>{seasonWords[s.key] ?? s.key}</Choice>
          ))}
        </div>
      ),
    },
    {
      title: t.qBudget,
      single: true,
      body: (
        <div className="grid grid-cols-2 gap-2">
          {[200, 300, 500, 1000].map((n) => (
            <Choice key={n} active={answers.budget === n} onClick={() => pickOne("budget", n)}>{fill(t.budgetUpTo, { n })}</Choice>
          ))}
          <Choice active={answers.budget === null} onClick={() => pickOne("budget", null)}>{t.budgetAny}</Choice>
        </div>
      ),
    },
    {
      title: t.qLevel,
      single: true,
      body: (
        <div className="grid gap-2 sm:grid-cols-3">
          <Choice active={answers.level === "new"} onClick={() => pickOne("level", "new")}>{t.levelNew}</Choice>
          <Choice active={answers.level === "some"} onClick={() => pickOne("level", "some")}>{t.levelSome}</Choice>
          <Choice active={answers.level === "expert"} onClick={() => pickOne("level", "expert")}>{t.levelExpert}</Choice>
        </div>
      ),
    },
    {
      title: t.qLoves,
      hint: t.optional,
      body: (
        <input
          value={answers.loves}
          onChange={(e) => set("loves", e.target.value.slice(0, 80))}
          onKeyDown={(e) => e.key === "Enter" && runQuiz(answers)}
          placeholder={t.lovesPlaceholder}
          className="h-12 w-full rounded-2xl border border-stone-300 px-4 text-base outline-none focus:border-emerald-700"
        />
      ),
    },
  ];
  const last = step >= steps.length - 1;
  const current = steps[Math.min(step, steps.length - 1)];

  const suggestions = t.suggestions.split("|");

  return (
    <div className="container mx-auto min-h-[70vh] max-w-3xl px-3 pb-28 pt-4 sm:px-4 sm:pt-6">
      {config.preview && !config.live && (
        <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          <strong>{t.previewBadge}</strong> {config.verifiedProducts < config.products && t.previewResearch}
        </div>
      )}

      {/* ------------------------------------------------ intro */}
      {stage === "intro" && (
        <section className="rounded-3xl bg-gradient-to-br from-emerald-900 to-emerald-700 px-5 py-8 text-white sm:px-8 sm:py-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-2xl">✨</div>
          <h1 className="mt-4 text-2xl font-bold sm:text-3xl">{fill(t.heroTitle, { name })}</h1>
          <p className="mt-2 max-w-xl text-[15px] text-emerald-50">{t.heroText}</p>
          <button
            type="button"
            onClick={() => {
              setStage("quiz");
              setStep(0);
            }}
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-emerald-900 shadow"
          >
            <Sparkles className="h-4 w-4" /> {t.startQuiz}
          </button>
          <p className="mt-6 text-sm font-medium text-emerald-100">{t.orAsk}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
            className="mt-2 flex gap-2"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 800))}
              placeholder={t.askPlaceholder}
              className="h-12 min-w-0 flex-1 rounded-full border-0 bg-white px-4 text-base text-stone-900 outline-none"
            />
            <button type="submit" aria-label={t.send} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-400 text-emerald-950">
              <SendHorizonal className="h-5 w-5" />
            </button>
          </form>
        </section>
      )}

      {/* ------------------------------------------------ quiz */}
      {stage === "quiz" && (
        <section className="rounded-3xl border border-stone-200 bg-white p-4 sm:p-6">
          <div className="flex items-center justify-between text-[13px] text-stone-500">
            <button
              type="button"
              onClick={() => (step === 0 ? setStage("intro") : setStep((s) => s - 1))}
              className="min-h-0! inline-flex items-center gap-1 font-medium text-stone-600"
            >
              <ArrowLeft className="h-4 w-4" /> {t.back}
            </button>
            <span>{fill(t.step, { n: step + 1, total: steps.length })}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>
          <h2 className="mt-5 text-xl font-bold text-stone-900">{current.title}</h2>
          {current.hint && <p className="mt-0.5 text-sm text-stone-500">{current.hint}</p>}
          <div className="mt-4">{current.body}</div>
          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
            {/* after the main questions the rest are extras: the visitor can see picks straight away */}
            {!last && step >= 4 && (
              <button type="button" disabled={busy} onClick={() => runQuiz(answers)} className="mr-auto h-11 text-sm font-semibold text-emerald-800 underline-offset-2 hover:underline disabled:opacity-60">
                {t.quizNow}
              </button>
            )}
            {!last && !current.single && (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="h-11 rounded-full px-4 text-sm font-semibold text-stone-600">
                {t.skip}
              </button>
            )}
            {last ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => runQuiz(answers)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {t.seeResults}
              </button>
            ) : (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="h-11 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white">
                {t.next}
              </button>
            )}
          </div>
        </section>
      )}

      {/* ------------------------------------------------ picks + chat */}
      {stage === "chat" && (
        <>
          {picks && (
            <section>
              <div className="flex items-center justify-between gap-2">
                <h1 className="text-xl font-bold text-stone-900 sm:text-2xl">{t.resultsTitle}</h1>
                <button
                  type="button"
                  onClick={() => {
                    setAnswers(EMPTY);
                    setStep(0);
                    setStage("quiz");
                  }}
                  className="min-h-0! inline-flex items-center gap-1 text-[13px] font-semibold text-emerald-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {t.restart}
                </button>
              </div>
              {picks.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-stone-50 p-4 text-sm text-stone-700">{t.noPicks}</p>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {picks.map((p) => (
                    <PickCardView key={p.slug} p={p} homeVisit={config.homeVisit} showReasons />
                  ))}
                </div>
              )}
              {config.homeVisit && picks.length > 0 && <HomeVisitCta />}
            </section>
          )}

          <section className="mt-6">
            {!picks && (
              <button
                type="button"
                onClick={() => {
                  setAnswers(EMPTY);
                  setStep(0);
                  setStage("quiz");
                }}
                className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-700 px-4 text-sm font-semibold text-emerald-800"
              >
                <Sparkles className="h-4 w-4" /> {t.takeQuiz}
              </button>
            )}
            <h2 className="text-lg font-bold text-stone-900">{fill(t.chatTitle, { name })}</h2>
            <div className="mt-3 space-y-4">
              {messages.map((m) =>
                m.role === "USER" ? (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-emerald-700 px-4 py-2.5 text-[15px] text-white">{m.text}</p>
                  </div>
                ) : (
                  <div key={m.id} className="flex gap-2">
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm">✨</div>
                    <div className="min-w-0 flex-1">
                      <div className="rounded-2xl rounded-tl-md bg-stone-100 px-4 py-3 text-[15px] leading-relaxed text-stone-900">
                        <RichText text={m.text} />
                      </div>
                      {!!m.picks?.length && (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {m.picks.map((p) => (
                            <PickCardView key={p.slug} p={p} homeVisit={config.homeVisit} compact />
                          ))}
                        </div>
                      )}
                      {!!m.blogs?.length && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {m.blogs.map((b) => (
                            <Link key={b.slug} href={`/blog/${b.slug}`} className="rounded-full border border-stone-300 px-3 py-1.5 text-[13px] font-medium text-stone-700 hover:border-emerald-700">
                              📖 {t.readBlog}: {b.title}
                            </Link>
                          ))}
                        </div>
                      )}
                      {!m.id.startsWith("tmp-") && (
                        <div className="mt-1.5 flex items-center gap-1 text-[12px] text-stone-500">
                          {rated[m.id] || m.rating ? (
                            <span>{t.thanks}</span>
                          ) : (
                            <>
                              <span>{t.helpful}</span>
                              <button type="button" aria-label="👍" onClick={() => rate(m.id, 1)} className="min-h-0! rounded-full p-1.5 hover:bg-stone-100">
                                <ThumbsUp className="h-3.5 w-3.5" />
                              </button>
                              <button type="button" aria-label="👎" onClick={() => rate(m.id, -1)} className="min-h-0! rounded-full p-1.5 hover:bg-stone-100">
                                <ThumbsDown className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
              {busy && (
                <div className="flex items-center gap-2 text-sm text-stone-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> {fill(t.thinking, { name })}
                </div>
              )}
              {nudge && !config.signedIn && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="font-semibold text-emerald-900">{t.nudgeTitle}</p>
                  <p className="mt-1 text-sm text-emerald-900/80">{t.nudgeText}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/login?redirect=/scent-guide" className="inline-flex h-10 items-center rounded-full bg-emerald-700 px-5 text-sm font-semibold text-white">{t.signIn}</Link>
                    <Link href="/sign-up" className="inline-flex h-10 items-center rounded-full border border-emerald-700 px-5 text-sm font-semibold text-emerald-800">{t.signUp}</Link>
                    <button type="button" onClick={() => setNudge(false)} className="h-10 px-3 text-sm font-medium text-stone-600">{t.later}</button>
                  </div>
                </div>
              )}
              {blocked && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                  <p>{blocked === "signin" ? t.mustSignIn : t.limitReached}</p>
                  {blocked === "signin" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/login?redirect=/scent-guide" className="inline-flex h-10 items-center rounded-full bg-emerald-700 px-5 text-sm font-semibold text-white">{t.signIn}</Link>
                      <Link href="/sign-up" className="inline-flex h-10 items-center rounded-full border border-emerald-700 px-5 text-sm font-semibold text-emerald-800">{t.signUp}</Link>
                    </div>
                  )}
                </div>
              )}
              <div ref={endRef} />
            </div>

            {messages.length === 0 && !busy && (
              <div className="mt-3 flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-stone-300 bg-white px-3 py-2 text-[13px] font-medium text-stone-700 hover:border-emerald-700">
                    {s}
                  </button>
                ))}
              </div>
            )}
            {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
            <p className="mt-4 text-[12px] text-stone-500">{fill(t.disclaimer, { name })}</p>
          </section>

          {/* the question box stays at the bottom of the screen */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 px-3 py-2 backdrop-blur pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto flex max-w-3xl gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 800))}
                placeholder={t.askPlaceholder}
                disabled={!!blocked}
                className="h-12 min-w-0 flex-1 rounded-full border border-stone-300 px-4 text-base outline-none focus:border-emerald-700 disabled:bg-stone-100"
              />
              <button
                type="submit"
                disabled={busy || !text.trim() || !!blocked}
                aria-label={t.send}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <SendHorizonal className="h-5 w-5" />}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
