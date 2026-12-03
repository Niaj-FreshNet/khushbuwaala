import type { Metadata } from "next";
import { ShopListing, shopMetadata, type ShopSearchParams } from "@/components/Modules/Shop/ShopListing";
import { collectionFor } from "@/config/collections";
import { asLocale } from "@/i18n/config";

// Wording and product selection for this page live in src/config/collections.ts (Bangla words in src/i18n/messages)
type Props = { params: Promise<{ lang: string }>; searchParams: ShopSearchParams };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return shopMetadata(collectionFor("inspired-perfume-oil", asLocale((await params).lang)), searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  return <ShopListing config={collectionFor("inspired-perfume-oil", asLocale((await params).lang))} searchParams={searchParams} />;
}
