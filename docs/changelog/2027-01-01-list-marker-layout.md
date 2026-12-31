# 2027-01-01 — Unified list marker layout (0056)

Implemented the owner-approved unified marker layout for ordered and
unordered lists: both list families now share the same per-item layout,
top-level markers start flush at the editable text margin, each item has its
own `max-content` marker cell followed by a fixed `0.45em` gap and text
column, ordered markers are left-aligned and grow rightward, and nested
lists of either type indent `32px` from the parent item's text column.
Narrowly supersedes only 0055's marker-layout/gutter alignment rules
(right-anchored bullet gutter, shared list-level ordered grid/subgrid column,
and the 32px list-root inset/padding clause); all 0054/0055 bullet masks,
gallery previews, split-button shell, ordered formats/counters, commands,
conversion, canonical model, extension, and CSP contracts remain unchanged.

## Frontend

- `src/styles.css`: list roots `padding-left: 0`; nested
  `li > :is(ul, ol)` `padding-left: 32px`; shared per-item grid
  (`grid-template-columns: max-content minmax(0, 1fr)`, `column-gap:
  var(--sd-list-marker-gap)`, `align-items: start`, `margin: 0`,
  `position: relative`); direct children `grid-column: 2; min-width: 0`;
  shared trailing margin reset and 4px `li > p` rhythm; in-flow
  left-aligned `::before` marker cell at column 1 / row 1; in-flow bullet
  mask `0.72em` box with first-line `margin-top` and underline `left: 0`;
  explicit `counter-increment: list-item` retained on `ol > li`; removed
  list-level `ol` grid and ordered-only `li` subgrid rules.
- `src/editor/typography.test.ts`: CSS parity/contract assertions updated for
  flush root padding, nested 32px indent, shared per-item grid, left-aligned
  in-flow markers, in-flow bullet geometry, no `subgrid` or list-level `ol`
  grid, shared trailing/paragraph rules, and underline `left: 0`.

## Published theme

- `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`: lockstep
  `.sd-article` mirror using `--sd-s1`/`--sd-s4`/`--sd-s6` spacing variables
  and the same shared item/marker rules; `ol > li` keeps
  `counter-increment: list-item`; no `subgrid` or list-level `ol` rule.
- `backend/tests/test_theme_build.py`: updated published CSS/build
  assertions for shared per-item layout, nested indent, in-flow left-aligned
  markers, bullet first-line centering, underline `left: 0`, and absence of
  `subgrid`/list-level `ol` grid.

## Verification and scope

- Frontend format:check, lint, typecheck, Vitest **16 files / 203 tests**,
  production build, and `npm audit --audit-level=high` exit 0 (pre-existing
  moderate dev-only `minimatch` advisories only).
- Backend ruff check/format, mypy (115 files), and pytest `-W error`
  **747 passed, 66 skipped**, only the two pre-existing environment TLS
  hostname failures; targeted theme list-style test passes.
- Headless Firefox static-fixture verification on `list-0056-tiptap.html` and
  `list-0056-sd-article.html`: geckodriver geometry checks confirm top-level
  markers flush at the paragraph/heading left edge, fixed `0.45em` gaps
  across all marker styles/depths/digit counts, ordered double-digit markers
  widening only their item cell and pushing only their own text, nested
  mixed lists indenting exactly 32px from the parent text column, `0.72em`
  bullet boxes with first-line centering and vector mirroring/underline, no
  horizontal overflow, and identical item rhythm/trailing spacing across
  both families and editor/published CSS. Staging-app browser verification
  remains constrained; fixture verification is disclosed.
- Docs validator and `git diff --check` clean.
- Decision `0056`; decision index, README, vision, architecture, technology,
  security/structure/onboarding/roadmap, history, changelog, session log, and
  brain updated. No schema, conversion, database, migration, dependency,
  Sphinx extension, inline style, or CSP change; M5 remains paused under
  0042.
- Implementation `82e283e` pushed to `dev`; all three workflows green on
  `82e283e` (lint-type-test `53025624224`, security `53025624101`,
  packaging `53025624233`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.
