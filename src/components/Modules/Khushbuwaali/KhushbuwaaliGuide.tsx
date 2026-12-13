"use client";

// The Khushbuwaala scent guide: tell it in your own words or tap through five questions, get scents from the
// shop's shelf with the reason, and put one in the cart on the spot. Answers appear while they are written,
// each with replies to tap. Guests are welcome; after a few answers they are invited once to sign in, and at
// the daily guest limit they must. `children` is the page's own text, shown until the talk starts.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link, { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { BookOpen, Check, Loader2, MessageCircle, RotateCcw, SendHorizonal, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/redux/store/hooks/useCart";
import { kwApi, KwApiError, loadConfig, localName, visitorId, type ChatMessage, type GuideMe, type KwConfig, type PickCard } from "@/lib/khushbuwaali";
import { askGuide, guideEvent, rememberChat, takeStart } from "@/lib/scentGuide";
import { siteConfig } from "@/config/site";
import { GuideQuiz, type Answers } from "./GuideQuiz";
import { HomeVisitCta, PickCardView, useGuideCheckout } from "./PickCardView";

const FREE_DELIVERY_FROM = 1000;
const MAX_TEXT = 800;

type Turn = { key: string; question?: ChatMessage; answers: ChatMessage[] };

/** **bold** and "- " lists in the guide's answers; everything else is plain text (React escapes it). */
function RichText({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part.replace(/\*\*/g, "")}</Fragment>
    );
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={`l${blocks.length}`} className="my-1 list-disc space-y-1 pl-5">{list.map((l, i) => <li key={i}>{bold(l)}</li>)}</ul>);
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
  return <div className="space-y-2">{blocks}</div>;
}

function Avatar() {
  return (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
      <Sparkles className="h-4 w-4" />
    </span>
  );
}

