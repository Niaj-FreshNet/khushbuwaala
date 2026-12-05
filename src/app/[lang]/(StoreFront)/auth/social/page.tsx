import type { Metadata } from 'next';
import { pageLang } from '@/i18n/server';
import SocialCallback from './SocialCallback';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageLang(params);
  return { title: t.auth.signInTitle, robots: { index: false, follow: false } };
}

export default function SocialSignInPage() {
  return <SocialCallback />;
}
