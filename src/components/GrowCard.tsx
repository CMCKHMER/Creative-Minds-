// GrowCard — an expandable content card.
//
// The home page's section cards are the right level of detail for scanning,
// but a curious visitor wants one more step without leaving the page. This is
// that step: a card that grows open in place, revealing the concrete detail
// behind the summary.
//
// Deliberately not a modal. A modal would cost a focus trap, a scroll lock
// and a backdrop for what is really just "tell me more" — and on a phone the
// inline reveal keeps the card under the thumb that opened it.
//
// The disclosure pattern is the real one: a native <button> with
// aria-expanded and aria-controls, and the panel is in the DOM (not
// aria-hidden) so screen readers can reach it as soon as it opens.
import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';

interface GrowCardProps {
  /** Small kicker above the title. */
  eyebrow?: string;
  title: string;
  /** One-line summary, always visible. */
  summary: string;
  /** The detail revealed on open. */
  detail: ReactNode;
  /** Text on the toggle — defaults to "Show the detail". */
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
  /** Renders the card in the gold-trimmed emphasis style. */
  featured?: boolean;
}

export function GrowCard({
  eyebrow,
  title,
  summary,
  detail,
  moreLabel = 'Show the detail',
  lessLabel = 'Close',
  className = '',
  featured = false,
}: GrowCardProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { ref, inView } = useReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={`cmc-grow-card cmc-glow cmc-reveal ${inView ? 'cmc-reveal--in' : ''} ${
        open ? 'is-open' : ''
      } ${featured ? 'is-featured' : ''} ${className}`.trim()}
    >
      {eyebrow && <p className="cmc-grow-card__eyebrow">{eyebrow}</p>}
      <h3 className="cmc-grow-card__title">{title}</h3>
      <p className="cmc-grow-card__summary">{summary}</p>

      <button
        type="button"
        className="cmc-grow-card__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{open ? lessLabel : moreLabel}</span>
        <ChevronDown className="cmc-grow-card__chevron h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div id={panelId} className="cmc-grow-card__panel" hidden={!open}>
        {detail}
      </div>
    </div>
  );
}
