import type { Locale } from '@ayvago/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PrivacyContent } from '@/components/legal/privacy-content';
import { PRIVACY_CONTACT } from '@/lib/ads/config';
import { localizedAlternates } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale }> };

/** Bump when the text changes in substance. */
const UPDATED = new Date('2026-12-09T00:00:00Z');

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/privacy'),
  };
}

/**
 * Privacy and cookies (Phase 3, slice 3.1): what the platform stores, the storage it uses, how ads
 * and consent work, and the reader's rights: the GDPR on the English page, KVKK on the Turkish one.
 * Laid out as the shared legal page (slice 5.61); the sections and anchors are in
 * `lib/legal/sections.ts` (Meta's data-deletion URL points to `#delete-data`, the footer to `#ads`).
 */
export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PrivacyContent updated={UPDATED} contact={PRIVACY_CONTACT} />;
}
