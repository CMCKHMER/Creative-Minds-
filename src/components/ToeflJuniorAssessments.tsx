import { Suspense, lazy, useMemo, useState } from 'react';
import { useSignedInSession } from '../hooks/useSignedInSession';
import { requestAuth } from '../lib/authPrompt';
import { hasActiveAccount } from '../lib/gameAccess';
import { ArrowDownToLine, ArrowRight, BookOpen, CheckCircle2, Headphones, Mic2, PenLine, Volume2 } from 'lucide-react';
import { TOEFL_JUNIOR_ASSESSMENTS, type JuniorAssessment, type JuniorAssessmentSkill } from '../data/toeflJuniorAssessments';

// The full assessment text and its print/PDF/audio preview are only needed once a
// teacher clicks "Open assessment", so keep them out of the landing-page chunk.
const AssignmentPreview = lazy(() =>
  import('./AssignmentPreview').then((m) => ({ default: m.AssignmentPreview })),
);

const skillTabs: Array<{ id: 'All' | JuniorAssessmentSkill; label: string; icon: typeof BookOpen }> = [
  { id: 'All', label: 'All skills', icon: CheckCircle2 },
  { id: 'Speaking', label: 'Speaking', icon: Mic2 },
  { id: 'Listening', label: 'Listening', icon: Headphones },
  { id: 'Writing', label: 'Writing', icon: PenLine },
];

function skillTone(skill: JuniorAssessmentSkill) {
  if (skill === 'Speaking') return 'cmc-assessment-skill--speaking';
  if (skill === 'Listening') return 'cmc-assessment-skill--listening';
  return 'cmc-assessment-skill--writing';
}

function questionCount(assessment: JuniorAssessment) {
  return assessment.assignment.sections.reduce((sum, section) => sum + section.questions.length, 0);
}

