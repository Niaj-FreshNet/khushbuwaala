import ProductGallery from "@/components/Modules/Product/ProductGallery";
import ProductAccordion from "@/components/Modules/Product/ProductAccordion";
import Breadcrumbs, { BreadcrumbItem } from "@/components/Shared/Breadcrumbs";
import StickyCartObserver from "@/components/Modules/Product/StickyCartObserver";
import ProductDetailSection from "@/components/Modules/Product/ProductDetailSection";
import { ProductSelectionProvider } from "@/context/ProductSelectionContext";
import { IProduct, IProductResponse } from "@/types/product.types";
import mapProductResponseToProduct from "@/lib/Functions/ClientFn";
import { Suspense } from "react";
import SimilarScents from "@/components/Modules/Product/SimilarScents";
import ScentProfile, { type ProductProfile } from "@/components/Modules/Product/ScentProfile";
import WishlistButton from "@/components/Modules/Product/WishlistButton";
import ProductPageBottomBar from "@/components/Modules/Product/ProductPageBottomBar";
import ViewItemDataLayer from "./ViewItemDataLayer";
import TrackVariantChange from "./TrackVariantChange";
import type { Locale } from "@/i18n/config";
import { getDict } from "@/i18n/server";
import type { Messages } from "@/i18n/messages/en";

interface IProductResponseProps {
    product: IProductResponse;
    locale: Locale;
}

// ✅ Category mapping for breadcrumbs
const getCategoryInfo = (category: string) => {
    const categoryMap: Record<string, { name: string; href: string }> = {
        inspiredPerfumeOil: {
            name: "Inspired Perfume Oils",
            href: "/inspired-perfume-oil",
        },
        artificialOud: { name: "Artificial Oud", href: "/artificial-oud" },
        orientalCollection: {
            name: "Oriental Collection",
            href: "/oriental-attar",
        },
        naturalCollection: {
            name: "Natural Attar",
            href: "/natural-attar",
        },
        organicAttar: {
            name: "Organic Attar",
            href: "/organic-attar",
        },
        forWomen: { name: "For Women", href: "/womens-perfume" },
        giftsAndPackages: {
            name: "Gifts & Packages",
            href: "/gifts-and-packages",
        },
        newArrivals: { name: "New Arrivals", href: "/new-arrivals" },
    };

    return categoryMap[category] || { name: "Shop", href: "/shop" };
};

// The collection page of each category (category name in lowercase with dashes)
// (`collection` = the shop section whose Bangla heading names it on Bangla pages)
const CATEGORY_PAGES: Record<string, { name: string; href: string; collection: keyof Messages["collections"] }> = {
    "inspired-perfume-oil": { name: "Inspired Perfume Oils", href: "/inspired-perfume-oil", collection: "inspired-perfume-oil" },
    "oriental-attar": { name: "Oriental & Arabian Attar", href: "/oriental-attar", collection: "oriental-attar" },
    "artificial-oud": { name: "Oud Collection", href: "/artificial-oud", collection: "artificial-oud" },
    "natural-attar-oil": { name: "Natural Attar", href: "/organic-attar", collection: "organic-attar" },
    "brand-perfumes": { name: "Brand Perfumes", href: "/brand-perfumes", collection: "brand-perfumes" },
    "gifts-and-packages": { name: "Gift Sets & Packages", href: "/gifts-and-packages", collection: "gifts-and-packages" },
};

// ✅ Generate dynamic breadcrumbs
const generateBreadcrumbs = (product: IProduct, locale: Locale, categoryName?: string): BreadcrumbItem[] => {
    const t = getDict(locale);
    const key = (categoryName || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const page = CATEGORY_PAGES[key];
    const categoryInfo = page
        ? { name: locale === "bn" ? t.collections[page.collection].heading : page.name, href: page.href }
        : getCategoryInfo(product.categoryId);
    if (!page && locale === "bn") categoryInfo.name = t.categoryNames[key] || t.common.shop;

    return [
        { name: t.common.home, href: "/" },
        { name: categoryInfo.name, href: categoryInfo.href },
        { name: product.name, href: `/product/${product.slug}`, current: true },
    ];
};

// ✅ Loading fallback for Suspense
function RelatedProductsLoading() {
    return (
        <div className="h-96 flex items-center justify-center">
            <div className="animate-spin h-12 w-12 border-4 border-emerald-700 border-t-transparent rounded-full"></div>
        </div>
    );
}

// ✅ SERVER COMPONENT - No "use client"
export default function ProductDetailPage({ product, locale }: IProductResponseProps) {
    const t = getDict(locale);
    const mappedProduct: IProduct = { ...mapProductResponseToProduct(product), nameBn: product.bn?.name ?? null };
    const categoryName = product.category?.categoryName;
    const profile = (product as IProductResponse & { profile?: ProductProfile }).profile;
    const breadcrumbItems = generateBreadcrumbs(mappedProduct, locale, categoryName);
    // const categoryInfo = getCategoryInfo(mappedProduct.categoryId);

    return (
        <>
            <StickyCartObserver />

            {/* Breadcrumbs */}
            <div className="bg-white">
                <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pt-1.5 sm:pt-2.5 pb-0.5 sm:pb-1.5">
                    <Breadcrumbs items={breadcrumbItems} />
                </div>
            </div>

            <main className="bg-white">
                <ProductSelectionProvider product={mappedProduct}>
                    <ViewItemDataLayer product={mappedProduct} categoryName={categoryName} />
                    <TrackVariantChange product={mappedProduct} />

                    {/* Hero Section */}
                    <section>
                        {/* ✅ tighter vertical spacing + proper container padding */}
                        <div className="relative max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 xl:gap-8 items-start">
                                {/* Product Gallery */}
                                <div className="w-full order-1 flex justify-center">
                                    <div className="relative w-full max-w-[520px] lg:max-w-none lg:sticky lg:top-16">
                                        <ProductGallery
                                            product={product}
                                            corner={
                                                <WishlistButton
                                                    product={{ id: product.id, name: product.name, slug: product.slug, primaryImage: product.primaryImage, minPrice: product.minPrice, brand: product.brand }}
                                                    categoryName={categoryName}
                                                />
                                            }
                                        />
                                    </div>
                                </div>

                                {/* Product Details */}
                                <div className="w-full order-2">
                                    <div className="lg:sticky lg:top-16">
                                        <ProductDetailSection product={mappedProduct} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Product Information Section */}
                    <section className="bg-white relative">
                        {/* ✅ same container + less padding */}
                        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6">
                            <div className="mb-4">
                                <ScentProfile profile={profile} name={product.name} locale={locale} />
                            </div>
                            <div className="flex items-center gap-2 sm:gap-3 mb-1">
                                <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                                    {t.product.detailsHeading}
                                </h2>
                            </div>

                            <div id="product-accordion">
                                <ProductAccordion product={mappedProduct} />
                            </div>
                        </div>
                    </section>

                    {/* Related Products */}
                    <section>
                        <div className="relative max-w-7xl mx-auto">
                            <Suspense fallback={<RelatedProductsLoading />}>
                                <SimilarScents slug={product.slug} name={product.name} familyId={profile?.mainFamilies?.[0]?.id} familyBn={(profile?.mainFamilies?.[0] as { labelBn?: string } | undefined)?.labelBn} locale={locale} />
                            </Suspense>
                        </div>
                    </section>

                    <ProductPageBottomBar product={mappedProduct} />
                </ProductSelectionProvider>
            </main>
        </>
    );
}