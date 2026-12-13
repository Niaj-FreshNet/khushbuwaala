"use client";

import React from "react";
import Link from "@/i18n/client"
import { ChevronRight, Home } from "lucide-react";
import Script from "next/script";
import { cn } from "@/lib/utils";
import { useLocale } from "@/i18n/client";
import { localizePath } from "@/i18n/config";

export interface BreadcrumbItem {
  name: string;
  href: string;
  current?: boolean;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  const locale = useLocale();
  // Structured data for SEO
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `https://khushbuwaala.com${localizePath(item.href, locale)}`,
    })),
  };

  return (
    <>
      <Script
        id="breadcrumb-ld-json"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        strategy="afterInteractive"
      />

      <nav
        aria-label={locale === "bn" ? "পেজের অবস্থান" : "Breadcrumb navigation"}
        className={cn(
          // ✅ Key: prevent any horizontal overflow
          "w-full max-w-full overflow-x-hidden",
          // ✅ keep spacing small on mobile
          "py-3",
          className
        )}
      >
        {/* Always one line. On phones the text shrinks with the screen (10–12px) and "Home" is just the
            house icon, so even the longest trail fits; only then would the page name be cut. */}
        <ol
          className={cn(
            "flex flex-nowrap items-center gap-x-0.5 sm:gap-x-2 whitespace-nowrap",
            "text-[length:clamp(10px,3.2vw,12px)] sm:text-sm text-gray-600",
            "min-w-0"
          )}
          itemScope
          itemType="https://schema.org/BreadcrumbList"
        >
          {items.map((item, index) => {
            const isFirst = index === 0;
            const isLast = index === items.length - 1;
            const isCurrent = !!item.current;

            return (
              <li
                key={`${item.href}-${index}`}
                className={cn(
                  "flex items-center gap-0.5 sm:gap-0",
                  // only the current page may give up space
                  isLast ? "min-w-0 flex-1" : "shrink-0"
                )}
                itemProp="itemListElement"
                itemScope
                itemType="https://schema.org/ListItem"
              >
                <meta itemProp="position" content={String(index + 1)} />

                {isFirst ? (
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 py-1 hover:text-pink-600 transition-colors"
                    itemProp="item"
                  >
                    <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span itemProp="name" className="sr-only font-medium sm:not-sr-only">
                      {item.name}
                    </span>
                  </Link>
                ) : isCurrent ? (
                  // current page: cut with "…" only if it still cannot fit
                  <span
                    className={cn(
                      "font-medium text-gray-900",
                      "min-w-0 max-w-full truncate"
                    )}
                    itemProp="name"
                    aria-current="page"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="hover:text-pink-600 transition-colors"
                    itemProp="item"
                    title={item.name}
                  >
                    <span itemProp="name">{item.name}</span>
                  </Link>
                )}

                {/* Separator */}
                {!isLast && (
                  <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 shrink-0" />
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