export function ToeflJuniorAssessments() {
  const [activeSkill, setActiveSkill] = useState<'All' | JuniorAssessmentSkill>('All');
  const [selectedAssessment, setSelectedAssessment] = useState<JuniorAssessment | null>(null);
  // ACCOUNT RULE: opening an assessment (and therefore its preview, print and
  // download actions) needs a signed-in CMC account.
  const session = useSignedInSession();
  const canOpen = hasActiveAccount(session);

  // Derived lists are recomputed only when the filter changes instead of on every render.
  const assessments = useMemo(
    () => TOEFL_JUNIOR_ASSESSMENTS.filter((item) => activeSkill === 'All' || item.skill === activeSkill),
    [activeSkill],
  );
  const skillCounts = useMemo(() => {
    const counts: Record<JuniorAssessmentSkill, string[]> = { Speaking: [], Listening: [], Writing: [] };
    TOEFL_JUNIOR_ASSESSMENTS.forEach((item) => counts[item.skill].push(item.id));
    return counts;
  }, []);
  const speakingCount = skillCounts.Speaking.length;
  const listeningCount = skillCounts.Listening.length;
  const writingCount = skillCounts.Writing.length;

  return (
    <section id="toefl-junior-assessments" className="cmc-section cmc-assessment-studio relative scroll-mt-24 py-16 sm:py-20 lg:py-24">
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <header className="cmc-assessment-holo-header relative py-5 sm:py-7">
          <div className="relative max-w-3xl">
            <span className="cmc-assessment-eyebrow inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.17em] uppercase"><BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> TOEFL Junior-style assessment studio</span>
            <h2 className="cmc-assessment-title mt-5 max-w-3xl font-[var(--font-display)] text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">Practice the voice, ear, and pen.</h2>
            <p className="cmc-assessment-intro mt-4 max-w-2xl text-sm leading-relaxed font-medium sm:text-base">Fifteen original classroom assessments: five speaking tasks, five listening sets, and five writing assignments. Each includes student prompts, teacher guidance, and a scoring rubric.</p>
            <div className="cmc-assessment-counts mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px]">
              <span><strong className="cmc-assessment-count cmc-assessment-count--speaking font-mono">{speakingCount}</strong> speaking assessments</span>
              <span><strong className="cmc-assessment-count cmc-assessment-count--listening font-mono">{listeningCount}</strong> listening assessments</span>
              <span><strong className="cmc-assessment-count cmc-assessment-count--writing font-mono">{writingCount}</strong> writing assessments</span>
            </div>
            <p className="cmc-assessment-disclaimer mt-5 max-w-2xl text-[10px] leading-relaxed">All sets are original TOEFL Junior-style practice materials, not official TOEFL forms or ETS-endorsed content. Every listening set now includes a full audio player — play / replay, voice choice, 0.85×–1.05× speed, live sentence tracking, and a hidden-until-needed transcript. Audio is synthesized on-device, not professionally recorded.</p>
          </div>
        </header>

        <div className="cmc-assessment-library-head mt-10 flex flex-col items-start justify-between gap-5 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="cmc-assessment-eyebrow text-[9px] font-bold tracking-[0.16em] uppercase">Assessment library</p>
            <h3 className="cmc-assessment-library-title mt-1.5 font-[var(--font-display)] text-2xl font-extrabold tracking-tight">Choose a skill to practice.</h3>
          </div>
          <div className="cmc-assessment-tabs flex max-w-full gap-3 overflow-x-auto" role="tablist" aria-label="Filter by assessment skill">
            {skillTabs.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={activeSkill === id} onClick={() => setActiveSkill(id)} className={`cmc-assessment-tab relative inline-flex shrink-0 items-center gap-2 px-2 py-2 text-[11px] font-bold transition sm:px-3 ${activeSkill === id ? 'is-active' : ''}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="cmc-assessment-grid mt-6 grid gap-x-7 gap-y-2 md:grid-cols-2 lg:grid-cols-3">
          {assessments.map((assessment) => (
            <article key={assessment.id} className="cmc-assessment-module group flex flex-col py-6">
              <div className="flex items-center justify-between gap-3">
                <span className={`cmc-assessment-skill inline-flex items-center gap-1.5 text-[9px] font-extrabold tracking-[0.12em] uppercase ${skillTone(assessment.skill)}`}>
                  {String(skillCounts[assessment.skill].indexOf(assessment.id) + 1).padStart(2, '0')} <span aria-hidden="true">/</span> {assessment.skill}
                </span>
                <span className="cmc-assessment-duration font-mono text-[10px] font-semibold">{assessment.assignment.duration}</span>
              </div>
              <h4 className="cmc-assessment-card-title mt-4 font-[var(--font-display)] text-lg leading-snug font-extrabold transition">{assessment.title}</h4>
              <p className="cmc-assessment-card-summary mt-2 flex-1 text-xs leading-relaxed font-medium">{assessment.summary}</p>
              <div className="cmc-assessment-meta mt-4 flex items-center gap-3 pt-3 text-[10px] font-semibold">
                <span>{questionCount(assessment)} prompts</span>
                <span aria-hidden="true">·</span>
                <span>Teacher key + rubric</span>
                {(assessment.skill === 'Speaking' || assessment.skill === 'Listening') && <span className="cmc-assessment-device inline-flex items-center gap-1"><Volume2 className="h-3 w-3" aria-hidden="true" /> Device voice</span>}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="cmc-assessment-grade text-[10px] font-semibold">{assessment.assignment.gradeBand}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!canOpen) {
                      requestAuth({
                        mode: 'sign-up',
                        contextPrompt: 'Sign up free to open TOEFL Junior assessments and print the student copies.',
                      });
                      return;
                    }
                    setSelectedAssessment(assessment);
                  }}
                  className="cmc-assessment-open group/button inline-flex items-center gap-2 px-3 py-2 text-[10px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                >
                  {canOpen ? 'Open assessment' : 'Sign up to open'}
                  <ArrowRight className="h-3 w-3 transition-transform group-hover/button:translate-x-0.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="cmc-assessment-note mt-8 flex items-start gap-3 py-4 text-[10px] leading-relaxed font-medium"><ArrowDownToLine className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><p>Open any set to preview its student copy and teacher guide separately. Listening transcripts appear only in the teacher key. Use Print / save PDF for a browser-generated paper copy.</p></div>
      </div>

      {selectedAssessment && (
        <Suspense fallback={null}>
          <AssignmentPreview assignment={selectedAssessment.assignment} onClose={() => setSelectedAssessment(null)} />
        </Suspense>
      )}
    </section>
  );
}