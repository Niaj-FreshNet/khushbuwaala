"use client"

import * as React from "react"
import * as SheetPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
}) {
  // Ways to close a drawer besides the button: tap the dimmed area, or drag / flick the drawer
  // back the way it came (left and right drawers sideways, a top drawer upwards, a bottom drawer
  // downwards). The swipe works on the drawer and on the dimmed area beside it; the drawer follows
  // the finger.
  const closeRef = React.useRef<HTMLButtonElement | null>(null)
  const panelRef = React.useRef<HTMLDivElement | null>(null)
  const drag = React.useRef<{ x: number; y: number; t: number; active: boolean; dead: boolean; moved: number; outside: boolean } | null>(null)
  const vertical = side === "top" || side === "bottom"
  // which way along the axis closes it
  const away = side === "top" || side === "left" ? -1 : 1
  const close = React.useCallback(() => closeRef.current?.click(), [])

  const settle = (el: HTMLElement | null) => {
    if (!el) return
    el.style.transition = "transform 180ms ease-out"
    el.style.transform = ""
    window.setTimeout(() => {
      el.style.transition = ""
    }, 200)
  }
  // Is there a list under the finger that would still scroll with a swipe in the closing direction?
  // (a top drawer: more below; a bottom drawer: scrolled away from its start)
  const canScrollOn = (from: EventTarget) => {
    for (let el = from as HTMLElement | null; el && el !== panelRef.current; el = el.parentElement) {
      const left = away < 0 ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop
      if (left > 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true
    }
    return false
  }
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]
    const panel = panelRef.current
    if (!t || !panel || e.touches.length > 1) {
      drag.current = null
      return
    }
    const outside = !panel.contains(e.target as Node)
    drag.current = {
      x: t.clientX,
      y: t.clientY,
      t: Date.now(),
      active: false,
      // in a top or bottom drawer, a swipe over a long list scrolls the list first
      dead: vertical && !outside && canScrollOn(e.target),
      moved: 0,
      outside,
    }
  }
  const onTouchMove = (e: React.TouchEvent) => {
    const d = drag.current
    const t = e.touches[0]
    const el = panelRef.current
    if (!d || !t || !el || d.dead) return
    const along = vertical ? t.clientY - d.y : t.clientX - d.x
    const across = vertical ? t.clientX - d.x : t.clientY - d.y
    if (!d.active) {
      // a move the other way (a scroll, in a side drawer) is left alone for the rest of this touch
      if (Math.abs(across) > 10 && Math.abs(across) > Math.abs(along)) { d.dead = true; return }
      if (Math.abs(along) < 10) return
      // a top or bottom drawer only moves towards closing; the other way is scrolling
      if (vertical && along * away < 0) { d.dead = true; return }
      d.active = true
    }
    const shift = away > 0 ? Math.max(0, along) : Math.min(0, along)
    d.moved = Math.abs(shift)
    el.style.transition = "none"
    el.style.transform = vertical ? `translateY(${shift}px)` : `translateX(${shift}px)`
  }
  const onTouchEnd = () => {
    const d = drag.current
    const el = panelRef.current
    drag.current = null
    if (!d || !el || !d.active) return
    // The dimmed strip is narrow and a swipe there means nothing else, so a short one is enough.
    const far = d.moved > (d.outside || vertical ? 60 : el.offsetWidth / 3)
    const fast = d.moved > 40 && Date.now() - d.t < 300
    if (far || fast) {
      close()
      // let the closing animation take over, then drop the manual offset
      window.setTimeout(() => {
        el.style.transition = ""
        el.style.transform = ""
      }, 320)
    } else {
      settle(el)
    }
  }
  const swipe = { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: onTouchEnd }

  return (
    <SheetPortal>
      {/* Some phones did not close the drawer on a tap here, so the tap is handled directly. */}
      <SheetOverlay onClick={close} className="touch-none" {...swipe} />
      <SheetPrimitive.Content
        ref={panelRef}
        data-slot="sheet-content"
        className={cn(
          "touch-pan-y",
          "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-50 flex flex-col gap-4 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
          side === "right" &&
            "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-[80vw] max-w-[360px] border-l sm:max-w-sm",
          side === "left" &&
            "data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-[80vw] max-w-[360px] border-r sm:max-w-sm",
          side === "top" &&
            "data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b",
          side === "bottom" &&
            "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t",
          className
        )}
        {...props}
        {...swipe}
      >
        {/* grab handle: shows that a bottom drawer can be pulled down */}
        {side === "bottom" && (
          <span aria-hidden className="pointer-events-none absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-stone-300" />
        )}
        {children}
        {/* used by the flick gesture; works even where a drawer hides the visible button */}
        <SheetPrimitive.Close ref={closeRef} tabIndex={-1} aria-hidden className="sr-only" data-swipe-close="" />
        <SheetPrimitive.Close className="absolute top-3 right-3 z-20 grid h-10 w-10 min-h-0! place-items-center rounded-full bg-stone-100 text-stone-700 transition-colors hover:bg-stone-200 active:bg-stone-300 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:pointer-events-none">
          <XIcon className="size-5" />
          <span className="sr-only">Close</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-foreground font-semibold", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
