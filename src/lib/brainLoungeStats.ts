/**
 * Brain Lounge player-stats aggregation (pure, unit-tested).
 *
 * The lounge's drill_attempts rows all carry drillSource 'brain-lounge'
 * but each cartridge encodes its run differently:
 *
 *  • brickforge — a level-run: scorePct = levels cleared × 10 (10 stages
 *    max), correct/total mirrors that same ratio (see
 *    src/games/brickforge/scoring.ts).
 *  • chess3d — one duel: win → 1/1 (100 %), draw → 1/2 (50 %),
 *    loss → 0/1 (0 %); the pair decodes back into a W-D-L record (see
 *    src/games/chess3d/game/stats.ts).
 *  • galica — one arcade run: correctCount carries the RAW score (points),
 *    scorePct = floor(score / 100) capped at 100, totalCount stays 0
 *    (see public/arcade/galica/index.html CMC_GALICA_SUBMIT).
 *  • mafia.html — one social-deduction case: correctCount = 1 when YOUR
 *    team won (0 on a loss), totalCount = 1; scorePct carries the margin
 *    (100 team win, 50 loss-but-survived, 25 eliminated in a loss)
 *    (see public/mafia.html CMC integration block).
 *  • word-creator — one finished word duel: correctCount carries the RAW
 *    match score (points), scorePct = floor(score / 100) capped at 100,
 *    totalCount = 1 when YOU won the table (0 otherwise) — the fourth
 *    cartridge that keeps a win/loss record as well as a high score
 *    (see public/arcade/word-creator/index.html CMC_WORD_CREATOR_SUBMIT).
 */

export interface LoungeAttempt {
  studentName: string;
  studentUid?: string;
  drillSlug: string;
  drillSource: string;
  scorePct: number;
  correctCount: number;
  totalCount: number;
  submittedAt: number; // epoch ms
}

export interface BrickEntry {
  name: string;
  studentUid?: string;
  plays: number;
  bestLevel: number; // 0-10 milestone stages cleared
  bestPct: number;
  lastPlayed: number;
}

export interface ChessRecord {
  name: string;
  studentUid?: string;
  wins: number;
  draws: number;
  losses: number;
  lastPlayed: number;
}

export interface GalicaEntry {
  name: string;
  studentUid?: string;
  plays: number;
  bestScore: number; // highest single-run raw score (points)
  bestPct: number; // 0-100, every 100 points = 1%
  lastPlayed: number;
}

/** Points on the chess ladder: 2 per win, 1 per draw (loss = 0). */
export function chessPoints(record: ChessRecord): number {
  return record.wins * 2 + record.draws;
}

function playerKey(attempt: LoungeAttempt): string {
  return attempt.studentUid ? `uid:${attempt.studentUid}` : `name:${attempt.studentName}`;
}

export function isBrickforgeAttempt(a: LoungeAttempt): boolean {
  return a.drillSource === "brain-lounge" && a.drillSlug === "brickforge";
}

export function isChessAttempt(a: LoungeAttempt): boolean {
  return a.drillSource === "brain-lounge" && a.drillSlug === "chess3d";
}

export function isGalicaAttempt(a: LoungeAttempt): boolean {
  return a.drillSource === "brain-lounge" && a.drillSlug === "galica";
}

export interface MafiaRecord {
  name: string;
  studentUid?: string;
  cases: number;
  wins: number; // your team won the case
  losses: number;
  lastPlayed: number;
}

export function isMafiaAttempt(a: LoungeAttempt): boolean {
  return a.drillSource === "brain-lounge" && a.drillSlug === "mafia.html";
}

export function aggregateMafia(attempts: LoungeAttempt[]): MafiaRecord[] {
  const byName = new Map<string, MafiaRecord>();
  for (const a of attempts) {
    if (!isMafiaAttempt(a)) continue;
    let entry = byName.get(playerKey(a));
    if (!entry) {
      entry = { name: a.studentName, ...(a.studentUid ? { studentUid: a.studentUid } : {}), cases: 0, wins: 0, losses: 0, lastPlayed: 0 };
      byName.set(playerKey(a), entry);
    }
    if (a.studentUid) { entry.studentUid = a.studentUid; entry.name = a.studentName; }
    entry.cases += 1;
    // Decode the outcome from the correct/total pair (team win 1/1, loss 0/1).
    if (a.totalCount === 1 && a.correctCount === 1) entry.wins += 1;
    else if (a.totalCount === 1 && a.correctCount === 0) entry.losses += 1;
    entry.lastPlayed = Math.max(entry.lastPlayed, a.submittedAt);
  }
  return [...byName.values()].sort(
    (x, y) => y.wins - x.wins || x.losses - y.losses || y.cases - x.cases || y.lastPlayed - x.lastPlayed,
  );
}

export interface WordCreatorEntry {
  name: string;
  studentUid?: string;
  matches: number;
  wins: number;
  /** Highest single-match raw score (match points). */
  bestScore: number;
  bestPct: number;
  lastPlayed: number;
}

export function isWordCreatorAttempt(a: LoungeAttempt): boolean {
  return a.drillSource === "brain-lounge" && a.drillSlug === "word-creator";
}

