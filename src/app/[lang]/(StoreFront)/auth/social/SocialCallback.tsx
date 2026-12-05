'use client';

// Where Google / Facebook sign-in lands. The server put a one-time ticket in the # part of the
// address; swap it for the usual sign-in pass, store it the way the login form does, and go back
// to where the customer started.
import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { jwtDecode } from 'jwt-decode';
import Cookies from 'js-cookie';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import Link, { useLocaleRouter as useRouter, useT } from '@/i18n/client';
import AuthLayout from '@/components/Layout/AuthLayout/AuthLayout';
import { setUser } from '@/redux/store/features/auth/authSlice';
import type { TUser } from '@/types/auth.types';

type Answer = {
  success?: boolean;
  message?: string;
  data?: { accessToken?: string; isNew?: boolean; needsPhone?: boolean };
};

const safePath = (raw: string | null) =>
  raw && raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\') ? raw : '/my-account';

export default function SocialCallback() {
  const a = useT().auth;
  const router = useRouter();
  const dispatch = useDispatch();
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const ticket = hash.get('ticket');
    const redirect = safePath(hash.get('redirect'));
    // Remove the ticket from the address bar and history straight away.
    window.history.replaceState(null, '', window.location.pathname);

    if (!ticket) {
      setError(a.socialErrors.expired);
      return;
    }

    (async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/oauth/exchange`, {
          method: 'POST',
          credentials: 'include', // the long-lived sign-in cookie
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticket }),
        });
        const json: Answer = await res.json().catch(() => ({}));
        const accessToken = json?.data?.accessToken;
        if (!res.ok || !accessToken) {
          // the server's reason is English only; say it in the page's language
          setError(res.status === 401 ? a.socialErrors.expired : a.socialErrors.failed);
          return;
        }

        const decoded = jwtDecode<TUser>(accessToken);
        // Accounts made with Facebook without an email carry a stand-in address: never show it.
        if (decoded.email?.endsWith('.invalid')) decoded.email = '';
        localStorage.setItem('accessToken', accessToken);
        Cookies.set('accessToken', accessToken);
        dispatch(setUser({ user: decoded, accessToken }));

        toast.success(json.data?.isNew ? a.socialWelcome : a.socialWelcomeBack);
        if (json.data?.needsPhone) toast.message(a.socialAddPhone, { duration: 7000 });

        router.refresh();
        router.replace(redirect);
      } catch {
        setError(a.socialErrors.failed);
      }
    })();
  }, [a, dispatch, router]);

  return (
    <AuthLayout title={a.signInTitle}>
      {error ? (
        <div className="space-y-4 text-center">
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
          <Link href="/login" className="inline-flex h-11 items-center rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white">
            {a.socialTryAgain}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-10 text-stone-600">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-700" aria-hidden />
          <p className="text-sm">{a.socialSigningIn}</p>
        </div>
      )}
    </AuthLayout>
  );
}
