import { useEffect } from 'react';
import {
  applySiteLanguage,
  LANG_EXCLUDED_PAGES,
  observeSiteLanguage,
  useSiteLangState,
} from '../lib/siteLanguage';

/**
 * Applies the Khmer dictionary to the live DOM (and keeps it applied as
 * React re-renders). On excluded pages (TOEFL bi-weekly, Kid, GEP/ISEC)
 * the page is restored to English and nothing is observed.
 */
export function SiteLanguageController({ pageId }: { pageId: string | null }) {
  const [lang] = useSiteLangState();
  const excluded = !!pageId && LANG_EXCLUDED_PAGES.has(pageId);
  useEffect(() => {
    applySiteLanguage(excluded ? 'en' : lang);
    if (excluded) return;
    return observeSiteLanguage(() => applySiteLanguage(lang));
  }, [lang, excluded]);
  return null;
}
