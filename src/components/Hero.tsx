import { useRef, type PointerEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, FileText, Play } from 'lucide-react';
import { useCountUp } from '../hooks/useReveal';
import { useMagneticTilt } from '../hooks/useMagneticTilt';
import { HeroSceneV2 } from './HeroSceneV2';
import { useTitleParticles } from '../hooks/useTitleParticles';
import { smallTitleSpacing } from '../lib/titleParticlesMath';

interface HeroProps {
  onExploreTools: () => void;
  onOpenStudentDemo: () => void;
  onOpenTeacherPass: () => void;
  /**
   * The two bookshelf shelves. The first opens the Reading room (#library).
   * Interactive books are still being made, so that button opens the
   * "opening soon" panel instead of a dead link — see BookshelfComingSoonModal.
   */
  onOpenPdfLibrary: () => void;
  onOpenInteractiveBooks: () => void;
  /**
   * Optional side panel rendered on the right side of the hero on lg+
   * screens (mobile/tablet stacks it below the text). Used to host the
   * daily news side panel.
   */
  sidePanel?: ReactNode;
}

/** Inline animated stat number — counts up from 0 to `target` when scrolled into view. */
function AnimatedStat({ target, suffix = '', className = '' }: { target: number; suffix?: string; className?: string }) {
  const { ref, value } = useCountUp<HTMLSpanElement>(target, { duration: 1200 });
  return <span ref={ref} className={className}>{value}{suffix}</span>;
}

