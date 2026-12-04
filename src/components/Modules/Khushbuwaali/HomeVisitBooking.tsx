"use client";

// Khushbuwaali at Home: a visitor inside Dhaka city asks for a visit. Nothing is paid here: the shop calls
// to confirm, and the visit fee (if any) is paid together with whatever the customer buys.
import { useEffect, useMemo, useState } from "react";
import Link, { useLocale, useT } from "@/i18n/client";
import { fill } from "@/i18n/format";
import { siteConfig } from "@/config/site";
import { toLocalBdMobile } from "@/lib/bdPhone";
import { useAppSelector } from "@/redux/store/hooks";
import { CheckCircle2, Home, Loader2, Sparkles, X } from "lucide-react";
import { kwApi, KwApiError, readTryList, saveTryList, visitorId, type HomeOptions, type TryItem } from "@/lib/khushbuwaali";

type Done = { ref: number | string; date: string; slot: string; feeCharged: number };

export default function HomeVisitBooking() {
  const t = useT().kw;
  const locale = useLocale();
  const user = useAppSelector((s) => s.auth?.user);
  const [opts, setOpts] = useState<HomeOptions | null | "failed">(null);
  const [tryList, setTryList] = useState<TryItem[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", area: "", address: "", date: "", slot: "", surprise: true, note: "" });
  const [problems, setProblems] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  useEffect(() => {
    kwApi<HomeOptions>("/home-visits/options")
      .then(setOpts)
      .catch(() => setOpts("failed"));
    setTryList(readTryList());
  }, []);

  // a signed-in customer's own name and number, once
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      name: f.name || user.name || "",
      phone: f.phone || user.phone || user.contact || "",
      address: f.address || user.address || "",
    }));
  }, [user]);

  const dayName = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    return (ymd: string, i: number) => (i === 0 && opts && opts !== "failed" && opts.open && opts.days[0]?.date === ymd ? t.today : fmt.format(new Date(`${ymd}T00:00:00Z`)));
  }, [locale, opts, t.today]);
  const slotName = (slot: string) => {
    const f = (hm: string) => {
      const [h, m] = hm.split(":").map(Number);
      const h12 = ((h + 11) % 12) + 1;
      return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
    };
    return `${f(slot.slice(0, 5))} - ${f(slot.slice(6))}`;
  };

  if (opts === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
      </div>
    );
  }
  if (opts === "failed" || !opts.open) {
    return (
      <div className="container mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center">
        <Home className="mx-auto h-10 w-10 text-amber-500" strokeWidth={1.5} />
        <h1 className="mt-3 text-2xl font-bold text-stone-900">{t.closedTitle}</h1>
        <p className="mt-2 text-stone-600">{t.closedText}</p>
        <a href={`https://wa.me/${siteConfig.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 items-center rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white">
          {t.whatsapp}
        </a>
      </div>
    );
  }

  const o = opts;
  const day = o.days.find((d) => d.date === form.date);
  const set = (k: keyof typeof form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const check = () => {
    const p: string[] = [];
    if (form.name.trim().length < 2) p.push(t.fixName);
    if (!toLocalBdMobile(form.phone)) p.push(t.fixPhone);
    if (!form.area) p.push(t.fixArea);
    if (form.address.trim().length < 6) p.push(t.fixAddress);
    if (!form.date || !form.slot) p.push(t.fixSlot);
    return p;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = check();
    setProblems(p);
    if (p.length) return;
    setSending(true);
    try {
      const r = await kwApi<Done>("/home-visits", {
        method: "POST",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          area: form.area,
          address: form.address.trim(),
          date: form.date,
          slot: form.slot,
          tryItems: tryList.slice(0, o.maxTryItems).map((x) => x.slug),
          surprise: tryList.length === 0 ? true : form.surprise,
          note: form.note.trim() || undefined,
          lang: locale,
          visitorId: visitorId() || undefined,
        },
      });
      setDone(r);
      saveTryList([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setProblems([err instanceof KwApiError && err.status === 0 ? t.errorNetwork : err instanceof KwApiError && err.status < 500 ? err.message : t.errorGeneric]);
      // the free times may have changed
      kwApi<HomeOptions>("/home-visits/options").then(setOpts).catch(() => undefined);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="container mx-auto min-h-[60vh] max-w-xl px-4 py-12 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" strokeWidth={1.5} />
        <h1 className="mt-3 text-2xl font-bold text-stone-900">{t.doneTitle}</h1>
        <p className="mt-2 text-stone-700">{fill(t.doneText, { phone: toLocalBdMobile(form.phone) ?? form.phone, ref: `#${done.ref}` })}</p>
        <p className="mt-2 rounded-xl bg-stone-50 p-3 text-sm text-stone-700">
          📅 {dayName(done.date, -1)}, {slotName(done.slot)}
          <br />
          {done.feeCharged > 0 ? fill(t.doneFee, { n: done.feeCharged }) : t.feeFree} · {t.noAdvance}
        </p>
        <Link href="/shop" className="mt-6 inline-flex h-11 items-center rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white">
          {t.backToShop}
        </Link>
      </div>
    );
  }

  const input = "h-12 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base outline-none focus:border-emerald-700";

  return (
    <div className="container mx-auto min-h-[70vh] max-w-2xl px-3 pb-12 pt-4 sm:px-4 sm:pt-6">
      {o.preview && (
        <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] font-semibold text-amber-900">{t.previewBadge}</div>
      )}
      <section className="rounded-3xl bg-gradient-to-br from-stone-900 to-emerald-900 px-5 py-7 text-white sm:px-8">
        <p className="text-3xl">🏠</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{fill(t.homeTitle, { name: o.name })}</h1>
        <p className="mt-2 text-[15px] text-emerald-50">{t.homeText}</p>
        <ol className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          {[t.how1, t.how2, t.how3].map((s, i) => (
            <li key={s} className="flex gap-2 rounded-xl bg-white/10 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[13px] font-bold text-stone-900">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[15px]">
          {o.fee === 0 ? (
            <>
              <strong className="text-amber-300">{t.feeFree}</strong>
              {o.regularFee > 0 && <span className="ml-2 text-emerald-100 line-through">{fill(t.feeRegular, { n: o.regularFee })}</span>}
              {o.feeNote && <span className="ml-2 text-emerald-100">({o.feeNote})</span>}
            </>
          ) : (
            <strong className="text-amber-300">{fill(t.feeAmount, { n: o.fee })}</strong>
          )}
          <span className="ml-2 text-emerald-100">{t.noAdvance}</span>
        </p>
      </section>

      <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
        {/* the scents to bring */}
        <section className="rounded-2xl border border-stone-200 p-4">
          <h2 className="font-semibold text-stone-900">{t.tryListTitle}</h2>
          {tryList.length === 0 ? (
            <p className="mt-1 text-sm text-stone-600">{t.tryEmpty}</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {tryList.slice(0, o.maxTryItems).map((x) => (
                <li key={x.slug} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-3 pr-1 text-[13px] font-medium text-emerald-900">
                  {x.name}
                  <button
                    type="button"
                    aria-label={`${t.remove} ${x.name}`}
                    onClick={() => {
                      const next = tryList.filter((y) => y.slug !== x.slug);
                      setTryList(next);
                      saveTryList(next);
                    }}
                    className="min-h-0! rounded-full p-1 hover:bg-emerald-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link href="/khushbuwaali" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800">
            <Sparkles className="h-4 w-4" /> {t.addMore}
          </Link>
          {tryList.length > 0 && (
            <label className="mt-3 flex items-center gap-2 text-sm text-stone-700">
              <input type="checkbox" checked={form.surprise} onChange={(e) => set("surprise", e.target.checked)} className="h-4 w-4 accent-emerald-700" />
              {t.surprise}
            </label>
          )}
        </section>

        {/* day and time */}
        <section>
          <h2 className="font-semibold text-stone-900">{t.day}</h2>
          {o.days.length === 0 ? (
            <p className="mt-1 text-sm text-stone-600">{t.noSlots}</p>
          ) : (
            <>
              <div className="-mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
                {o.days.map((d, i) => (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, date: d.date, slot: d.slots.find((s) => s.slot === f.slot && s.open) ? f.slot : "" }))}
                    aria-pressed={form.date === d.date}
                    className={`min-h-12 shrink-0 rounded-xl border px-3.5 text-sm font-semibold ${form.date === d.date ? "border-emerald-700 bg-emerald-700 text-white" : "border-stone-300 bg-white text-stone-800"}`}
                  >
                    {dayName(d.date, i)}
                  </button>
                ))}
              </div>
              {day && (
                <>
                  <h2 className="mt-4 font-semibold text-stone-900">{t.time}</h2>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {day.slots.map((s) => (
                      <button
                        key={s.slot}
                        type="button"
                        disabled={!s.open}
                        onClick={() => set("slot", s.slot)}
                        aria-pressed={form.slot === s.slot}
                        className={`min-h-12 rounded-xl border px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:border-stone-200 disabled:bg-stone-50 disabled:text-stone-400 ${
                          form.slot === s.slot ? "border-emerald-700 bg-emerald-700 text-white" : "border-stone-300 bg-white text-stone-800"
                        }`}
                      >
                        {slotName(s.slot)}
                        {!s.open && <span className="block text-[11px] font-normal">{t.full}</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </section>

        {/* who and where */}
        <section className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-stone-800">
            {t.yourName}
            <input value={form.name} onChange={(e) => set("name", e.target.value.slice(0, 60))} autoComplete="name" className={`mt-1 ${input}`} />
          </label>
          <label className="block text-sm font-medium text-stone-800">
            {t.phone}
            <input value={form.phone} onChange={(e) => set("phone", e.target.value.slice(0, 20))} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className={`mt-1 ${input}`} />
          </label>
          <label className="block text-sm font-medium text-stone-800 sm:col-span-2">
            {t.area}
            <select value={form.area} onChange={(e) => set("area", e.target.value)} className={`mt-1 ${input}`}>
              <option value="">{t.pickArea}</option>
              {o.areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[12px] font-normal text-stone-500">{t.outsideDhaka}</span>
          </label>
          <label className="block text-sm font-medium text-stone-800 sm:col-span-2">
            {t.address}
            <textarea
              value={form.address}
              onChange={(e) => set("address", e.target.value.slice(0, 300))}
              rows={2}
              autoComplete="street-address"
              placeholder={t.addressPlaceholder}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base outline-none focus:border-emerald-700"
            />
          </label>
          <label className="block text-sm font-medium text-stone-800 sm:col-span-2">
            {t.note}
            <input value={form.note} onChange={(e) => set("note", e.target.value.slice(0, 300))} className={`mt-1 ${input}`} />
          </label>
        </section>

        {problems.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
            {problems.map((p) => (
              <li key={p}>• {p}</li>
            ))}
          </ul>
        )}

        <button type="submit" disabled={sending || o.days.length === 0} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-700 text-[15px] font-semibold text-white disabled:opacity-60">
          {sending && <Loader2 className="h-4 w-4 animate-spin" />} {sending ? t.sending : t.submit}
        </button>
        <p className="text-center text-[12px] text-stone-500">{t.noAdvance}</p>
      </form>
    </div>
  );
}
