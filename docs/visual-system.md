# Shared visual system

`public/assets/css/cmc-system.css` is the source for shared colors, radii,
materials, and motion. Vite loads it via `index.html`; the standalone sphere
loads it directly, and worksheets that use `cmc-iridescent.css` import it
relative to that file. Keep those URLs relative to the deployed base path.

- Use `--cmc-radius` for cards, `--cmc-pill` for pill controls, and
  `--cmc-circle` for round icons. `--iri-a` through `--iri-d` are the same
  accent stops in both themes; surface and ink tokens adapt to the theme.
- Use `.cmc-btn-primary` for the main action, `.cmc-btn-3d` for secondary
  buttons, and `.cmc-btn-ghost` for tertiary buttons. The primary uses navy
  ink because white fails WCAG AA at both gradient stops.
- Navigation controls use Marble-3D where they have a button shape. Its
  vein and bevel resolve to purple in dark mode and blue in light mode.
  Plain inline links and map labels do not need a button face.
- **Never blur the backdrop over the live sphere**, including React routes
  and iframe controls. Use a card tint and inset specular instead. The
  18px blur belongs only on the in-flow worksheet card allowlist in
  `cmc-iridescent.css`. Keep panel containers and the sphere tooltip clear.
- Shared action movement is a 3px lift over 300ms; keep focus visible and
  disable the lift when reduced motion is enabled.

The tests in `src/tests/visualSystem.test.ts` pin the entry points, palette,
primary contrast, and blur policy. Also check the home page, a routed card,
and a static worksheet in both themes when changing these styles.
