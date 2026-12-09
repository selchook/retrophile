'use client';

import type { MouseEvent, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { openConsentSettings } from '@/lib/consent/store';

/**
 * "Cookie preferences" (slice 3.6): opens the consent banner with its settings, so a choice is
 * withdrawn as easily as it was given. Without JavaScript, or with a modifier key, it is a plain
 * link to the privacy page's choice (`/privacy#ads`).
 */
export function CookiePreferencesLink({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    openConsentSettings();
  }

  return (
    <Link
      href="/privacy#ads"
      prefetch={false}
      className={className}
      onClick={onClick}
      data-testid="cookie-preferences"
    >
      {children}
    </Link>
  );
}
