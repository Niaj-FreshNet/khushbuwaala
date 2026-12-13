import Link from "@/i18n/client"
import { FAMILY_PAGES, NOTE_PAGES } from "@/config/scentPages";
import type { Locale } from "@/i18n/config";
import { getDict, fill } from "@/i18n/server";

// a family or note with its own page links there (search engines can follow it); others open the filtered shop
const familyHref = (id: string) => (FAMILY_PAGES[id] ? `/scents/${id}` : `/shop?families=${id}`);
const noteHref = (id: string) => (NOTE_PAGES[id] ? `/notes/${id}` : `/shop?notes=${id}`);

// "Scent at a glance": the product's fragrance facts in a few short lines. The words are links to more
// perfumes like it, drawn as plain text so they do not pull the shopper away from the buttons above.
// Server component: the links are in the HTML for customers and search engines. Data comes from the API's
// `profile` (built from what the admin typed; nothing is invented), so a product with little data simply
// shows less, and one with none shows nothing.

// labelBn / hintBn: the same words in Bangla, sent by the API for Bangla pages.
type Entry = { id: string; label: string; hint?: string; labelBn?: string; hintBn?: string };

export type ProductProfile = {
  families?: Entry[];
  mainFamilies?: Entry[];
  notes?: Entry[];
  longevity?: Entry | null;
  projection?: Entry | null;
  occasions?: Entry[];
  times?: Entry[];
  seasons?: Entry[];
};

const word = "underline-offset-2 hover:text-emerald-800 hover:underline";

/** Words with commas between them, each one a link. */
function Words({ items }: { items: { key: string; href: string; text: string }[] }) {
  return items.map((i, n) => (
    <span key={i.key}>
      {n > 0 && ", "}
      <Link href={i.href} className={word}>{i.text}</Link>
    </span>
  ));
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5 text-sm sm:grid-cols-[10rem_1fr]">
      <dt className="text-gray-500">{title}</dt>
      <dd className="text-gray-900">{children}</dd>
    </div>
  );
}

export default function ScentProfile({ profile, name, locale = "en" }: { profile?: ProductProfile | null; name: string; locale?: Locale }) {
  if (!profile) return null;
  const t = getDict(locale).product.profile;
  const bn = locale === "bn";
  const label = (e: Entry) => (bn && e.labelBn) || e.label;
  const hint = (e: Entry) => (bn ? e.hintBn || (e.labelBn ? undefined : e.hint) : e.hint);
  const main = profile.mainFamilies?.length ? profile.mainFamilies : (profile.families ?? []).slice(0, 3);
  const notes = (profile.notes ?? []).slice(0, 8);
  const occasions = [...(profile.occasions ?? []).map((o) => ({ ...o, key: "occasions" })), ...(profile.times ?? []).map((o) => ({ ...o, key: "times" }))].slice(0, 6);
  const hasStrength = Boolean(profile.longevity || profile.projection);

  if (!main.length && !notes.length && !hasStrength && !occasions.length) return null;

  return (
    <section aria-labelledby="scent-profile-heading">
      <h2 id="scent-profile-heading" className="text-lg font-bold text-gray-900 sm:text-xl">
        {fill(t.heading, { name })}
      </h2>
      <dl className="mt-2 divide-y divide-gray-200 border-y border-gray-200">
        {main.length > 0 && (
          <Row title={t.smells}>
            <Words items={main.map((f) => ({ key: f.id, href: familyHref(f.id), text: label(f) }))} />
          </Row>
        )}
        {notes.length > 0 && (
          <Row title={t.pickOut}>
            <Words items={notes.map((n) => ({ key: n.id, href: noteHref(n.id), text: label(n) }))} />
          </Row>
        )}
        {hasStrength && (
          <Row title={t.strength}>
            {profile.longevity && (
              <p>
                <Link href={`/shop?longevity=${profile.longevity.id}`} className={word}>{label(profile.longevity)}</Link>
                {hint(profile.longevity) && <span className="text-gray-600">: {hint(profile.longevity)!.toLowerCase()}</span>}
              </p>
            )}
            {profile.projection && (
              <p>
                <Link href={`/shop?projection=${profile.projection.id}`} className={word}>
                  {bn ? label(profile.projection) : profile.projection.label === "Moderate" ? t.moderateReach : profile.projection.label}
                </Link>
                {hint(profile.projection) && <span className="text-gray-600">: {hint(profile.projection)!.toLowerCase()}</span>}
              </p>
            )}
          </Row>
        )}
        {occasions.length > 0 && (
          <Row title={t.goodFor}>
            <Words items={occasions.map((o) => ({ key: `${o.key}:${o.id}`, href: `/shop?${o.key}=${o.id}`, text: label(o) }))} />
          </Row>
        )}
      </dl>
      {hasStrength && <p className="mt-2 text-xs text-gray-500">{t.strengthNote}</p>}
    </section>
  );
}
