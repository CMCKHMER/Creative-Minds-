// ProgressRail — the gamification surface for the home page.
//
// Shows momentum from what this device actually did (see lib/progress.ts):
// level + Energy bar, streak, achievement shelf, and a five-stop learning journey
// that fills in as real pages get opened.
//
// Honesty rules that shape the UI:
//   · it never says "continue where you left off" unless something was left;
//   · an empty state teaches instead of showing three grey boxes — the first
//     visit is the one that decides whether the visitor comes back;
//   · numbers are shown as-is; nothing is rounded up to look busier.
//
// Renders nothing at all when there is no progress context (static previews,
// tests) rather than inventing a fake record.
import { useMemo } from 'react';
import {
  BookOpen, Compass, Flame, Rocket, Sparkles, Trophy,
} from 'lucide-react';
import { useProgress } from '../hooks/useProgress';
import { usePointerGlow } from '../hooks/usePointerGlow';
import { findPage, PAGE_GROUPS, type SitePage } from '../lib/sitePages';
import type { Achievement } from '../lib/progress';

const ICONS = { sparkles: Sparkles, compass: Compass, flame: Flame, rocket: Rocket, trophy: Trophy, book: BookOpen };

/**
 * The journey: five stops a learner can actually reach, in the order that
 * makes sense pedagogically. Each is satisfied by opening real pages, so the
 * map can never point at something that does not exist.
 */
const JOURNEY: readonly { id: string; label: string; pages: string[] }[] = [
  { id: 'look', label: 'Look around', pages: ['features', 'toolkit', 'whats-live'] },
  { id: 'try', label: 'Try a game', pages: ['games', 'brain-lounge'] },
  { id: 'test', label: 'Sit a mock', pages: ['toefl-ibt-mock', 'toefl-mini-test'] },
  { id: 'read', label: 'Open a book', pages: ['library', 'resources'] },
  { id: 'class', label: 'Set up a class', pages: ['teacher-tools', 'lms-workspace', 'live-results'] },
];

interface ProgressRailProps {
  onOpenPage: (id: string) => void;
}

export function ProgressRail({ onOpenPage }: ProgressRailProps) {
  const progress = useProgress();
  // One delegated listener for the whole rail: the spotlight follows the
  // pointer across the journey stops and the card behind them.
  const railRef = usePointerGlow<HTMLElement>('.cmc-rail');

  const stops = useMemo(() => {
    const seen = new Set(progress?.state.seen ?? []);
    return JOURNEY.map((stop) => ({
      ...stop,
      done: stop.pages.some((p) => seen.has(p)),
    }));
  }, [progress]);

  if (!progress) return null;

  const doneCount = stops.filter((s) => s.done).length;
  const nextStop = stops.find((s) => !s.done);
  const nextPage: SitePage | undefined = nextStop ? findPage(nextStop.pages[0]) : undefined;
  const shelf: Achievement[] = progress.earned;
  const isFresh = progress.state.seen.length === 0;

  return (
    <section ref={railRef} className="cmc-rail cmc-glow" aria-labelledby="cmc-rail-title">
      <div className="cmc-rail__head">
        <div>
          <p className="cmc-rail__kicker">Your journey</p>
          <h2 id="cmc-rail-title" className="cmc-rail__title">
            {isFresh ? 'Start anywhere. It all counts.' : `Level ${progress.level.level} · ${progress.level.title}`}
          </h2>
        </div>
        {!isFresh && (
          <div className="cmc-rail__chips">
            <span className="cmc-rail__chip" title="Consecutive days visiting">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <strong>{progress.streak}</strong> day{progress.streak === 1 ? '' : 's'}
            </span>
            <span className="cmc-rail__chip" title="Experience points earned on this device">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <strong>{progress.state.xp}</strong> Energy
            </span>
          </div>
        )}
      </div>

      {/* Level bar — always shown, so the very first visit already has a
          "there is a next step" signal rather than a blank state. */}
      <div className="cmc-rail__bar" role="progressbar"
        aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(progress.level.progress * 100)}
        aria-label={`Progress to level ${progress.level.level + 1}`}>
        <span className="cmc-rail__bar-fill" style={{ transform: `scaleX(${progress.level.progress})` }} />
      </div>
      <p className="cmc-rail__bar-note">
        {Number.isFinite(progress.level.ceiling)
          ? <>{progress.level.ceiling - progress.state.xp} Energy to level {progress.level.level + 1}</>
          : <>Top level reached — keep exploring for the fun of it.</>}
        {progress.lastGain > 0 && <span className="cmc-rail__gain">+{progress.lastGain} Energy</span>}
      </p>

      {/* The journey map */}
      <ol className="cmc-rail__track">
        {stops.map((stop, i) => (
          <li key={stop.id} className={`cmc-rail__stop ${stop.done ? 'is-done' : ''}`}>
            <span className="cmc-rail__node" aria-hidden="true">{i + 1}</span>
            <span className="cmc-rail__label">{stop.label}</span>
            <span className="cmc-rail__sr">{stop.done ? 'done' : 'not started'}</span>
          </li>
        ))}
      </ol>

      <div className="cmc-rail__foot">
        {nextPage ? (
          <button type="button" className="cmc-btn-ghost cmc-rail__next" onClick={() => onOpenPage(nextPage.id)}>
            Next: {nextStop?.label}
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <p className="cmc-rail__done">Every stop visited — you have seen the whole build.</p>
        )}

        <div className="cmc-rail__shelf" aria-label="Achievements">
          {shelf.length === 0 && (
            <p className="cmc-rail__shelf-empty">
              Badges land here as you explore.
            </p>
          )}
          {shelf.map((a) => {
            const Icon = ICONS[a.icon] ?? Sparkles;
            return (
              <span key={a.id} className="cmc-rail__badge" title={`${a.title} — ${a.hint}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="cmc-rail__sr">{a.title}</span>
              </span>
            );
          })}
          {shelf.length > 0 && (
            <span className="cmc-rail__shelf-count">{shelf.length}/{7}</span>
          )}
        </div>
      </div>

      {/* A gentle nudge toward the one unopened group, not a wall of links. */}
      {doneCount < stops.length && (
        <p className="cmc-rail__hint">
          {doneCount === 0
            ? `There are ${PAGE_GROUPS.length} areas — start with anything that looks interesting.`
            : `${doneCount} of ${stops.length} stops visited.`}
        </p>
      )}
    </section>
  );
}
