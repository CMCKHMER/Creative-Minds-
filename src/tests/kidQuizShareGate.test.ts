import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';

const root = process.cwd();
const hub = readFileSync(resolve(root, 'src/components/KidGradeHub.tsx'), 'utf8');
const quiz = readFileSync(resolve(root, 'public/rfc3/unit12-13-quiz.html'), 'utf8');

/**
 * "As admin, the share button for the quiz won't allow me to share it, but
 * will allow me to [open] it." The Kid 11 Units 12–13 Secure Quiz is kind
 * 'Review test', but KidGradeHub only polled share docs for kind
 * 'Online homework' — so the quiz's status stayed 'pending' forever, its
 * Share button rendered permanently disabled, and the toggle early-returned.
 * The teacher could still open the quiz through the teacher bypass
 * (sOpen || isTeacher), which is exactly the reported split behaviour.
 */
describe('Kid 11 secure quiz — share switch actually fires', () => {
  it('the quiz material carries the share gate that broke', () => {
    const quizMaterial = KID_GRADE_RESOURCES.flatMap((g) => g.materials)
      .find((m) => m.id === 'kid-11-secure-quiz-u12-13');
    expect(quizMaterial).toBeDefined();
    expect(quizMaterial?.kind).toBe('Review test');
    expect(quizMaterial?.shareDoc).toBe('hw-kid11-u12-13-quiz');
    expect(quizMaterial?.hideUntilShared).toBe(true);
  });

  it('the hub polls EVERY shareDoc, not only Online homework ones', () => {
    expect(hub).not.toContain("material.kind === 'Online homework' && material.shareDoc");
    expect(hub).toContain('.filter((material) => material.shareDoc)');
    // The polled set derived from the real registry must include the quiz.
    const polled = KID_GRADE_RESOURCES.flatMap((g) => g.materials)
      .filter((m) => m.shareDoc)
      .map((m) => m.shareDoc as string);
    expect(polled).toContain('hw-kid11-u12-13-quiz');
    expect(polled).toContain('hw-kid11-u15-quiz');
    expect(polled).toContain('hw-kid11-u16-quiz');
    expect(new Set(polled).size).toBe(52); // 49 homeworks (Unit 9–12 homework sheets + the teacher-gated Kid 12 syllabus + the twelve converted Kid 12 course tests) + the three secure quizzes
  });

  it('allows every registered Kid 6, Kid 11 and Kid 12 share document in both rules files', () => {
    const ids = KID_GRADE_RESOURCES.flatMap((grade) => grade.materials)
      .map((material) => material.shareDoc)
      .filter((id): id is string => Boolean(id));
    for (const id of [
      'hw-kid6-u9-hw1',
      'hw-kid12-u9-hw1', 'hw-kid12-u9-hw2', 'hw-kid12-u9-hw3',
      'hw-kid12-u10-hw1', 'hw-kid12-u10-hw2', 'hw-kid12-u11-hw1',
    ]) expect(ids).toContain(id);
    for (const file of ['firestore.rules', 'firestore-min.rules']) {
      const source = readFileSync(resolve(root, file), 'utf8');
      expect(source, file).toContain("testId.matches('^hw-kid(6|11|12)-[A-Za-z0-9_-]+$'");
    }
  });

  it('the toggle writes the exact field the quiz page reads', () => {
    expect(hub).toContain('shared: { booleanValue: nextOpen }');
    expect(hub).toContain('method: \'PATCH\'');
    expect(hub).toContain('biweekly_tests/${docId}');
    expect(quiz).toContain('v.booleanValue===true');
    expect(quiz).toContain('hw-kid11-u12-13-quiz');
  });

  it('the teacher bypass that masked the bug is still intact', () => {
    // Teachers open the quiz even while it is unshared; students never see
    // the row until it is shared. Both behaviours must survive the fix.
    expect(hub).toContain('sOpen || isTeacher');
    expect(hub).toContain('material.hideUntilShared && !isTeacher && !sOpen');
  });

  it('every share-gated sheet gets the secure-quiz treatment, not just the first quiz', () => {
    // Owner report: "these two tests need a teacher's share button like the
    // first one that was already there." The hub keyed isSecureQuiz to the
    // Units 12–13 quiz's doc, so the Unit 15 and Unit 16 quiz rows rendered
    // as ordinary worksheets: no "Share quiz with class" button, no
    // Teacher-only/Live pills, and students could open their links before
    // the quiz was shared. The treatment must key on the material's own gate.
    expect(hub).toContain('const isSecureQuiz = Boolean(material.shareDoc && material.hideUntilShared);');
    expect(hub).not.toContain("const isSecureQuiz = material.shareDoc === 'hw-kid11-u12-13-quiz';");
    const gatedIds = KID_GRADE_RESOURCES.flatMap((g) => g.materials)
      .filter((m) => m.shareDoc && m.hideUntilShared)
      .map((m) => m.id);
    for (const id of ['kid-11-secure-quiz-u12-13', 'kid-11-secure-quiz-u15', 'kid-11-secure-quiz-u16']) {
      expect(gatedIds).toContain(id);
    }
    // The meta badge no longer hardcodes the first quiz's 35-min timing
    // (Unit 15/16 run 30 minutes).
    expect(hub).toContain("'· Timed · Secure · Leaderboard'");
    expect(hub).not.toContain("'· 35-min · Secure · Leaderboard'");
  });
});

describe('Kid 11 submissions — students hand in, teacher actually sees it', () => {
  // Owner report: "student said they submitted yet im not seeing anything".
  // Two breaks: (1) the rules had dropped the validated guest branch the
  // rfc3 pages post through, so Kid 11 submissions were denied on arrival;
  // (2) the quiz's Scores sheet got a null ref (no #hw- anchor in its href)
  // and rendered "no score sheet" even for rows that did arrive.
  const rules = readFileSync(resolve(root, 'firestore.rules'), 'utf8');
  const minRules = readFileSync(resolve(root, 'firestore-min.rules'), 'utf8');
  const scores = readFileSync(resolve(root, 'src/components/KidHomeworkScores.tsx'), 'utf8');

  it('the rules accept the validated rfc3 classroom shape the pages post', () => {
    for (const file of [rules, minRules]) {
      expect(file).toContain("request.resource.data.drillSource == 'rfc3'");
      expect(file).toContain("request.resource.data.studentUid == ''");
      expect(file).toContain('request.resource.data.studentName.size() <= 40');
    }
    // ...while game attempts still require a verified account.
    expect(rules).toContain('request.resource.data.studentUid == request.auth.uid');
  });

  it('the quiz Scores & violations sheet opens as a whole-page sheet', () => {
    expect(hub).toContain("wholePage={scoresFor.material.id === 'kid-11-secure-quiz-u12-13' || scoresFor.material.id === 'kid-11-secure-quiz-u15' || scoresFor.material.id === 'kid-11-secure-quiz-u16'}");
    expect(scores).toContain('wholePageRefFromHref');
    expect(hub).toContain('Secure quiz scores & violations');
    expect(scores).toContain('data-violations');
  });

  it('the quiz sends its violation report on the guest path too', () => {
    const guestBody = quiz.slice(quiz.indexOf("studentUid:{stringValue:''}"));
    expect(guestBody).toContain('violations:{integerValue:String(violCountNow)}');
    expect(guestBody).toContain('violationDetail:');
    expect(guestBody).toContain('studentId:{stringValue: sid}');
  });
});