export const Hero = ({
  onExploreTools,
  onOpenStudentDemo,
  onOpenTeacherPass,
  onOpenPdfLibrary,
  onOpenInteractiveBooks,
  sidePanel,
}: HeroProps) => {
  const heroRef = useRef<HTMLElement>(null);
  // One hero CTA only — the tilt is a highlight, not a texture.
  const primaryCtaRef = useMagneticTilt<HTMLButtonElement>();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleCanvasRef = useRef<HTMLCanvasElement>(null);
  // The title drawn as particles (three.js). The <h1> below stays the real
  // text; the effect is fetched only when the browser is idle and only where
  // it is welcome — see useTitleParticles.
  const titleParticles = useTitleParticles({ section: heroRef, title: titleRef, canvas: titleCanvasRef, spacing: smallTitleSpacing });

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    event.currentTarget.style.setProperty('--cmc-photo-x', `${(-x * 12).toFixed(2)}px`);
    event.currentTarget.style.setProperty('--cmc-photo-y', `${(-y * 9).toFixed(2)}px`);
    event.currentTarget.style.setProperty('--cmc-echo-x', `${(7 + x * 4).toFixed(2)}px`);
    event.currentTarget.style.setProperty('--cmc-echo-y', `${(7 + y * 4).toFixed(2)}px`);
  };

  const resetPointer = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--cmc-photo-x', '0px');
    event.currentTarget.style.setProperty('--cmc-photo-y', '0px');
    event.currentTarget.style.setProperty('--cmc-echo-x', '7px');
    event.currentTarget.style.setProperty('--cmc-echo-y', '7px');
  };

  return (
      <section
        id="top"
        ref={heroRef}
        className="cmc-hero relative isolate overflow-hidden"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
      >
        {/* The scene: soft studio backdrop with glass spheres (one picture per
            theme, set in glass.css so only the one in use is downloaded) and a
            few glass discs drawn in CSS that drift over it. */}
        <div className="cmc-hero-art" aria-hidden="true">
          <div className="cmc-hero-art-img" />
          <span className="cmc-hero-disc cmc-hero-disc--a" />
          <span className="cmc-hero-disc cmc-hero-disc--b" />
          <span className="cmc-hero-disc cmc-hero-disc--c" />
          {/* Depth stage: five plates at different depths that swing against
              the pointer, plus the cursor light rig. Sits in front of the
              photo and behind the frosted pane (z −2). Motion is off on touch
              and under reduced motion — see HeroSceneV2. */}
          <HeroSceneV2 />
        </div>
        {/* The frosted pane the title and the buttons sit on. */}
        <div className="cmc-hero-pane" aria-hidden="true" />

        <div className="cmc-hero-content relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className={sidePanel ? 'grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start' : ''}>
            <div className="max-w-[780px]">
            <div className="cmc-hero-enter cmc-hero-eyebrow mb-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.28em] text-cyan-200/90 sm:mb-8">
              <span className="h-px w-9 bg-cyan-300/80" aria-hidden="true" />
              Creative Minds Network
            </div>

              <h1
                ref={titleRef}
                className={`cmc-title${titleParticles ? ' cmc-title-as-particles' : ''}`}
                aria-label="Everything a teacher needs in one place."
              >
                <span className="cmc-title-row cmc-title-row-first">
                  <span className="cmc-title-outline" aria-hidden="true">EVERYTHING A TEACHER</span>
                  <span className="cmc-title-solid">EVERYTHING A TEACHER</span>
                </span>
                <span className="cmc-title-row cmc-title-row-second">
                  <span className="cmc-title-outline" aria-hidden="true">NEEDS IN ONE PLACE.</span>
                  <span className="cmc-title-solid">NEEDS IN ONE PLACE.</span>
                </span>
              </h1>

              <div className="cmc-hero-enter cmc-hero-after-title mt-8 sm:mt-10">
                <p className="font-[var(--font-display)] text-xl font-medium tracking-tight text-white sm:text-2xl lg:text-[1.75rem]">
                  Resources, games, and <span className="text-cyan-200">TOEFL practice</span> for the modern classroom.
                </p>
                <p className="mt-4 max-w-[550px] text-sm leading-[1.8] text-slate-200/90 sm:text-base">
                  From full TOEFL iBT mock tests to learning games and ready-to-use assignment packs — built for teachers, free for classrooms.
                </p>
              </div>

              {/* Stats row */}
              <div className="cmc-hero-enter cmc-hero-stats mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-300/90 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <AnimatedStat target={8} className="text-base font-bold text-cyan-300" /> learning games
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-base font-bold text-violet-300">4-section</span> TOEFL mock
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <AnimatedStat target={15} className="text-base font-bold text-teal-300" /> assessment packs
                </span>
              </div>

              <div className="cmc-hero-enter cmc-hero-actions mt-8 flex flex-wrap items-center gap-3 sm:mt-10">
                {/* The one and only magnetic-tilt button on the page: a fixed
                    max of 8°, hover-capable pointers only (see useMagneticTilt). */}
                <button ref={primaryCtaRef} type="button" onClick={onExploreTools} className="cmc-btn-primary cmc-tilt group">
                  Explore teacher tools
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
                <button type="button" onClick={onOpenTeacherPass} className="cmc-btn-ghost group">
                  Create a teacher account
                  <ArrowRight className="h-4 w-4 text-cyan-200 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </button>
              </div>

              {/* The bookshelf — two products in progress. They render as full
                  buttons so the hero's final layout is settled now, and each
                  opens the "opening soon" panel rather than a dead link.
                  Styled by .cmc-hero-shelf (iridescent.css): the same glass
                  pill as the button above, one size down, readable in both
                  themes — pale amber/cyan utility text vanished on the light
                  hero. */}
              <div className="cmc-hero-enter cmc-hero-shelves">
                <button type="button" onClick={onOpenPdfLibrary} className="cmc-hero-shelf" data-shelf="pdf">
                  <FileText className="cmc-hero-shelf-icon" aria-hidden="true" />
                  Reading room
                </button>
                <button type="button" onClick={onOpenInteractiveBooks} className="cmc-hero-shelf" data-shelf="books">
                  <BookOpen className="cmc-hero-shelf-icon" aria-hidden="true" />
                  Interactive books
                  <span className="cmc-hero-shelf-soon">
                    Soon
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenStudentDemo}
                className="cmc-hero-enter cmc-hero-demo mt-6 inline-flex items-center gap-2 text-xs font-medium text-slate-200/80 transition-colors hover:text-white"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-white/10 transition-colors group-hover:bg-white/20">
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                </span>
                Or take a look at the student experience
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {/* RIGHT: side panel (news) — only on lg+ screens, nudged down so it
                aligns with the H1 (after the eyebrow) instead of butting against
                the very top of the hero. */}
            {sidePanel && (
              <div className="cmc-hero-enter hidden lg:mt-12 lg:block lg:pt-2">
                {sidePanel}
              </div>
            )}
          </div>
        </div>

        {/* Lower edge of the scene: a large thin numeral and one line about
            the site, as on a magazine spread. */}
        <div className="cmc-hero-foot">
          <span className="cmc-hero-num" aria-hidden="true">01</span>
          <p className="cmc-hero-caption"><strong>CMC</strong> is where teachers find tests, games and ready lessons — and the whole classroom is the canvas</p>
        </div>

        {/* Dots on the right edge: this screen and the section sphere below
            it (src/components/SectionDirectory.tsx). */}
        <nav className="cmc-hero-dots" aria-label="On this page">
          <a href="#top" aria-current="true" title="Top"><span className="sr-only">Top</span></a>
          <a href="#sections" title="All pages"><span className="sr-only">All pages</span></a>
        </nav>

        {/* The title's particles are drawn here (src/lib/titleParticles.ts). */}
        <canvas ref={titleCanvasRef} className="cmc-title-canvas" aria-hidden="true" />
      </section>
  );
};
