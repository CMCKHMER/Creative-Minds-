import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import {
  Activity, ArrowLeft, ArrowUpRight, BellRing, BookOpen, Boxes, CalendarDays,
  ClipboardCheck, FileText, GraduationCap, LineChart, Megaphone, PenTool,
  Plus, ScanLine, Sparkles, Users, WandSparkles,
} from 'lucide-react';

type CommandModule = {
  label: string;
  route: string;
  x: number;
  y: number;
  Icon: typeof Activity;
};

const commandModules: CommandModule[] = [
  { label: 'AI Lesson Studio', route: 'lms-workspace', x: 50, y: 4, Icon: WandSparkles },
  { label: 'Assessment Center', route: 'toefl-junior-assessments', x: 76, y: 10, Icon: ClipboardCheck },
  { label: 'Student Intelligence', route: 'live-results', x: 91, y: 29, Icon: Users },
  { label: 'Curriculum Planner', route: 'toefl-itp-planner', x: 92, y: 68, Icon: CalendarDays },
  { label: 'Resource Vault', route: 'resources', x: 75, y: 90, Icon: Boxes },
  { label: 'Worksheet Factory', route: 'interactive-demo', x: 50, y: 96, Icon: FileText },
  { label: 'Gradebook', route: 'live-results', x: 25, y: 90, Icon: LineChart },
  { label: 'Attendance', route: 'daily-assessment', x: 8, y: 68, Icon: ScanLine },
  { label: 'Analytics Engine', route: 'live-results', x: 9, y: 29, Icon: Activity },
  { label: 'Parent Communication', route: 'teacher-tools', x: 24, y: 10, Icon: Megaphone },
];

const quickActions = [
  { label: 'Create lesson', route: 'lms-workspace', Icon: PenTool },
  { label: 'Generate quiz', route: 'interactive-demo', Icon: Sparkles },
  { label: 'Build worksheet', route: 'interactive-demo', Icon: FileText },
  { label: 'Create exam', route: 'toefl-ibt-mock', Icon: ClipboardCheck },
  { label: 'Reading activities', route: 'library', Icon: BookOpen },
  { label: 'ESL Studio', route: 'teacher-tools', Icon: GraduationCap },
];

const dailyLinks = [
  { label: "Today's classes", detail: 'Open the live roster', route: 'live-results', Icon: CalendarDays },
  { label: 'Assignments due', detail: 'Review the planner', route: 'toefl-itp-planner', Icon: ClipboardCheck },
  { label: 'Student alerts', detail: 'Check learner activity', route: 'live-results', Icon: BellRing },
  { label: 'Pending reviews', detail: 'Open assessment records', route: 'daily-assessment', Icon: Activity },
];

const accessLinks = [
  { label: 'Lessons', route: 'lms-workspace' },
  { label: 'Assessments', route: 'toefl-junior-assessments' },
  { label: 'Analytics', route: 'live-results' },
  { label: 'Resources', route: 'resources' },
  { label: 'Students', route: 'kid-grades' },
  { label: 'AI Tools', route: 'interactive-demo' },
];

function setCardTilt(event: ReactPointerEvent<HTMLAnchorElement>, reset = false) {
  const card = event.currentTarget;
  if (reset || event.pointerType !== 'mouse') {
    card.style.setProperty('--tcc-tilt-x', '0deg');
    card.style.setProperty('--tcc-tilt-y', '0deg');
    return;
  }
  const bounds = card.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  card.style.setProperty('--tcc-tilt-x', `${((0.5 - y) * 5).toFixed(2)}deg`);
  card.style.setProperty('--tcc-tilt-y', `${((x - 0.5) * 5).toFixed(2)}deg`);
}

