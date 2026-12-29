import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';

const hub = readFileSync('src/components/KidGradeHub.tsx', 'utf8');

describe('Kid 12 teacher Drive resources', () => {
  it('links the speaking-test folder from the Kid 12 card for teachers only', () => {
    expect(hub).toContain("const KID_12_TEACHER_FOLDER_URL = 'https://drive.google.com/drive/folders/1-r7mtVF8AabgZ4a_zUXJjYTlvbhQEyzr';");
    expect(hub).toContain('const hasKid12TeacherFolder = resource.grade === 12 && isTeacher;');
    expect(hub).toContain('{hasKid12TeacherFolder && (');
    expect(hub).toContain('Kid 11 + Kid 12 · Teacher only');
    expect(hub).toContain('target="_blank"');
    expect(hub).toContain('rel="noopener noreferrer"');
  });

  it('keeps the twelve printable PDFs as teacher-only print links, all key-free', () => {
    const kid12 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 12);
    const added = kid12?.materials.filter((material) => material.printPdf) ?? [];
    expect(added.map((material) => material.printPdf)).toEqual([
      './rfc3/unit-9-vocab-assignment.pdf',
      './rfc3/unit-9-keywords-synonym-antonym.pdf',
      './rfc3/unit-9-related-toefl-drill.pdf',
      './rfc3/unit-10-reading-vocab-practice.pdf',
      './rfc3/unit-10-vocab-assignment.pdf',
      './rfc3/unit-10-homework-1.pdf',
      './rfc3/unit-10-homework-2.pdf',
      './rfc3/unit-11-reading-vocab-practice.pdf',
      './rfc3/unit-11-homework-1.pdf',
      './rfc3/unit-11-homework-2.pdf',
      './rfc3/unit-12-homework-1.pdf',
      './rfc3/unit-12-homework-2.pdf',
    ]);
    // No shipped PDF may carry an answer key (the four originals had their
    // key pages stripped). The card must not expose the direct PDF link to
    // students either way; their interactive Print button remains.
    expect(added.some((material) => 'printPdfHasKey' in material)).toBe(false);
    expect(hub).toContain('isTeacher && material.printPdf');
    expect(hub).toContain('href={material.printPdf}');
    expect(hub).toContain('Printable PDF (no answer key) — open or print');
    expect(hub).not.toContain('includes the teacher answer key');
    for (const material of added) {
      const pdf = readFileSync(`public/${material.printPdf!.slice(2)}`);
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
      // Every Kid 12 print PDF carries the Aii school logo in its top
      // header (owner, 2026-12-18: the PDF versions were missing it).
      // The four originals embed it natively; the eight generated
      // worksheets embed it on page 1 — either way an image XObject
      // must be present in the raw file.
      expect(pdf.includes('/Subtype /Image')).toBe(true);
    }
  });
});
