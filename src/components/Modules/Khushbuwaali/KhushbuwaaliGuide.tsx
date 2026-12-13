"use client";

// Khushbuwaala AI, the chat page (/ai): ask in your own words or answer five questions, get scents from the
// shop's own collection with the reason, and put one in the cart on the spot. It fills the screen like a
// chat app: a slim header, the talk, and the question box at the bottom. Guests are welcome; after a few
// answers they are invited once to sign in, and at the daily guest limit they must.
// `children` is the page's own text, shown under the first screen.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link, { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { ArrowDown, ChevronLeft, ChevronRight, ShoppingCart, SquarePen, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitch } from "@/components/Shared/LanguageSwitch";
import { useCart } from "@/redux/store/hooks/useCart";
import { kwApi, KwApiError, loadConfig, visitorId, type ChatMessage, type GuideMe, type KwConfig, type PickCard } from "@/lib/khushbuwaali";
import { askGuide, guideEvent, hasStart, hasTalked, rememberChat, takeStart } from "@/lib/scentGuide";
import { siteConfig } from "@/config/site";
import { AskBox, Asks, RichText, useFlowingText, useVisibleHeight } from "./ChatParts";
import { GuideQuiz, type Answers } from "./GuideQuiz";
import { HomeVisitCta, PickCardView, useGuideCheckout } from "./PickCardView";

const FREE_DELIVERY_FROM = 1000;
const MAX_TEXT = 800;
const PAGE = "ai";
const SIGN_IN = "/login?redirect=/ai";

type Turn = { question?: ChatMessage; answers: ChatMessage[] };

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-40";
const smallButton = "flex h-9 min-h-0! w-9 items-center justify-center rounded-lg transition-colors hover:bg-gray-100 hover:text-gray-900";
const row = "flex min-h-13 w-full items-center justify-between gap-3 py-3 text-left text-[15px] transition-colors";

