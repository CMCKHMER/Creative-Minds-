/** Correct a few known legacy dispatch typos wherever ticker copy is displayed. */
export function correctKnownTitleTypos(title: string): string {
  return title
    .replace(/\basignment\b/gi, (match) => match[0] === match[0].toUpperCase() ? 'Assignment' : 'assignment')
    .replace(/seecurity patches/gi, 'Security Patches')
    .replace(/added funtions/gi, 'Added Functions')
    .replace(/wat hnom 3d exhibit/gi, 'Wat Phnom 3D Exhibit')
    .replace(/submissios\b/gi, 'submissions');
}
