"use client";

import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { IProduct } from "@/types/product.types";
import { useProductSelectionOptional } from "@/context/ProductSelectionContext";
import { sortVariantsBySize } from "@/lib/productPricing";
import { useT } from "@/i18n/client";
import { fill } from "@/i18n/format";

type GalleryVariant = { id?: string; size?: number | string; price?: number; isDefault?: boolean; images?: string[] };

interface ProductGalleryProps {
  product: Pick<IProduct, "id" | "name" | "primaryImage" | "otherImages"> & { variants?: GalleryVariant[] };
  /** A small control drawn in the bottom-left corner of the photo (the save button). */
  corner?: React.ReactNode;
  /** What the main photo shows, for search engines and screen readers (the owner's text, or a plain line). */
  imageAlt?: string;
  /** The name to use in the other photos' descriptions ("Inspired by …" for inspired oils). */
  photoName?: string;
}

export default function ProductGallery({ product, corner, imageAlt, photoName }: ProductGalleryProps) {
  const variants = product.variants;

  // Every picture of the product, once each: the main picture, the extra pictures, then each
  // size's own pictures (smallest size first).
  const images = useMemo(() => {
    const sizePictures = sortVariantsBySize(variants ?? []).flatMap((v) => v.images ?? []);
    const list: string[] = [];
    for (const x of [product.primaryImage, ...(product.otherImages ?? []), ...sizePictures]) {
      const src = x ? String(x) : "";
      if (src && !list.includes(src)) list.push(src);
    }
    return list.length ? list : ["/placeholder.png"];
  }, [product.primaryImage, product.otherImages, variants]);

  const [activeIdx, setActiveIdx] = useState(0);
  const g = useT().product.gallery;
  const name = photoName || product.name;
  // the first photo is the main one; the others are numbered (thumbnails repeat them, so they are left
  // without text and their buttons say which photo they show)
  const altFor = (idx: number) =>
    idx === 0 ? imageAlt || fill(g.alt, { name }) : fill(g.otherAlt, { name, n: idx + 1, total: images.length });

  // The picture follows the chosen size: a size with its own picture shows that picture (the
  // default size too); a size without one shows the main picture. The page itself opens on the
  // main picture, so nothing moves until the customer picks a size.
  const selectedVariantId = useProductSelectionOptional()?.selectedVariant?.id;
  const lastVariantId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!selectedVariantId) return;
    if (lastVariantId.current === undefined) {
      lastVariantId.current = selectedVariantId;
      return;
    }
    if (lastVariantId.current === selectedVariantId) return;
    lastVariantId.current = selectedVariantId;

    const own = (variants ?? []).find((v) => v.id === selectedVariantId)?.images?.[0];
    const ownIdx = own ? images.indexOf(String(own)) : -1;
    setActiveIdx(ownIdx >= 0 ? ownIdx : 0);
  }, [selectedVariantId, variants, images]);
  // The frame takes the shape of the photo (square up to 3:4 tall), so a tall photo is not cut
  // at the top where its name is written.
  const [frame, setFrame] = useState(1);
  const [lightbox, setLightbox] = useState(false);

  // Hover zoom is switched off (photos open in the full-screen viewer instead).
  const zoomEnabled = false;
  const [isHovering, setIsHovering] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });

  const nextImage = useCallback(
    () => setActiveIdx((prev) => (prev + 1) % images.length),
    [images.length]
  );
  const prevImage = useCallback(
    () => setActiveIdx((prev) => (prev - 1 + images.length) % images.length),
    [images.length]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!zoomEnabled || !isHovering) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setMousePosition({ x, y });
    },
    [zoomEnabled, isHovering]
  );

  const zoomActive = zoomEnabled && isHovering;

  return (
    // On a computer the photo stays in view while the customer reads. On a short window it is made a
    // little smaller, so the whole photo and the small pictures stay above the cart bar
    // (11rem = space above, the small pictures and the cart bar; never under 20rem wide).
    <section
      className="space-y-3 lg:mx-auto lg:max-w-[max(20rem,calc((100svh-11rem)*var(--kw-photo-shape)))]"
      style={{ "--kw-photo-shape": frame } as React.CSSProperties}
      aria-label="Product gallery"
    >
      {/* Main Image Container - Exact square matching the product photos */}
      <div className="relative group w-full">
        <div
          className="relative w-full rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center cursor-pointer overflow-hidden"
          style={{ aspectRatio: frame }}
          onClick={() => setLightbox(true)}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
          aria-label={g.open}
        >
          {/* Main Product Image */}
          <div className="relative w-full h-full">
            <Image
              src={images[activeIdx]}
              alt={altFor(activeIdx)}
              fill
              fetchPriority="high"
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) {
                  setFrame(Math.min(1, Math.max(0.75, img.naturalWidth / img.naturalHeight)));
                }
              }}
              sizes="(max-width: 768px) 100vw, 50vw"
              className={`object-cover object-top transition-transform duration-500 ${
                zoomActive ? "scale-150" : "scale-100"
              }`}
              style={
                zoomActive
                  ? { transformOrigin: `${mousePosition.x}% ${mousePosition.y}%` }
                  : undefined
              }
              priority={activeIdx === 0}
              loading={activeIdx === 0 ? "eager" : "lazy"}
            />
          </div>

          {/* Save button: bottom-left, clear of the name printed at the top of the photos */}
          {corner ? (
            <div className="absolute bottom-3 left-3 z-20" onClick={(e) => e.stopPropagation()}>
              {corner}
            </div>
          ) : null}

          {/* Zoom Instruction */}
          {zoomActive && (
            <div className="hidden sm:block absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900/90 text-white px-3 py-1 rounded-lg text-xs font-medium shadow-md">
              {g.zoomHint}
            </div>
          )}
        </div>
      </div>

      {/* Thumbnail Gallery */}
      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto py-1 justify-center [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {images.map((src, idx) => (
            <button
              key={src + idx}
              className={`relative flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all w-14 h-14 sm:w-16 sm:h-16 ${
                activeIdx === idx
                  ? "border-emerald-500 ring-2 ring-emerald-200 scale-105 shadow-sm"
                  : "border-gray-200 hover:border-gray-400"
              }`}
              onClick={() => {
                setActiveIdx(idx);
              }}
              aria-label={fill(g.show, { n: idx + 1 })}
              type="button"
            >
              <Image
                src={src}
                alt=""
                width={64}
                height={64}
                className="object-cover w-full h-full"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <Dialog.Root open={lightbox} onOpenChange={setLightbox}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/95" />
          <Dialog.Content className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <Dialog.Title className="sr-only">
              {product.name} - Full size image {activeIdx + 1} of {images.length}
            </Dialog.Title>

            <button
              className="absolute top-4 right-4 z-10 p-2 bg-black/60 rounded-full text-white hover:bg-black/80 transition-colors"
              onClick={() => setLightbox(false)}
              aria-label={g.close}
              type="button"
            >
              <X size={24} />
            </button>

            <div className="absolute top-4 left-4 z-10 bg-black/60 text-white px-4 py-2 rounded-lg text-sm font-medium">
              {activeIdx + 1} / {images.length}
            </div>

            {images.length > 1 && (
              <>
                <button
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 bg-black/60 rounded-full text-white hover:bg-black/80 transition-colors disabled:opacity-50"
                  disabled={activeIdx === 0}
                  onClick={prevImage}
                  aria-label={g.prev}
                  type="button"
                >
                  <ChevronLeft size={32} />
                </button>
                <button
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 bg-black/60 rounded-full text-white hover:bg-black/80 transition-colors disabled:opacity-50"
                  disabled={activeIdx === images.length - 1}
                  onClick={nextImage}
                  aria-label={g.next}
                  type="button"
                >
                  <ChevronRight size={32} />
                </button>
              </>
            )}

            <div className="relative max-w-4xl max-h-[90vh] w-full h-full flex items-center justify-center">
              <Image
                src={images[activeIdx]}
                alt={altFor(activeIdx)}
                width={900}
                height={900}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                priority={false}
                loading="eager"
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}