export function TeacherCommandCenter() {
  return (
    <div className="cmc-teacher-command">
      <a className="tcc-return" href="#sections"><ArrowLeft aria-hidden="true" /> Back to CMC Network Hub</a>

      <header className="tcc-hero">
        <span className="tcc-eyebrow"><i aria-hidden="true" /> CREATIVE MINDS CAMBODIA · CENTRAL OPERATIONS</span>
        <div className="tcc-hero-orb" aria-hidden="true">
          <span className="tcc-hero-orb__wire tcc-hero-orb__wire--a" />
          <span className="tcc-hero-orb__wire tcc-hero-orb__wire--b" />
          <span className="tcc-hero-orb__wire tcc-hero-orb__wire--c" />
          <span className="tcc-hero-orb__core">CMC</span>
          <i className="tcc-hero-orb__signal tcc-hero-orb__signal--one" />
          <i className="tcc-hero-orb__signal tcc-hero-orb__signal--two" />
        </div>
        <p className="tcc-brandline">CMC <span>NETWORK INTELLIGENCE CORE</span></p>
        <h1><span>TEACHER</span><span>COMMAND CENTER</span></h1>
        <p className="tcc-subtitle">The Intelligence Core Behind Every Classroom</p>
        <p className="tcc-mantra">Plan. Teach. Assess. Analyze. Create.</p>
      </header>

      <section className="tcc-console" aria-label="Teacher command center">
        <aside className="tcc-rail tcc-rail--actions" aria-labelledby="tcc-actions-title">
          <div className="tcc-rail-heading">
            <span className="tcc-index">01 / COMMANDS</span>
            <h2 id="tcc-actions-title">Quick Generate</h2>
          </div>
          <div className="tcc-action-list">
            {quickActions.map(({ label, route, Icon }) => (
              <a
                key={label}
                href={`#${route}`}
                className="tcc-action"
                onPointerMove={(event) => setCardTilt(event)}
                onPointerLeave={(event) => setCardTilt(event, true)}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            ))}
          </div>
          <a href="#interactive-demo" className="tcc-generate"><Plus aria-hidden="true" /> Open creation studio</a>
        </aside>

        <div className="tcc-hub" aria-label="Connected education modules">
          <div className="tcc-hub-heading">
            <span className="tcc-index">02 / NEURAL WORKSPACE</span>
            <span className="tcc-live"><i aria-hidden="true" /> NETWORK ONLINE</span>
          </div>
          <div className="tcc-hub-stage">
            <svg className="tcc-links" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">
              {commandModules.map((module) => {
                const x = module.x * 10;
                const y = module.y * (680 / 100);
                const path = `M 500 340 Q ${(500 + x) / 2} ${(340 + y) / 2 - 24} ${x} ${y}`;
                return <path key={module.label} d={path} style={{ '--link-delay': `${(module.x % 5) * -0.45}s` } as CSSProperties} />;
              })}
              <circle className="tcc-links__hub" cx="500" cy="340" r="7" />
            </svg>
            <div className="tcc-hub-orb" aria-hidden="true">
              <span className="tcc-hub-orb__ring tcc-hub-orb__ring--one" />
              <span className="tcc-hub-orb__ring tcc-hub-orb__ring--two" />
              <span className="tcc-hub-orb__grid" />
              <span className="tcc-hub-orb__core"><Sparkles aria-hidden="true" /><b>CMC</b><small>AI CORE</small></span>
              <i className="tcc-orbit-dot tcc-orbit-dot--one" />
              <i className="tcc-orbit-dot tcc-orbit-dot--two" />
            </div>
            <div className="tcc-particles" aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <i
                  key={index}
                  className="tcc-particle"
                  style={{ '--particle-x': `${12 + ((index * 29) % 76)}%`, '--particle-y': `${17 + ((index * 37) % 66)}%`, '--particle-delay': `${index * -0.62}s` } as CSSProperties}
                />
              ))}
            </div>
            <div className="tcc-module-list">
              {commandModules.map(({ label, route, Icon, x, y }, index) => (
                <a
                  key={label}
                  href={`#${route}`}
                  className="tcc-module"
                  style={{ '--module-x': `${x}%`, '--module-y': `${y}%`, '--module-delay': `${index * -0.22}s` } as CSSProperties}
                  onPointerMove={(event) => setCardTilt(event)}
                  onPointerLeave={(event) => setCardTilt(event, true)}
                  aria-label={`${label} — open connected CMC workspace`}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </a>
              ))}
            </div>
          </div>
          <p className="tcc-hub-caption"><span /> TEN CONNECTED SYSTEMS <span /> ONE CLASSROOM INTELLIGENCE CORE</p>
        </div>

        <aside className="tcc-rail tcc-rail--daily" aria-labelledby="tcc-daily-title">
          <div className="tcc-rail-heading">
            <span className="tcc-index">03 / DAILY OPERATIONS</span>
            <h2 id="tcc-daily-title">Your command feed</h2>
          </div>
          <div className="tcc-daily-list">
            {dailyLinks.map(({ label, detail, route, Icon }, index) => (
              <a
                key={label}
                href={`#${route}`}
                className="tcc-daily-item"
                onPointerMove={(event) => setCardTilt(event)}
                onPointerLeave={(event) => setCardTilt(event, true)}
              >
                <span className="tcc-daily-icon"><Icon aria-hidden="true" /></span>
                <span className="tcc-daily-copy"><b>{label}</b><small>{detail}</small></span>
                <span className="tcc-daily-number">0{index + 1}</span>
              </a>
            ))}
          </div>
          <a className="tcc-generate tcc-generate--wide" href="#interactive-demo"><Sparkles aria-hidden="true" /> Quick Generate</a>
          <p className="tcc-data-note">Live classroom records open in their connected CMC workspaces.</p>
        </aside>
      </section>

      <nav className="tcc-access" aria-label="Teacher command shortcuts">
        <span className="tcc-access__label">DIRECT ACCESS</span>
        {accessLinks.map(({ label, route }) => <a key={label} href={`#${route}`}>{label}<ArrowUpRight aria-hidden="true" /></a>)}
      </nav>

      <footer className="tcc-footer"><span className="tcc-footer__pin" /> CREATIVE MINDS CAMBODIA <i /> CENTRAL INTELLIGENCE NETWORK</footer>
    </div>
  );
}
