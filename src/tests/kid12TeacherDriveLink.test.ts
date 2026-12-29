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

  it('keeps the twelve printable PDFs as teacher-only print links, flagging the four with keys', () => {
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
    // Only the four original source PDFs contain page 3's answer key; the
    // generated folder PDFs are key-free. Either way the card must not expose
    // the direct PDF link to students; their interactive Print button remains.
    expect(added.filter((material) => material.printPdfHasKey).map((material) => material.printPdf)).toEqual([
      './rfc3/unit-9-vocab-assignment.pdf',
      './rfc3/unit-10-reading-vocab-practice.pdf',
      './rfc3/unit-10-vocab-assignment.pdf',
      './rfc3/unit-11-reading-vocab-practice.pdf',
    ]);
    expect(hub).toContain('isTeacher && material.printPdf');
    expect(hub).toContain('href={material.printPdf}');
    expect(hub).toContain('material.printPdfHasKey ?');
    expect(hub).toContain('Original PDF includes the teacher answer key — open or print');
    expect(hub).toContain('Printable PDF (no answer key) — open or print');
    for (const material of added) {
      const pdf = readFileSync(`public/${material.printPdf!.slice(2)}`);
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    }
  });
});
