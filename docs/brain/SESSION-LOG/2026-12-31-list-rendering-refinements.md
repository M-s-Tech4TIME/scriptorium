# Session log — 2026-12-31 — list rendering refinements

## Scope

Implement the owner-approved list rendering refinements on top of decision
0054 while preserving all previously approved behavior: first-party SVG
masks for all bullet styles shared with gallery previews, uniform bullet
sizing/alignment, ordered markers kept inside the editorial area pushing
text right, collapse-equivalent list spacing, and unified bordered
split-button shells. Narrowly supersede only 0054's bullet glyph rendering,
marker geometry/layout, and split-button styling; M5 remains paused under
decision 0042.

## Delivered

- 15 first-party `--sd-bullet-mask-*` SVG masks in both `.tiptap` editor
  and published `.sd-article` CSS, shared verbatim; masked bullet markers,
  depth/automatic/explicit selection, right-anchored gutter geometry,
  uniform `0.72em` optical box and `0.45em` gap, first-line centering, and
  vector bold/italic/underline mirroring; masked gallery previews.
- Ordered-list in-flow two-column grid with `subgrid` items, explicit
  `counter-increment: list-item` (grid suppresses automatic counters),
  marker column in column 1, direct children in column 2 with
  `min-width: 0`, widest-marker sizing/pushing text right inside the 32px
  editorial inset at every digit count/style/depth/start.
- Collapse-equivalent spacing: ordered `li` zero margin plus
  `ol > li:last-child > :last-child { margin-bottom: 0 }`; verified
  identical list heights, text positions, 4px gaps, and trailing spacing
  against HEAD.
- Unified 30px bordered split-button shell matching sibling controls with
  transparent segments, visible 1px divider, and active root fill/border/
  color; root `active` class plus masked bullet previews in
  `ListStyleMenu.tsx`.
- CSS contract/parity tests in `typography.test.ts`, component assertions
  in `EditorSurface.lists.test.tsx`, published theme assertions in
  `test_theme_build.py`; decision 0055, changelog, living docs, and brain
  updated.

## Verification

- Frontend: format:check, lint, typecheck, Vitest **16 files / 203
  tests**, production build, `npm audit --audit-level=high` exit 0.
- Backend: ruff check/format, mypy (115 files), pytest `-W error`
  **747 passed, 66 skipped**, only two pre-existing environment TLS
  hostname failures (`catalystforge` local hostname vs `example.test`);
  targeted theme list-style test passes.
- Headless Firefox static fixtures and geckodriver geometry/counter
  checks: editor and published match; masks/previews/split-button
  reviewed; ordered markers start at x=32 with text after marker column+
  gap and no right overflow; nested/mixed lists indent; counter checks
  for plain/`start=98`/`start=0`/nested starts/multi-paragraph/sibling/
  `ol`-in-`ul`; old-vs-new spacing geometry identical. Staging-app
  browser pass constrained and disclosed; `reversed` unsupported/out of
  scope.

## Closeout

- Implementation `c8f38af` pushed to `dev`; all three workflows green on
  `c8f38af` (lint-type-test `53001867557`, security `53001867432`,
  packaging `53001867437`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.

## Scope boundaries

- No schema, backend conversion/validation, database, migration,
  dependency, Sphinx extension, inline-style, or CSP change; existing CSP
  `img-src 'self' data:` covers SVG data-URI masks.
- 0054 canonical/conversion/extension/gallery/Recent contracts preserved.
- M5 remains paused under 0042; no further editorial batch approved.
