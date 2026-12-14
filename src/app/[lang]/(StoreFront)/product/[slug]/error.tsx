"use client";

import { useEffect } from "react";
import Link, { useT } from "@/i18n/client";

// Shown when the product could not be fetched (API slow, restarting or unreachable) and there is no
// earlier copy of the page to show. Not the same as "Product Not Found": the product may well exist.
export default function ProductError({ error }: { error: Error & { digest?: string } }) {
  const t = useT();

  useEffect(() => {
    console.error("Product page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white px-5 py-10">
      <title>{`${t.product.loadErrorTitle} | ${t.common.siteName}`}</title>
      <div className="w-full max-w-md text-center">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{t.product.loadErrorTitle}</h1>
        <p className="mt-3 text-gray-600">{t.product.loadErrorText}</p>

        <div className="mt-7 flex flex-col gap-3">
          {/* A full reload on purpose: the product has to be asked for again on the server. */}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-700 px-5 text-base font-bold text-white hover:bg-emerald-800"
          >
            {t.errors.tryAgain}
          </button>
          <Link
            href="/shop"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-gray-300 px-5 text-base font-semibold text-gray-900 hover:border-emerald-600"
          >
            {t.errors.browseAll}
          </Link>
        </div>
      </div>
    </div>
  );
}
