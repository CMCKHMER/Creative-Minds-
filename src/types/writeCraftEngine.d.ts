// Types for the dependency-free WriteCraft browser engine.
declare module '*cmc-writecraft-engine.js' {
  export const WRITECRAFT_PORTFOLIO_VERSION: number;
  export const WRITECRAFT_MAX_ENTRIES: number;
  export const WRITECRAFT_MAX_TEXT: number;
  export const WRITECRAFT_MIN_STORY_WORDS: number;
  export const WRITECRAFT_WEEKLY_MAX_NAME: number;
  export const WRITECRAFT_WEEKLY_MAX_SCHOOL_ID: number;

  export interface WritingStats {
    words: number;
    sentences: number;
    paragraphs: number;
    averageSentence: number;
    uniqueRatio: number;
  }
  export interface WritingAnalysis {
    ok: boolean;
    reason?: string;
    stats: WritingStats;
    suggestions: string[];
    strengths: string[];
  }
  export interface GrammarIssue {
    id: string;
    start: number;
    end: number;
    original: string;
    replacement: string;
    rule: string;
    category: string;
  }
  export interface GrammarResult {
    ok: true;
    text: string;
    issues: GrammarIssue[];
    count: number;
  }
  export interface PortfolioEntry {
    id: string;
    title: string;
    text: string;
    category: 'coach' | 'grammar' | 'picture' | 'weekly';
    picture: string;
    notes: string;
    createdAt: string;
    updatedAt: string;
    studentName?: string;
    schoolId?: string;
    writingDate?: string;
  }
  export interface WeeklySubmissionInput {
    name: string;
    schoolId: string;
    date: string;
    writing: string;
  }
  export interface WeeklySubmissionValidation {
    ok: boolean;
    errors: string[];
    value: WeeklySubmissionInput;
  }

  export function countWords(text: string): number;
  export function splitSentences(text: string): string[];
  export function analyseWriting(text: string, options?: { minWords?: number }): WritingAnalysis;
  export function detectGrammar(text: string): GrammarResult;
  export function applyGrammarFixes(text: string, issues: GrammarIssue[]): string;
  export function normaliseWeeklySubmission(input: unknown): WeeklySubmissionValidation;
  export function weeklySubmissionText(input: unknown): string;
  export function weeklySubmissionFileName(input: unknown, submissionId?: string): string;
  export function normalisePortfolioEntry(input: unknown, index?: number): PortfolioEntry | null;
  export function parsePortfolio(raw: unknown): PortfolioEntry[];
  export function portfolioSummary(entries: PortfolioEntry[]): { entries: number; words: number; pictures: number };
  export function pictureStoryGuide(scene: { title: string } | null, notes?: string): {
    title: string;
    opening: string;
    middle: string;
    ending: string;
    target: string;
  };
}
