import { BrainCircuit, BookOpen, Command, GraduationCap, UserRound } from 'lucide-react';

/** Primary site topology shown inside the holographic sphere environment. */
export function SphereCoreMap({ onOpenSearch }: { onOpenSearch: () => void }) {
  return (
    <section className="cmc-core-map" aria-labelledby="cmc-core-map-title">
      <div className="cmc-core-map__heading">
        <p className="cmc-core-map__eyebrow">Creative Minds Network · system map</p>
        <h2 id="cmc-core-map-title">One learning network. <span>Five connected layers.</span></h2>
        <p>Choose a pathway below, or rotate the sphere behind this panel to explore every destination.</p>
      </div>

      <div className="cmc-core-map__diagram" aria-label="AI connects teacher, core, student, and content pathways">
        <svg className="cmc-core-map__links" viewBox="0 0 900 430" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="cmc-core-link-gradient" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#00e5ff" />
              <stop offset="0.52" stopColor="#3d8bff" />
              <stop offset="1" stopColor="#9b5cff" />
            </linearGradient>
            <linearGradient id="cmc-core-content-gradient" x1="0" x2="1">
              <stop offset="0" stopColor="#9b5cff" />
              <stop offset="1" stopColor="#ffb547" />
            </linearGradient>
          </defs>
          <path d="M450 68 C370 110 245 125 150 185 M450 68 L450 185 M450 68 C530 110 655 125 750 185" />
          <path className="cmc-core-map__links-content" d="M150 247 C225 300 330 335 450 365 M450 247 L450 365 M750 247 C675 300 570 335 450 365" />
          <circle cx="450" cy="78" r="4" />
          <circle cx="450" cy="365" r="4" />
        </svg>

        <a className="cmc-core-node cmc-core-node--ai" href="#interactive-demo" aria-label="Open AI and interactive tools">
          <span className="cmc-core-node__icon"><BrainCircuit aria-hidden="true" /></span>
          <span className="cmc-core-node__title">AI</span>
          <span className="cmc-core-node__caption">Intelligence layer</span>
        </a>

        <div className="cmc-core-map__pathways">
          <a className="cmc-core-node cmc-core-node--teacher" href="#teacher-tools" aria-label="Open teacher tools">
            <span className="cmc-core-node__icon"><GraduationCap aria-hidden="true" /></span>
            <span className="cmc-core-node__title">Teacher</span>
            <span className="cmc-core-node__caption">Plan · teach · assess</span>
          </a>

          <button className="cmc-core-node cmc-core-node--core" type="button" onClick={onOpenSearch} aria-label="Open the CMC Core command search">
            <span className="cmc-core-node__icon"><Command aria-hidden="true" /></span>
            <span className="cmc-core-node__title">CORE</span>
            <span className="cmc-core-node__caption">CMC network hub</span>
          </button>

          <a className="cmc-core-node cmc-core-node--student" href="#games" aria-label="Open student learning games">
            <span className="cmc-core-node__icon"><UserRound aria-hidden="true" /></span>
            <span className="cmc-core-node__title">Student</span>
            <span className="cmc-core-node__caption">Learn · practise · grow</span>
          </a>
        </div>

        <a className="cmc-core-node cmc-core-node--content" href="#resources" aria-label="Open classroom content and resources">
          <span className="cmc-core-node__icon"><BookOpen aria-hidden="true" /></span>
          <span className="cmc-core-node__title">Content</span>
          <span className="cmc-core-node__caption">Lessons · books · resources</span>
        </a>
      </div>
    </section>
  );
}
