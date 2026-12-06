import { LEARNING_GAMES } from '../data/learningGames';
import { ALL_READER_WORKBOOKS } from '../data/readerWorkbooks';
import { TOEFL_JUNIOR_ASSESSMENTS } from '../data/toeflJuniorAssessments';
import type { CoreConfidence, CoreDecision, CoreEvidence } from './coreDecision';
import { findPage, KHMER_SUBJECT_PAGES } from './sitePages';

// Wording receives a reason and confidence, never the user's score or raw query.
declare global { interface Window { CMCCoreDialogue?: { explain: (reason: string, confidence: CoreConfidence) => string | undefined } } }
export function explainCoreDecision(decision: CoreDecision): string | undefined {
  if (decision.reason === 'no-evidence') return "I don't currently have a strong activity to recommend here. You can explore this world manually.";
  return typeof window === 'undefined' ? undefined : window.CMCCoreDialogue?.explain(decision.reason, decision.confidence);
}

function activityName(id: string) {
  if (id.startsWith('workbook:')) {
    const slug = id.slice('workbook:'.length);
    return ALL_READER_WORKBOOKS.find((wb) => wb.id === slug || wb.drillSlug === slug)?.title ?? 'a reader workbook';
  }
  if (id.startsWith('game:')) return LEARNING_GAMES.find((game) => `game:${game.id}` === id)?.title ?? 'a learning game';
  if (id === 'toefl-mini-test' || id === 'practice:mini-mock') return 'the TOEFL Mini Mock';
  const junior = TOEFL_JUNIOR_ASSESSMENTS.find((a) => a.id === id);
  if (junior) return junior.title;
  if (id.startsWith('toefl-')) return 'TOEFL practice';
  if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)) return KHMER_SUBJECT_PAGES[id].title;
  return 'a practice activity';
}

function evidenceSentence(evidence: CoreEvidence): string {
  switch (evidence.type) {
    case 'open-task': return `Your session shows that ${activityName(evidence.activity)} is still open.`;
    case 'attempt-with-misses': return `Your latest recorded attempt for ${activityName(evidence.activity)} included missed answers.`;
    case 'recent-completion': return `You recently completed ${activityName(evidence.activity)}.`;
    case 'repeated-completion': return `Your learning history records ${evidence.count} completions for ${activityName(evidence.activity)}.`;
    case 'catalog-match': return 'This is a catalog match for your request, not a judgment about your progress.';
    case 'route-selection': return 'You selected this destination. No recorded activity supported a more personal suggestion for it.';
    case 'clearance': return 'The current access check says this destination requires clearance. This option only shows the requirements.';
    case 'expedition': return 'You selected the Event Horizon. Its briefing explains the crossings; this is not a claim that you qualify for the archive.';
    case 'connected-route': return `The catalog links this destination to ${findPage(evidence.route)?.title ?? 'the destination you are viewing'}.`;
    case 'repeat-visits': return `Your history records ${evidence.count} visits in this pathway.`;
    case 'shared-skill': return `The catalog offers ${evidence.skill} practice, a skill recorded in your activity.`;
    case 'feedback-pattern': return `Your recent feedback included ${evidence.count} ratings in this pathway; the overall pattern was ${evidence.response === 'helpful' ? 'helpful' : 'not for you'}.`;
    case 'detectable-signal': return 'The map detected an uncharted signal. This suggestion comes from the survey, not from your learning activity.';
  }
}

/** Format only the facts that actually won the decision. No score or user ID is exposed. */
export function explainCoreEvidence(decision: CoreDecision): string {
  if (!decision.evidence.length) return 'No recorded activity was used for a recommendation here.';
  return decision.evidence.map(evidenceSentence).join(' ');
}
