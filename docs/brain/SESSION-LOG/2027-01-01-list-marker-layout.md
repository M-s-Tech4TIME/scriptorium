# Session log — 2027-01-01 — unified list marker layout

## Scope

Implement the owner-approved unified list marker layout on top of decisions
0054/0055 while preserving all previously approved behavior except the
superseded 0055 marker-layout/gutter alignment rules: both list families
share the same per-item layout, top-level markers start flush at the edible
text margin, each item owns its marker cell and text column with a fixed
`0.45em` gap, ordered markers are left-aligned and grow rightward, and
nested lists of either type indent `32px` from the parent item's text
column. M5 remains paused under decision 0042.

## Delivered

- Both `.tiptap` and `.sd-article` list roots reset `padding-left: 0`; nested
  `li > :is(ul, ol)` gets `32px`/`var(--sd-s6)` indent from the parent
  content column.
- Shared per-item two-column grid on every `li` (`max-content minmax(0, 1fr)`
  with `column-gap: var(--sd-list-marker-gap)`, `align-items: start`,
  `margin: 0`, `position: relative`); direct children in column 2 with
  `min-width: 0`; `::before` marker in-flow at column 1 / row 1 with
  `text-align: left`; in-flow bullet mask geometry with first-line `margin-top`
  and underline `left: 0`; `ol > li` keeps explicit `counter-increment:
  list-item`; removed list-level `ol` grid and subgrid rules.
- Shared trailing-margin reset and 4px paragraph rhythm; 16px list bottom
  margin; identical spacing behavior across both families.
- CSS contract/parity tests updated in `typography.test.ts`, published theme
  assertions updated in `test_theme_build.py`; decision 0056, changelog,
  living docs, and brain updated.

## Verification

- Frontend: format:check, lint, typecheck, Vitest **16 files / 203 tests**,
  production build, `npm audit --audit-level=high` exit 0.
- Backend: ruff check/format, mypy (115 files), pytest `-W error`
  **747 passed, 66 skipped**, only two pre-existing environment TLS hostname
  failures (`catalystforge` local hostname vs `example.test`); targeted theme
  list-style test passes.
- Headless Firefox static fixtures and geckodriver geometry checks: top-level
  markers flush at editorial left edge; constant 7.65px (`0.45em`) gap across
  styles/depths; ordered 10+/single-digit per-item sizing and push-right;
  nested mixed-list 32px indent from parent text column; bullet `0.72em` box
  first-line centering; mask cycling and bold/italic/underline vector
  mirroring; 4px rhythm/16px trailing gaps identical across families and
  editor/theme CSS; no horizontal overflow. Staging-app browser pass
  constrained and disclosed; `reversed` unsupported/out of scope.

## Closeout

- Implementation `82e283e` pushed to `dev`; all three workflows green on
  `82e283e` (lint-type-test `53025624224`, security `53025624101`,
  packaging `53025624233`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.

## Scope boundaries

- No schema, backend conversion/validation, database, migration, dependency,
  Sphinx extension, inline-style, or CSP change; existing CSP
  `img-src 'self' data:` covers SVG data-URI masks.
- 0054/0055 contracts other than 0055's marker-layout/gutter alignment rules
  are preserved.
- M5 remains paused under 0042; no further editorial batch approved.
