import { useSiteLangState } from '../lib/siteLanguage';

/**
 * Khmer language option for the main site — labelled like the Khmer
 * Archive's own toggle ("EN + ខ្មែរ"). Hidden on the TOEFL bi-weekly,
 * Kid and GEP/ISEC pages, which stay in English.
 */
export function LanguageToggle({ hidden = false }: { hidden?: boolean }) {
  const [lang, setLang] = useSiteLangState();
  if (hidden) return null;
  const km = lang === 'km';
  return (
    <button
      type="button"
      onClick={() => setLang(km ? 'en' : 'km')}
      aria-pressed={km}
      aria-label={km ? 'Switch language to English' : 'Switch language to Khmer (draft translation)'}
      title={km ? 'English' : 'ភាសាខ្មែរ (សេចក្ដីព្រាង)'}
      className="inline-flex h-9 items-center justify-center rounded-xl border border-amber-500/50 bg-amber-500/10 px-2.5 text-[11px] font-bold tracking-wide text-amber-500 transition hover:bg-amber-500/20 active:scale-95"
    >
      {km ? 'ខ្មែរ' : 'EN + ខ្មែរ'}
    </button>
  );
}