export function aggregateWordCreator(attempts: LoungeAttempt[]): WordCreatorEntry[] {
  const byName = new Map<string, WordCreatorEntry>();
  for (const a of attempts) {
    if (!isWordCreatorAttempt(a)) continue;
    let entry = byName.get(playerKey(a));
    if (!entry) {
      entry = { name: a.studentName, ...(a.studentUid ? { studentUid: a.studentUid } : {}), matches: 0, wins: 0, bestScore: 0, bestPct: 0, lastPlayed: 0 };
      byName.set(playerKey(a), entry);
    }
    if (a.studentUid) { entry.studentUid = a.studentUid; entry.name = a.studentName; }
    entry.matches += 1;
    // A win is totalCount 1 (+ correctCount is the raw score, so never read
    // the pair the mafia/chess way — a 1-point match would look like a win).
    if (a.totalCount === 1) entry.wins += 1;
    entry.bestScore = Math.max(entry.bestScore, a.correctCount);
    entry.bestPct = Math.max(entry.bestPct, a.scorePct);
    entry.lastPlayed = Math.max(entry.lastPlayed, a.submittedAt);
  }
  return [...byName.values()].sort(
    (x, y) => y.bestScore - x.bestScore || y.wins - x.wins || y.matches - x.matches || y.lastPlayed - x.lastPlayed,
  );
}

export function aggregateBrickforge(attempts: LoungeAttempt[]): BrickEntry[] {
  const byName = new Map<string, BrickEntry>();
  for (const a of attempts) {
    if (!isBrickforgeAttempt(a)) continue;
    let entry = byName.get(playerKey(a));
    if (!entry) {
      entry = { name: a.studentName, ...(a.studentUid ? { studentUid: a.studentUid } : {}), plays: 0, bestLevel: 0, bestPct: 0, lastPlayed: 0 };
      byName.set(playerKey(a), entry);
    }
    if (a.studentUid) { entry.studentUid = a.studentUid; entry.name = a.studentName; }
    entry.plays += 1;
    if (a.scorePct > entry.bestPct) {
      entry.bestPct = a.scorePct;
      entry.bestLevel = Math.min(10, Math.round(a.scorePct / 10));
    }
    entry.lastPlayed = Math.max(entry.lastPlayed, a.submittedAt);
  }
  return [...byName.values()].sort(
    (x, y) => y.bestPct - x.bestPct || y.plays - x.plays || y.lastPlayed - x.lastPlayed,
  );
}

export function aggregateChess(attempts: LoungeAttempt[]): ChessRecord[] {
  const byName = new Map<string, ChessRecord>();
  for (const a of attempts) {
    if (!isChessAttempt(a)) continue;
    let entry = byName.get(playerKey(a));
    if (!entry) {
      entry = { name: a.studentName, ...(a.studentUid ? { studentUid: a.studentUid } : {}), wins: 0, draws: 0, losses: 0, lastPlayed: 0 };
      byName.set(playerKey(a), entry);
    }
    if (a.studentUid) { entry.studentUid = a.studentUid; entry.name = a.studentName; }
    // Decode the outcome from the correct/total pair (win 1/1, draw 1/2, loss 0/1).
    if (a.totalCount === 1 && a.correctCount === 1) entry.wins += 1;
    else if (a.totalCount === 2 && a.correctCount === 1) entry.draws += 1;
    else if (a.totalCount === 1 && a.correctCount === 0) entry.losses += 1;
    entry.lastPlayed = Math.max(entry.lastPlayed, a.submittedAt);
  }
  return [...byName.values()].sort(
    (x, y) =>
      chessPoints(y) - chessPoints(x) ||
      y.wins - x.wins ||
      x.losses - y.losses || // fewer losses break ties
      y.lastPlayed - x.lastPlayed,
  );
}

export function aggregateGalica(attempts: LoungeAttempt[]): GalicaEntry[] {
  const byName = new Map<string, GalicaEntry>();
  for (const a of attempts) {
    if (!isGalicaAttempt(a)) continue;
    let entry = byName.get(playerKey(a));
    if (!entry) {
      entry = { name: a.studentName, ...(a.studentUid ? { studentUid: a.studentUid } : {}), plays: 0, bestScore: 0, bestPct: 0, lastPlayed: 0 };
      byName.set(playerKey(a), entry);
    }
    if (a.studentUid) { entry.studentUid = a.studentUid; entry.name = a.studentName; }
    entry.plays += 1;
    // Raw score lives in correctCount (totalCount is always 0 for galica).
    entry.bestScore = Math.max(entry.bestScore, a.correctCount);
    entry.bestPct = Math.max(entry.bestPct, a.scorePct);
    entry.lastPlayed = Math.max(entry.lastPlayed, a.submittedAt);
  }
  return [...byName.values()].sort(
    (x, y) => y.bestScore - x.bestScore || y.plays - x.plays || y.lastPlayed - x.lastPlayed,
  );
}

export function timeAgo(epochMs: number): string {
  if (!epochMs) return "just now";
  const diff = Date.now() - epochMs;
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(epochMs).toLocaleDateString();
}
