import { useProgress } from '../hooks/useProgress';

export function KnowledgeProfile() {
  const progress = useProgress();
  const knowledge = progress?.knowledge;
  if (!knowledge) return null;
  return (
    <section className="cmc-knowledge-profile" aria-label="Learning profile">
      <h2>Flight log</h2>
      <dl>
        <div><dt>Knowledge Energy</dt><dd>{knowledge.energy.toLocaleString()}</dd></div>
        <div><dt>Intelligence Score</dt><dd>{knowledge.intelligence.toLocaleString()}</dd></div>
        <div><dt>Neural Rank</dt><dd>{knowledge.rank}</dd></div>
        <div><dt>Discovery Level</dt><dd>{knowledge.discovery} explored</dd></div>
      </dl>
      <p><a href="#event-horizon">Event Horizon</a> · {progress?.horizon.crossings.length ?? 0} / 3 crossings</p>
      <p>Check in daily, explore new pages, and finish activities. Intelligence Score counts completions, not ability. Progress stays on this browser and does not grant account permissions.</p>
    </section>
  );
}
