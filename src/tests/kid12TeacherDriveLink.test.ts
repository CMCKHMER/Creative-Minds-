import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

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
});