/** Replies the visitor can tap instead of typing. */
function Asks({ items, onPick }: { items: string[]; onPick: (text: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className="min-h-11 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-left text-sm font-medium text-emerald-900 hover:border-emerald-700"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export default function KhushbuwaaliGuide({ children }: { children?: React.ReactNode }) {
  const t = useT().kw;
  const locale = useLocale();
  const { cartItems } = useCart();
  const checkout = useGuideCheckout();

  const [config, setConfig] = useState<KwConfig | null | "failed">(null);
  const [stage, setStage] = useState<"intro" | "quiz" | "chat">("intro");
  const [picks, setPicks] = useState<PickCard[] | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [asks, setAsks] = useState<string[]>([]);
  const [writing, setWriting] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [nudge, setNudge] = useState(false);
  const [blocked, setBlocked] = useState<"signin" | "limit" | null>(null);
  const [rated, setRated] = useState<Record<string, number>>({});
  const [product, setProduct] = useState<{ slug: string; name: string } | null>(null);
  const [me, setMe] = useState<GuideMe | null>(null); // a signed-in customer
  const [live, setLive] = useState(false); // a question was asked during this visit
  const lastTurn = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const open = config !== null && config !== "failed" && config.open ? config : null;
  const name = config && config !== "failed" ? localName(config, locale) : locale === "bn" ? "খুশবুওয়ালা" : "Khushbuwaala";

  const cart = useMemo(
    () => ({
      count: cartItems.reduce((n, i) => n + Number(i.quantity || 0), 0),
      total: Math.round(cartItems.reduce((n, i) => n + Number(i.selectedPrice || 0) * Number(i.quantity || 0), 0)),
      slugs: [...new Set(cartItems.map((i) => i.product?.slug).filter((s): s is string => !!s))].slice(0, 20),
    }),
    [cartItems]
  );

  const errorText = (e: unknown) =>
    !(e instanceof KwApiError) ? t.errorGeneric : e.status === 0 ? t.errorNetwork : e.status === -1 ? t.stopped : e.status === 500 ? t.errorGeneric : e.message;

  const keepChat = (id: string | null) => {
    if (!id) return;
    setChatId(id);
    rememberChat(id);
  };

  const send = async (question: string, opts: { chatId?: string | null; product?: string } = {}) => {
    const q = question.trim().slice(0, MAX_TEXT);
    if (!q || busy || blocked) return;
    const before = asks;
    setBusy(true);
    setError("");
    setText("");
    setAsks([]);
    setWriting("");
    setStage("chat");
    setLive(true);
    const mine: ChatMessage = { id: `tmp-${Date.now()}`, role: "USER", text: q };
    setMessages((m) => [...m, mine]);
    guideEvent("message");
    const undo = () => {
      setMessages((m) => m.filter((x) => x.id !== mine.id));
      setText(q);
      setAsks(before);
    };
    try {
      const r = await askGuide(
        {
          chatId: opts.chatId ?? chatId ?? undefined,
          text: q,
          lang: locale,
          page: "scent-guide",
          product: opts.product ?? product?.slug,
          cart: cart.count ? { slugs: cart.slugs, total: cart.total } : undefined,
        },
        setWriting
      );
      keepChat(r.chatId);
      if (r.mustSignIn || r.limitReached) {
        undo();
        setBlocked(r.mustSignIn ? "signin" : "limit");
        return;
      }
      setMessages((m) => [...m.filter((x) => x.id !== mine.id), ...r.messages]);
      setAsks(r.asks ?? []);
      if (r.nudgeSignIn) setNudge(true);
    } catch (e) {
      undo();
      setError(errorText(e));
    } finally {
      setWriting(null);
      setBusy(false);
    }
  };

  // config first, then the visitor's last chat (to continue where they left off), then what the link that
  // brought them here asked for
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = takeStart();
    void (async () => {
      const c = await loadConfig();
      setConfig(c ?? "failed");
      if (!c?.open) return;
      guideEvent("open");
      const last = await kwApi<{ me?: GuideMe | null; chat: { id: string } | null; messages?: ChatMessage[]; picks?: PickCard[] }>(`/consultant/mine?visitorId=${visitorId()}`).catch(() => null);
      const id = last?.chat?.id ?? null;
      keepChat(id);
      setMe(last?.me ?? null);
      if (last?.messages?.length) {
        setMessages(last.messages);
        setAsks([...(last.me?.orderOnTheWay ? [t.meOrder] : []), ...t.backAsks.split("|")]);
        setStage("chat");
      } else if (last?.picks?.length) {
        setPicks(last.picks);
        setAsks(t.afterQuizAsks.split("|"));
        setStage("chat");
      }
      if (start?.product) {
        setProduct(start.product);
        setAsks(t.productAsks.split("|").map((q) => fill(t.productAsk, { name: start.product!.name, q })));
        setStage("chat");
      }
      if (start?.ask) void send(start.ask, { chatId: id, product: start.product?.slug });
      else if (start?.quiz) {
        setStage("quiz");
        guideEvent("quiz_start");
      }
    })();
    // once per visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const turns = useMemo(() => {
    const out: Turn[] = [];
    for (const m of messages) {
      if (m.role === "USER" || !out.length) out.push({ key: m.id, question: m.role === "USER" ? m : undefined, answers: m.role === "USER" ? [] : [m] });
      else out[out.length - 1].answers.push(m);
    }
    return out;
  }, [messages]);

  // the visitor's question goes to the top of the screen and the answer grows under it; an earlier chat
  // opens at its last question
  const count = messages.filter((m) => m.role === "USER").length;
  useEffect(() => {
    if (stage === "chat" && count) lastTurn.current?.scrollIntoView({ behavior: live ? "smooth" : "auto", block: "start" });
  }, [count, live, stage]);

  const runQuiz = async (a: Answers) => {
    setBusy(true);
    setError("");
    try {
      const r = await kwApi<{ chatId: string | null; picks: PickCard[] }>("/consultant/quiz", {
        method: "POST",
        body: { visitorId: visitorId(), answers: a, lang: locale, page: "scent-guide" },
      });
      setPicks(r.picks);
      keepChat(r.chatId);
      setMessages([]);
      setProduct(null);
      setAsks(r.picks.length ? t.afterQuizAsks.split("|") : []);
      setStage("chat");
      guideEvent("quiz_done", { picks: r.picks.length });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const startQuiz = () => {
    setError("");
    setStage("quiz");
    guideEvent("quiz_start");
    window.scrollTo({ top: 0 });
  };

  const newChat = () => {
    setChatId(null);
    setMessages([]);
    setPicks(null);
    setAsks([]);
    setProduct(null);
    setNudge(false);
    setError("");
    setLive(false);
    setStage("intro");
    window.scrollTo({ top: 0 });
  };

  const rate = (id: string, rating: 1 | -1) => {
    setRated((r) => ({ ...r, [id]: rating }));
    kwApi(`/consultant/messages/${id}/feedback`, { method: "POST", body: { visitorId: visitorId(), rating } }).catch(() => undefined);
  };

  const whatsapp = `https://wa.me/${siteConfig.contact.whatsapp}`;

  // ---------------------------------------------------------------- not open
  if (config === "failed" || (config && !config.open)) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center">
        <Sparkles className="mx-auto h-10 w-10 text-emerald-700" strokeWidth={1.5} />
        <h1 className="mt-3 text-2xl font-bold text-gray-900">{t.closedTitle}</h1>
        <p className="mt-2 text-gray-600">{t.closedText}</p>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-whatsapp px-6 text-sm font-semibold text-white hover:bg-whatsapp-hover">
          <MessageCircle className="h-4 w-4" /> {t.whatsapp}
        </a>
      </div>
    );
  }

  const askForm = (big: boolean) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void send(text);
      }}
      className="flex gap-2"
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))}
        placeholder={t.askPlaceholder}
        aria-label={t.askPlaceholder}
        disabled={!!blocked}
        enterKeyHint="send"
        autoComplete="off"
        className={`h-12 min-w-0 flex-1 rounded-xl border bg-white px-4 text-base text-gray-900 outline-none placeholder:text-gray-500 focus:border-emerald-700 disabled:bg-gray-100 ${big ? "border-white" : "border-gray-300"}`}
      />
      <button
        type="submit"
        disabled={!open || busy || !text.trim() || !!blocked}
        aria-label={t.send}
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl disabled:opacity-60 ${big ? "bg-white text-emerald-800" : "bg-emerald-700 text-white hover:bg-emerald-800"}`}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <SendHorizonal className="h-5 w-5" />}
      </button>
    </form>
  );

  const signInButtons = (
    <>
      <Button asChild className="h-11 px-5"><Link href="/login?redirect=/scent-guide">{t.signIn}</Link></Button>
      <Button asChild variant="outline" className="h-11 border-emerald-700 px-5 text-emerald-800"><Link href="/sign-up?redirect=/scent-guide">{t.signUp}</Link></Button>
    </>
  );

  const answer = (m: ChatMessage) => (
    <div key={m.id} className="space-y-2.5">
      <div className="flex gap-2">
        <Avatar />
        <div className="min-w-0 flex-1 rounded-2xl bg-gray-100 px-4 py-3 text-[15px] leading-relaxed text-gray-900">
          <RichText text={m.text} />
        </div>
      </div>
      {!!m.picks?.length && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {m.picks.map((p) => (
            <PickCardView key={p.slug} p={p} chatId={chatId} homeVisit={!!open?.homeVisit} />
          ))}
        </div>
      )}
      {!!m.blogs?.length && (
        <div className="flex flex-col gap-1.5">
          {m.blogs.map((b) => (
            <Link key={b.slug} href={`/blog/${b.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-[13px] font-medium text-gray-700 hover:border-emerald-700">
              <BookOpen className="h-4 w-4 shrink-0 text-emerald-700" /> <span>{t.readBlog}: {locale === "bn" && b.titleBn ? b.titleBn : b.title}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="flex items-center gap-1 text-xs text-gray-500">
        {rated[m.id] || m.rating ? (
          <span className="py-2">{t.thanks}</span>
        ) : (
          <>
            <span>{t.helpful}</span>
            <button type="button" aria-label={`${t.helpful} 👍`} onClick={() => rate(m.id, 1)} className="min-h-0! rounded-full p-2.5 hover:bg-gray-100">
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button type="button" aria-label={`${t.helpful} 👎`} onClick={() => rate(m.id, -1)} className="min-h-0! rounded-full p-2.5 hover:bg-gray-100">
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  // a customer who is signed in starts from what they own
  const starters = me
    ? [...(me.orderOnTheWay ? [t.meOrder] : []), ...(me.lastBought ? t.meAsks.split("|").map((q) => fill(q, { name: me.lastBought! })) : []), t.meNew]
    : t.suggestions.split("|");

  const points = (open ? fill(t.heroPoints, { n: open.products }) : t.heroPointsNoCount).split("|");

  return (
    <div className={`mx-auto min-h-[70vh] max-w-3xl px-3 pt-4 sm:px-4 sm:pt-6 ${stage === "chat" ? (cart.count ? "pb-40" : "pb-28") : "pb-10"}`}>
      {open?.preview && !open.live && (
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          <strong>{t.previewBadge}</strong> {open.verifiedProducts < open.products && t.previewResearch}
        </div>
      )}

      {/* ------------------------------------------------ first screen */}
      {stage === "intro" && (
        <>
          <section className="rounded-2xl bg-emerald-800 bg-linear-to-br from-emerald-900 to-emerald-700 px-4 py-7 text-white sm:px-8 sm:py-10">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-100">
              <Sparkles className="h-4 w-4" /> {name} · {t.online}
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">{me ? (me.name ? fill(t.welcomeName, { name: me.name }) : t.welcome) : t.heroTitle}</h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-emerald-50">{me ? t.welcomeText : fill(t.heroText, { name })}</p>
            <div className="mt-5">{askForm(true)}</div>
            <button
              type="button"
              disabled={!open}
              onClick={startQuiz}
              className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/60 px-5 text-[15px] font-semibold text-white hover:bg-white/10 disabled:opacity-70 sm:w-auto"
            >
              {t.startQuiz}
            </button>
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-emerald-50">
              {points.map((p) => (
                <li key={p} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-200" /> {p}
                </li>
              ))}
            </ul>
          </section>
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          <section className="mt-6">
            {!me && <h2 className="mb-2.5 text-sm font-semibold text-gray-700">{t.popular}</h2>}
            <Asks items={starters} onPick={(q) => open && void send(q)} />
          </section>
          <section className="mt-6">
            <h2 className="mb-2.5 text-sm font-semibold text-gray-700">{t.exploreTitle}</h2>
            <Asks items={t.explore.split("|")} onPick={(q) => open && void send(q)} />
          </section>
          {children}
        </>
      )}

      {/* ------------------------------------------------ quick questions */}
      {stage === "quiz" && open && (
        <GuideQuiz vocab={open.vocab} busy={busy} error={error} onLeave={() => setStage(messages.length || picks ? "chat" : "intro")} onDone={runQuiz} />
      )}

      {/* ------------------------------------------------ the talk */}
      {stage === "chat" && (
        <>
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar />
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold leading-tight text-gray-900">{name}</h1>
                <p className="text-xs text-gray-500">{t.online}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              {!picks && (
                <Button type="button" variant="ghost" onClick={startQuiz} disabled={busy} className="h-11 px-2.5 text-[13px] text-emerald-800 max-sm:hidden">
                  <Sparkles /> {t.startQuiz}
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={newChat} disabled={busy} className="h-11 px-2.5 text-[13px] text-emerald-800">
                <RotateCcw /> {t.newChat}
              </Button>
            </div>
          </div>

          {picks && (
            <section className="mt-4">
              <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{t.resultsTitle}</h2>
              {picks.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-gray-50 p-4 text-sm text-gray-700">{t.noPicks}</p>
              ) : (
                <>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {picks.map((p, i) => (
                      <PickCardView key={p.slug} p={p} chatId={chatId} homeVisit={!!open?.homeVisit} showReasons best={i === 0} />
                    ))}
                  </div>
                  {open?.homeVisit && <HomeVisitCta />}
                  <div className="mt-5 flex gap-2">
                    <Avatar />
                    <p className="min-w-0 flex-1 rounded-2xl bg-gray-100 px-4 py-3 text-[15px] leading-relaxed text-gray-900">{t.afterQuiz}</p>
                  </div>
                </>
              )}
            </section>
          )}

          <div className="mt-4 space-y-5" aria-live="polite" aria-busy={busy}>
            {turns.map((turn, i) => {
              const last = i === turns.length - 1;
              return (
                // the last turn keeps a screen of room while talking, so the question can sit at the top
                <div key={turn.key} ref={last ? lastTurn : undefined} className={`scroll-mt-24 space-y-3 ${last && live ? "min-h-[55dvh]" : ""}`}>
                  {turn.question && (
                    <div className="flex justify-end">
                      <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-emerald-700 px-4 py-2.5 text-[15px] text-white">{turn.question.text}</p>
                    </div>
                  )}
                  {turn.answers.map(answer)}
                  {last && writing !== null && (
                    <div className="flex gap-2">
                      <Avatar />
                      <div className="min-w-0 flex-1 rounded-2xl bg-gray-100 px-4 py-3 text-[15px] leading-relaxed text-gray-900">
                        {writing ? (
                          <RichText text={writing} />
                        ) : (
                          <span className="inline-flex items-center gap-2 text-gray-600">
                            <Loader2 className="h-4 w-4 animate-spin" /> {t.thinking}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {last && !busy && <Asks items={asks} onPick={(q) => void send(q)} />}
                </div>
              );
            })}

            {turns.length === 0 && !busy && (
              <div className="space-y-2.5">
                {product && <h2 className="text-sm font-semibold text-gray-700">{fill(t.aboutProduct, { name: product.name })}</h2>}
                <Asks items={asks.length ? asks : t.suggestions.split("|")} onPick={(q) => void send(q)} />
              </div>
            )}

            {nudge && !open?.signedIn && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="font-semibold text-emerald-900">{t.nudgeTitle}</p>
                <p className="mt-1 text-sm text-emerald-900">{t.nudgeText}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {signInButtons}
                  <Button type="button" variant="ghost" onClick={() => setNudge(false)} className="h-11 text-gray-700">{t.later}</Button>
                </div>
              </div>
            )}
            {blocked && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p>{blocked === "signin" ? t.mustSignIn : t.limitReached}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {blocked === "signin" && signInButtons}
                  <Button type="button" variant="ghost" onClick={startQuiz} className="h-11 text-emerald-800">{t.startQuiz}</Button>
                </div>
              </div>
            )}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </div>

          {/* always there, never in the way */}
          {open && !open.signedIn && !nudge && !blocked && messages.length > 1 && (
            <p className="mt-5 text-[13px] text-gray-600">
              {t.rememberMe}{" "}
              <Link href="/login?redirect=/scent-guide" className="font-semibold text-emerald-800 underline underline-offset-2">{t.rememberMeLink}</Link>
            </p>
          )}
          <p className="mt-5 text-xs leading-relaxed text-gray-500">
            {fill(t.disclaimer, { name })}{" "}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline underline-offset-2">
              <MessageCircle className="h-3.5 w-3.5" /> {t.human}
            </a>
          </p>

          {/* the question box stays at the bottom of the screen, the cart just above it */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
            <div className="mx-auto max-w-3xl">
              {cart.count > 0 && (
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="min-w-0 text-[13px] leading-tight text-gray-700">
                    <Link href="/cart" className="font-semibold text-gray-900 underline-offset-2 hover:underline">
                      {fill(t.cartItems, { n: cart.count })} · ৳{cart.total}
                    </Link>
                    <span className="block text-xs text-emerald-800">
                      {cart.total >= FREE_DELIVERY_FROM ? t.cartFree : fill(t.cartShort, { n: FREE_DELIVERY_FROM - cart.total })}
                    </span>
                  </p>
                  <Button type="button" onClick={checkout} className="h-11 px-5">{t.checkout}</Button>
                </div>
              )}
              {askForm(false)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
