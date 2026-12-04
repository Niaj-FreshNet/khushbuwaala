"use client";

import { Link2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

/** Share a post on WhatsApp or Messenger, or copy its address. */
export default function ShareButtons({ title, url, labels }: { title: string; url: string; labels: { share: string; copyLink: string; linkCopied: string } }) {
  const button = "flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition-colors";
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-900">{labels.share}</p>
      <div className="flex items-center gap-3">
        <a
          href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className={`${button} hover:bg-emerald-50 hover:text-emerald-700`}
        >
          <MessageCircle className="h-4 w-4" />
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Facebook"
          className={`${button} hover:bg-blue-50 hover:text-blue-700`}
        >
          <Send className="h-4 w-4" />
        </a>
        <button
          type="button"
          aria-label={labels.copyLink}
          className={`${button} hover:bg-neutral-200`}
          onClick={() => {
            void navigator.clipboard?.writeText(url).then(() => toast.success(labels.linkCopied));
          }}
        >
          <Link2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
