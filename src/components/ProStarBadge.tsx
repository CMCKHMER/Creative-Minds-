import { useId } from 'react';
import { resolveAiEntitlement } from '../lib/entitlements';
import './pro-star-badge.css';

/**
 * Shiny gold-star "PRO" badge for the profile card. Shows only for Pro
 * accounts — today that is the site owner (see lib/entitlements.ts); paid
 * Pro subscribers will see it automatically once granted. The star is a
 * small SVG with gold gradient facets for a 3D bevel, twinkling beside a
 * sparkle while a shine sweep crosses the pill (see pro-star-badge.css;
 * respects prefers-reduced-motion).
 */
export function ProStarBadge({
  uid,
  isAdmin,
}: {
  /** Signed-in account uid (session.localId), if any. */
  uid?: string | null;
  /** True when the session resolved as site admin. */
  isAdmin?: boolean;
}) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { allowed } = resolveAiEntitlement({ uid, isAdmin });
  if (!allowed) return null;

  const gradId = `cmc-pro-gold-${rawId}`;

  return (
    <span className="cmc-pro-badge" role="img" aria-label="Pro account" title="Creative Minds Pro">
      <svg
        className="cmc-pro-star"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0.7" y2="1">
            <stop offset="0%" stopColor="#ffecb0" />
            <stop offset="45%" stopColor="#f6c453" />
            <stop offset="100%" stopColor="#c77f0a" />
          </linearGradient>
        </defs>
        <polygon
          points="12,2 14.9,8.6 22,9.3 16.7,14.2 18.2,21.2 12,17.3 5.8,21.2 7.3,14.2 2,9.3 9.1,8.6"
          fill={`url(#${gradId})`}
          stroke="#92500e"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        {/* bevel facets: lit top-left, shaded bottom-right */}
        <polygon points="12,2 12,12 9.1,8.6" fill="#ffffff" opacity="0.38" />
        <polygon points="12,12 18.2,21.2 12,17.3" fill="#7c4a03" opacity="0.22" />
        <circle cx="10" cy="7" r="1.3" fill="#ffffff" opacity="0.85" />
      </svg>
      <span>Pro</span>
      <svg
        className="cmc-pro-spark"
        width="9"
        height="9"
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M8 0 L9.9 6.1 L16 8 L9.9 9.9 L8 16 L6.1 9.9 L0 8 L6.1 6.1 Z" fill="#fff7cc" />
      </svg>
    </span>
  );
}
