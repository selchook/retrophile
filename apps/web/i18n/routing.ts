import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@ayvago/shared';
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // Every page lives under /en or /tr so each language has its own indexable URL.
  localePrefix: 'always',
  // No hreflang `Link` header from the middleware (slice 5.73): its x-default named the
  // locale-less URL, which only redirects, while the pages' <head> and the sitemap name the English
  // page. One set of alternates, in the HTML and the sitemap, is enough for search engines.
  alternateLinks: false,
});