export default function KhushbuwaaliGuide({ children }: { children?: React.ReactNode }) {
  const t = useT().kw;
  const locale = useLocale();
  const { cartItems } = useCart();
  const checkout = useGuideCheckout();
  const frame = useVisibleHeight();

  const [config, setConfig] = useState<KwConfig | null | "failed">(null);
  // "opening": an earlier talk or a question from another page is on its way, so the first screen would only flash
  const [stage, setStage] = useState<"intro" | "opening" | "quiz" | "chat">("intro");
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
  const [atEnd, setAtEnd] = useState(true);
  const { flowing, settled } = useFlowingText(writing);
  const scroller = useRef<HTMLElement>(null);
  const lastTurn = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const open = config !== null && config !== "failed" && config.open ? config : null;
  const closed = config === "failed" || (config !== null && !config.open);

  const cart = useMemo(
    () => ({
      count: cartItems.reduce((n, i) => n + Number(i.quantity || 0), 0),
      total: Math.round(cartItems.reduce((n, i) => n + Number(i.selectedPrice || 0) * Number(i.quantity || 0), 0)),
      slugs: [...new Set(cartItems.map((i) => i.product?.slug).filter((s): s is string => !!s))].slice(0, 20),
    }),
    [cartItems]
  );

  // the cart lives in the browser, so the header counts it only after the page has started there
  const inCart = config === null ? 0 : cart.count;

  const errorText = (e: unknown) =>
    !(e instanceof KwApiError) ? t.errorGeneric : e.status === 0 ? t.errorNetwork : e.status === -1 ? t.stopped : e.status === 500 ? t.errorGeneric : e.message;

  const keepChat = (id: string | null) => {
    if (!id) return;
    setChatId(id);
    rememberChat(id);
  };

  const toTop = () => scroller.current?.scrollTo({ top: 0 });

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
          page: PAGE,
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
      await settled();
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

  useBrowserLayoutEffect(() => {
    if (hasTalked() || hasStart()) setStage((s) => (s === "intro" ? "opening" : s));
  }, []);

  // config first, then the visitor's last chat (to continue where they left off), then what the link that
  // brought them here asked for
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = takeStart();
    void (async () => {
      const c = await loadConfig();
      setConfig(c ?? "failed");
      if (!c?.open) return setStage("intro");
      guideEvent("open");
      const last = await kwApi<{ me?: GuideMe | null; chat: { id: string } | null; messages?: ChatMessage[]; picks?: PickCard[] }>(`/consultant/mine?visitorId=${visitorId()}`).catch(() => null);
      const id = last?.chat?.id ?? null;
      keepChat(id);
      setMe(last?.me ?? null);
      let next: "intro" | "chat" = "intro";
      if (last?.messages?.length) {
        setMessages(last.messages);
        setAsks([...(last.me?.orderOnTheWay ? [t.meOrder] : []), ...t.backAsks.split("|")]);
        next = "chat";
      } else if (last?.picks?.length) {
        setPicks(last.picks);
        setAsks(t.afterQuizAsks.split("|"));
        next = "chat";
      }
      if (start?.product) {
        setProduct(start.product);
        setAsks(t.productAsks.split("|").map((q) => fill(t.productAsk, { name: start.product!.name, q })));
        next = "chat";
      }
      if (start?.ask) return void send(start.ask, { chatId: id, product: start.product?.slug });
      if (start?.quiz) {
        setStage("quiz");
        guideEvent("quiz_start");
      } else setStage((s) => (s === "quiz" ? s : next));
    })();
    // once per visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const turns = useMemo(() => {
    const out: Turn[] = [];
    for (const m of messages) {
      if (m.role === "USER" || !out.length) out.push({ question: m.role === "USER" ? m : undefined, answers: m.role === "USER" ? [] : [m] });
      else out[out.length - 1].answers.push(m);
    }
    return out;
  }, [messages]);

  // from a product page: an earlier talk stays above, the questions about this product come after it
  const aboutProduct = !!product && !live;

  // the visitor's question goes to the top of the screen and the answer grows under it; an earlier chat
  // opens at its last question, or at the questions about the product they came from
  const count = messages.filter((m) => m.role === "USER").length;
  useEffect(() => {
    if (stage !== "chat") return;
    if (aboutProduct) end.current?.scrollIntoView({ block: "end" });
    else if (count) lastTurn.current?.scrollIntoView({ behavior: live ? "smooth" : "auto", block: "start" });
  }, [count, live, stage, aboutProduct]);

  // the arrow back to the latest message shows only while older messages are being read; next to the
  // latest answer it would just cover the cards
  useEffect(() => {
    const latest = aboutProduct ? end.current : lastTurn.current;
    if (stage !== "chat" || !latest) return;
    const watch = new IntersectionObserver((seen) => setAtEnd(seen[seen.length - 1].isIntersecting), { root: scroller.current });
    watch.observe(latest);
    return () => watch.disconnect();
  }, [stage, count, aboutProduct]);

  const runQuiz = async (a: Answers) => {
    setBusy(true);
    setError("");
    try {
      const r = await kwApi<{ chatId: string | null; picks: PickCard[] }>("/consultant/quiz", {
        method: "POST",
        body: { visitorId: visitorId(), answers: a, lang: locale, page: PAGE },
      });
      setPicks(r.picks);
      keepChat(r.chatId);
      setMessages([]);
      setProduct(null);
      setLive(false);
      setAsks(r.picks.length ? t.afterQuizAsks.split("|") : []);
      setStage("chat");
      guideEvent("quiz_done", { picks: r.picks.length });
      toTop();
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
    toTop();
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
    toTop();
  };

  const rate = (id: string, rating: 1 | -1) => {
    setRated((r) => ({ ...r, [id]: rating }));
    kwApi(`/consultant/messages/${id}/feedback`, { method: "POST", body: { visitorId: visitorId(), rating } }).catch(() => undefined);
  };

  const whatsapp = `https://wa.me/${siteConfig.contact.whatsapp}`;
  // the list on the first screen; a customer who is signed in starts from what they own
  const starters = me
    ? [...(me.orderOnTheWay ? [t.meOrder] : []), ...(me.lastBought ? t.meAsks.split("|").map((q) => fill(q, { name: me.lastBought! })) : []), t.meNew]
    : t.suggestions.split("|");

  const answer = (m: ChatMessage) => (
    <div key={m.id} className="space-y-4">
      <RichText text={m.text} />
      {!!m.picks?.length && (
        <div className="grid gap-3 sm:grid-cols-2">
          {m.picks.map((p) => (
            <PickCardView key={p.slug} p={p} chatId={chatId} homeVisit={!!open?.homeVisit} />
          ))}
        </div>
      )}
      {!!m.blogs?.length && (
        <ul className="space-y-1">
          {m.blogs.map((b) => (
            <li key={b.slug}>
              <Link href={`/blog/${b.slug}`} className="inline-flex min-h-9 items-center text-sm font-medium text-emerald-800 underline underline-offset-2">
                {locale === "bn" && b.titleBn ? b.titleBn : b.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="-ml-2 flex h-9 items-center text-xs text-gray-500">
        {rated[m.id] || m.rating ? (
          <span className="pl-2">{t.rated}</span>
        ) : (
          <>
            <button type="button" aria-label={t.good} title={t.good} onClick={() => rate(m.id, 1)} className={smallButton}>
              <ThumbsUp className="h-4 w-4" />
            </button>
            <button type="button" aria-label={t.bad} title={t.bad} onClick={() => rate(m.id, -1)} className={smallButton}>
              <ThumbsDown className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  const notices = (
    <>
      {nudge && !open?.signedIn && !blocked && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-gray-700">{t.signInWhy}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild className="h-11 px-5"><Link href={SIGN_IN}>{t.signIn}</Link></Button>
            <Button type="button" variant="ghost" onClick={() => setNudge(false)} className="h-11 text-gray-700">{t.later}</Button>
          </div>
        </div>
      )}
      {blocked && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-gray-700">{blocked === "signin" ? t.mustSignIn : t.limitReached}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {blocked === "signin" && <Button asChild className="h-11 px-5"><Link href={SIGN_IN}>{t.signIn}</Link></Button>}
            <Button type="button" variant="outline" onClick={startQuiz} className="h-11 whitespace-normal">{t.startQuiz}</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </>
  );

  return (
    <div ref={frame} className="fixed inset-x-0 top-0 flex h-dvh flex-col bg-white">
      <header className="shrink-0 border-b border-gray-200">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-0.5 px-1.5 sm:px-4">
          <Link href="/" aria-label={t.back2shop} title={t.back2shop} className={iconButton}>
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-base font-semibold text-gray-900">{t.name}</p>
          <LanguageSwitch className="h-11 w-11" />
          <button type="button" onClick={newChat} disabled={busy || stage === "intro" || stage === "opening"} aria-label={t.newChat} title={t.newChat} className={iconButton}>
            <SquarePen className="h-5 w-5" />
          </button>
          <Link href="/cart" aria-label={fill(t.openCart, { n: inCart })} title={fill(t.openCart, { n: inCart })} className={`${iconButton} relative`}>
            <ShoppingCart className="h-5 w-5" />
            {inCart > 0 && (
              <span aria-hidden className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-700 px-1 text-[11px] font-semibold leading-none text-white">
                {inCart > 99 ? "99+" : inCart}
              </span>
            )}
          </Link>
        </div>
      </header>

      <main ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [container-type:size]">
        {closed ? (
          <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-4 text-center">
            <h1 className="text-xl font-semibold text-gray-900">{t.name}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-gray-600">{t.closedText}</p>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 items-center rounded-xl bg-whatsapp px-6 text-sm font-semibold text-white hover:bg-whatsapp-hover">
              {t.whatsapp}
            </a>
          </div>
        ) : (
          <div className={`mx-auto w-full max-w-3xl px-4 ${stage === "intro" ? "flex min-h-full flex-col" : "py-5 sm:py-6"}`}>
            {open?.preview && !open.live && (
              <p className="my-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                {t.previewBadge} {open.verifiedProducts < open.products && t.previewResearch}
              </p>
            )}

            {/* ------------------------------------------------ first screen */}
            {stage === "intro" && (
              <div className="my-auto py-8">
                <h1 className="text-2xl font-semibold leading-tight tracking-tight text-gray-900 sm:text-3xl">
                  {me ? (me.name ? fill(t.welcomeName, { name: me.name }) : t.welcome) : t.heroTitle}
                </h1>
                <p className="mt-2 text-[15px] leading-relaxed text-gray-600 sm:text-base">{t.heroText}</p>
                <div className="mt-4 space-y-3 empty:hidden">{notices}</div>
                <ul className="mt-5 divide-y divide-gray-200 border-y border-gray-200">
                  {starters.map((q) => (
                    <li key={q}>
                      <button type="button" onClick={() => open && void send(q)} className={`${row} text-gray-900 hover:text-emerald-800`}>
                        {q}
                        <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" onClick={() => open && startQuiz()} className={`${row} font-semibold text-emerald-800 hover:text-emerald-900`}>
                      {t.startQuiz}
                      <ChevronRight aria-hidden className="h-4 w-4 shrink-0" />
                    </button>
                  </li>
                </ul>
                {open && !open.signedIn && !me && !nudge && !blocked && (
                  <p className="mt-5 text-sm leading-relaxed text-gray-600">
                    {t.signInWhy}{" "}
                    <Link href={SIGN_IN} className="font-semibold text-emerald-800 underline underline-offset-2">{t.signIn}</Link>
                  </p>
                )}
                {children}
              </div>
            )}

            {/* ------------------------------------------------ five questions */}
            {stage === "quiz" && open && (
              <GuideQuiz vocab={open.vocab} busy={busy} error={error} onLeave={() => setStage(messages.length || picks ? "chat" : "intro")} onDone={runQuiz} />
            )}

            {/* ------------------------------------------------ the talk */}
            {stage === "chat" && (
              <>
                <h1 className="sr-only">{t.name}</h1>
                {picks && (
                  <section className="mb-8">
                    <h2 className="text-lg font-semibold text-gray-900">{t.resultsTitle}</h2>
                    <p className="mt-1 text-[15px] leading-relaxed text-gray-600">{picks.length ? t.afterQuiz : t.noPicks}</p>
                    {picks.length > 0 && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {picks.map((p, i) => (
                          <PickCardView key={p.slug} p={p} chatId={chatId} homeVisit={!!open?.homeVisit} showReasons best={i === 0} />
                        ))}
                      </div>
                    )}
                    {open?.homeVisit && picks.length > 0 && <HomeVisitCta />}
                  </section>
                )}

                <div className="space-y-8" aria-live="polite" aria-busy={busy}>
                  {turns.map((turn, i) => {
                    const last = i === turns.length - 1;
                    return (
                      // the last turn keeps a screen of room while talking, so the question can sit at the top
                      // (keyed by place: the saved question gets a new id, and the block must not be drawn again)
                      <div key={i} ref={last ? lastTurn : undefined} className={`scroll-mt-5 space-y-5 ${last && live ? "min-h-[calc(100cqh-3rem)]" : ""}`}>
                        {turn.question && (
                          <div className="flex justify-end">
                            <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-gray-100 px-4 py-2.5 text-[15px] leading-relaxed text-gray-900 sm:text-base">{turn.question.text}</p>
                          </div>
                        )}
                        {turn.answers.map(answer)}
                        {last &&
                          flowing !== null &&
                          (flowing ? <RichText text={flowing} /> : <p className="animate-pulse text-[15px] text-gray-500 motion-reduce:animate-none">{t.thinking}</p>)}
                        {last && !busy && !aboutProduct && (
                          <>
                            <Asks items={asks} onPick={(q) => void send(q)} />
                            {notices}
                          </>
                        )}
                      </div>
                    );
                  })}

                  {!busy && (turns.length === 0 || aboutProduct) && (
                    <div className="space-y-3">
                      {aboutProduct && <h2 className="text-base font-semibold text-gray-900">{fill(t.aboutProduct, { name: product.name })}</h2>}
                      <Asks items={asks.length ? asks : t.suggestions.split("|")} onPick={(q) => void send(q)} />
                      {notices}
                    </div>
                  )}
                </div>
                <div ref={end} aria-hidden className="h-px" />
              </>
            )}
          </div>
        )}
      </main>

      {!closed && stage !== "quiz" && (
        <div className="relative shrink-0 bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
          {stage === "chat" && turns.length > 0 && !atEnd && (
            <button
              type="button"
              onClick={() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })}
              aria-label={t.toLatest}
              title={t.toLatest}
              className="absolute -top-14 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-lg"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
          )}
          <div className="mx-auto max-w-3xl">
            {stage === "chat" && cart.count > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-200 py-2">
                <p className="min-w-0 text-[13px] leading-snug text-gray-600">
                  <span className="font-semibold text-gray-900">{fill(t.cartItems, { n: cart.count })} · ৳{cart.total}</span>
                  <span className="max-sm:block sm:ml-2">{cart.total >= FREE_DELIVERY_FROM ? t.cartFree : fill(t.cartShort, { n: FREE_DELIVERY_FROM - cart.total })}</span>
                </p>
                <Button type="button" variant="outline" onClick={checkout} className="h-11 border-emerald-700 px-5 text-emerald-800">{t.checkout}</Button>
              </div>
            )}
            <AskBox
              value={text}
              onChange={setText}
              onSend={() => void send(text)}
              disabled={!!blocked}
              waiting={!open || busy || stage === "opening"}
              placeholder={t.askPlaceholder}
              sendLabel={t.send}
              max={MAX_TEXT}
            />
            <p className="mt-1.5 text-center text-[11px] leading-4 text-gray-500">
              {fill(t.caution, { name: t.name })}{" "}
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gray-900">{t.human}</a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
