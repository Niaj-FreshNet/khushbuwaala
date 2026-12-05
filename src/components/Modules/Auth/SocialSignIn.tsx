'use client';

// "Continue with Google / Facebook" buttons for /login and /sign-up.
// The buttons are plain links to the shop server, which does the whole sign-in with the provider
// and sends the customer back to /auth/social (full-page redirects: no pop-ups to be blocked on
// phones). A button only shows once the server says that provider is set up.
// Google refuses sign-in inside in-app browsers (Facebook, Instagram, Messenger...), so there the
// Google button is replaced by a short "open in Chrome / Safari" note; Facebook works in-app.

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FcGoogle } from 'react-icons/fc';
import { FaFacebook } from 'react-icons/fa';
import { AlertCircle, Copy, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useLocale, useT } from '@/i18n/client';

type Ready = { google: boolean; facebook: boolean };

const API = process.env.NEXT_PUBLIC_API_URL;

/** Facebook, Instagram, Messenger, TikTok, LINE, WeChat and plain Android web views. */
export const isInAppBrowser = (ua: string): boolean =>
  /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Messenger|musical_ly|Bytedance|TikTok|Line\/|MicroMessenger|; wv\)/i.test(ua);

const isAndroid = (ua: string) => /Android/i.test(ua);

/** A path on this shop only (the server checks it again). */
const safeRedirect = (raw: string | null): string => {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '';
  return /^\/(bn\/)?(login|sign-up|auth)(\/|\?|$)/.test(raw) ? '' : raw;
};

export default function SocialSignIn({ dividerText }: { dividerText?: string }) {
  const a = useT().auth;
  const locale = useLocale();
  const searchParams = useSearchParams();
  const redirect = safeRedirect(searchParams.get('redirect'));
  const errorCode = searchParams.get('social_error');

  const [ready, setReady] = useState<Ready | null>(null);
  const [ua, setUa] = useState('');

  useEffect(() => {
    setUa(navigator.userAgent || '');
    let alive = true;
    fetch(`${API}/auth/oauth/providers`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (alive) setReady(j?.data ?? { google: false, facebook: false });
      })
      .catch(() => alive && setReady({ google: false, facebook: false }));
    return () => {
      alive = false;
    };
  }, []);

  const errorText = errorCode ? a.socialErrors[errorCode] ?? a.socialErrors.failed : null;

  const startHref = (p: 'google' | 'facebook') => {
    const q = new URLSearchParams({ lang: locale });
    if (redirect) q.set('redirect', redirect);
    return `${API}/auth/oauth/${p}/start?${q}`;
  };

  const inApp = useMemo(() => isInAppBrowser(ua), [ua]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(a.linkCopied);
    } catch {
      window.prompt(a.copyLink, window.location.href);
    }
  };

  const chromeIntent = () => {
    const { host, pathname, search } = window.location;
    const fallback = encodeURIComponent(window.location.href);
    return `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
  };

  const showGoogle = !!ready?.google;
  const showFacebook = !!ready?.facebook;
  if (!showGoogle && !showFacebook) {
    // Still say why a sign-in came back here, even if the buttons are hidden.
    return errorText ? <ErrorNote text={errorText} /> : null;
  }

  const btn =
    'w-full flex items-center justify-center gap-2.5 min-h-12 py-3 px-4 rounded-xl text-[15px] font-semibold transition-all active:scale-[0.99]';

  return (
    <div className="space-y-3">
      {errorText && <ErrorNote text={errorText} />}

      {showGoogle &&
        (inApp ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            <p className="font-semibold flex items-center gap-2">
              <FcGoogle className="w-5 h-5 shrink-0" aria-hidden /> {a.inAppTitle}
            </p>
            <p className="mt-1.5 text-amber-800 leading-relaxed">{a.inAppBody}</p>
            {!isAndroid(ua) && <p className="mt-1.5 text-amber-800 leading-relaxed">{a.inAppIos}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {isAndroid(ua) && (
                <a
                  href={chromeIntent()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden /> {a.openInChrome}
                </a>
              )}
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden /> {a.copyLink}
              </button>
            </div>
          </div>
        ) : (
          <a href={startHref('google')} rel="nofollow" className={`${btn} border border-stone-300 bg-white text-gray-800 hover:bg-stone-50`}>
            <FcGoogle className="w-5 h-5 shrink-0" aria-hidden />
            <span>{a.withGoogle}</span>
          </a>
        ))}

      {showFacebook && (
        <a href={startHref('facebook')} rel="nofollow" className={`${btn} bg-[#1877F2] text-white hover:bg-[#166FE5]`}>
          <FaFacebook className="w-5 h-5 shrink-0" aria-hidden />
          <span>{a.withFacebook}</span>
        </a>
      )}

      <div className="flex items-center gap-3 pt-2" aria-hidden>
        <span className="h-px flex-1 bg-stone-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-stone-400">{dividerText ?? a.orWithEmail}</span>
        <span className="h-px flex-1 bg-stone-200" />
      </div>
    </div>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden /> <span>{text}</span>
    </p>
  );
}
