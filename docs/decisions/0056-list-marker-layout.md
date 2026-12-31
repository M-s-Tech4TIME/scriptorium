# 0056 — Unified per-item list marker layout

- **Status:** accepted and implemented
- **Decided:** 2027-01-01 (owner approved Option B flush top-level markers,
  Option 1 nested 32px indent from the parent content column, and the fixed
  `0.45em` marker-to-text gap)
- **Scope:** rendering and layout only: both unordered and ordered lists
  share the same per-item marker/text layout and attributes; top-level
  markers start flush at the editable text margin; each item owns its marker
  cell and text column with a fixed `0.45em` gap; ordered markers are
  left-aligned and grow rightward, pushing only that item's text; nested
  lists of either family indent `32px` from the parent item's content
  column. Narrowly supersedes only decision 0055's marker-layout/gutter
  alignment rules (right-anchored bullet gutter geometry, the shared
  list-level ordered grid/subgrid marker column, and the 32px list-root
  inset and padding clause that held them). Preserves all other 0054/0055
  contracts: bullet masks and gallery previews, split-button shell, ordered
  formats/counters, commands, conversion, canonical model, published
  extension, and CSP. No schema, conversion, database, migration,
  dependency, inline style, or CSP change. M5 implementation remains paused
  under decision 0042.

## Context

Decision 0055 placed unordered markers right-anchored in a list-level gutter
left of the 32px editorial inset, while ordered markers lived in a shared
list-level grid/subgrid column inside that inset. The resulting asymmetry
meant unordered and ordered lists had different marker alignment and shared
different indentation behavior; the shared ordered marker column also left
blank space before shorter markers when a list contained wider markers.

Owner review approved one unified model for both list families: markers of
both types start flush at the same editable text margin as paragraphs and
headings, each list item lays out its own marker cell followed by its own
text column at a fixed `0.45em` gap, and nested lists indent from the parent
item's text column.

## Owner rulings

### 1. Shared per-item layout model

- Both `ul` and `ol` share the same list layout model and CSS attributes;
  only marker rendering differs (masked SVG bullet vs ordered counter text).
- List roots set `padding-left: 0` so top-level markers start flush at the
  editable text margin (the paragraph/heading left edge), with no `32px`
  inset before markers.
- Each `li` is its own two-column grid:
  `grid-template-columns: max-content minmax(0, 1fr)`, `column-gap:
  var(--sd-list-marker-gap)` (`0.45em`), `align-items: start`, `margin: 0`,
  `position: relative`. The `::before` marker occupies column 1 / row 1,
  in flow and left-aligned (`text-align: left`), with `white-space:
  nowrap`; ordered markers also use `font-variant-numeric: tabular-nums`.
  Direct item children occupy column 2 with `min-width: 0`.
- There is no shared list-wide marker column: each item's marker cell is
  `max-content` inside that item's grid, so shorter markers leave no blank
  space before their own text.

### 2. Ordered markers and bullet masks

- Ordered markers are in-flow and left-aligned at each item's origin; as the
  counter or style widens, only that item's marker cell and text column grow
  rightward. Explicit `counter-increment: list-item` remains on `ol > li`
  because `display: grid` on `li` suppresses automatic list counters;
  `reversed` remains unsupported and out of scope.
- Unordered SVG mask markers keep the 0055 first-party data-URI masks,
  `0.72em` optical box (`--sd-list-marker-size`), vector
  bold/italic/underline mirroring (`drop-shadow`, `skewX(-12deg)`,
  positioned `::after` underline), and first-line vertical centering via
  `margin-top: calc((1.65em - var(--sd-list-marker-size)) / 2)` now in flow
  inside the marker cell instead of absolute right-anchored positioning. The
  underline bar anchors with `left: 0`.
- The marker-to-text gap stays `0.45em` (`--sd-list-marker-gap`) regardless
  of marker length, digit count, style, or depth.

### 3. Nested list indentation

- Nested lists of either type (`li > :is(ul, ol)`) indent `32px` from the
  parent item's content column: `padding-left: 32px` in `.tiptap` and
  `padding-left: var(--sd-s6)` in `.sd-article`. Mixed and same-type nesting
  share the same rule.

### 4. Preserved rhythm, trailing spacing, and contracts

- Grid formatting contexts do not collapse margins, so all `li` elements set
  `margin-bottom: 0`; child paragraph rhythm is preserved through
  `li > p { margin-bottom: 4px }` (`var(--sd-s1)` in the published theme)
  with the shared trailing rule `li:last-child > :last-child {
  margin-bottom: 0 }`. List bottom margin remains `16px` (`--sd-s4`). Both
  families share identical item rhythm and trailing spacing.
- All other 0054/0055 contracts remain in force: 30 canonical style tokens,
  `sd-list-*` classes, RST/MyST conversion and representability fallbacks,
  `scriptorium_lists` derived classes/depth/marker-formatting classes and
  `role="list"`, masked gallery previews and Recent storage, split-button
  shell/active state, canonical model, CSP (`img-src 'self' data:`), and no
  dependency, migration, extension, inline-style, or unrelated change.

### 5. Scope and disclosures

- Narrow supersession only: this decision replaces 0055's right-anchored
  bullet gutter geometry, the shared list-level ordered grid/subgrid marker
  column, and the 32px list-root inset/padding clause that held them. All
  other 0055 contracts (SVG masks, marker formatting, split-button shell) and
  all 0054 contracts remain accepted and in force.
- Ordered-list `reversed` lists remain unsupported across Scriptorium and
  are out of scope for the explicit `counter-increment: list-item` rule.
- M5 remains paused under decision 0042; no open owner question results.

## Implementation

- `frontend/src/styles.css`: list roots `padding-left: 0`; nested
  `li > :is(ul, ol)` `padding-left: 32px`; shared `li` two-column grid with
  `max-content minmax(0, 1fr)`, `column-gap: var(--sd-list-marker-gap)`,
  `align-items: start`, `margin: 0`, `position: relative`; direct children
  `grid-column: 2; min-width: 0`; shared trailing margin reset and
  `li > p` 4px rhythm; in-flow left-aligned `::before` marker cell at column
  1 / row 1; in-flow bullet mask geometry with first-line `margin-top` and
  `left: 0` underline; explicit `counter-increment: list-item` on
  `ol > li`; removed list-level `ol` grid and ordered-only `li` subgrid
  rules.
- `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`: lockstep
  `.sd-article` mirror using `--sd-s1`/`--sd-s4`/`--sd-s6` spacing variables
  and the same shared item/marker rules.
- Tests:
  - `frontend/src/editor/typography.test.ts`: CSS parity and contract
    assertions for flush root markers, nested 32px indent, shared per-item
    grid, left-aligned in-flow markers, in-flow bullet geometry, no
    `subgrid` or list-level `ol` grid, shared trailing/paragraph rules, and
    underline `left: 0`.
  - `backend/tests/test_theme_build.py`: published theme assertions for the
    shared layout, nested indent, in-flow marker geometry, no `subgrid`, and
    underline `left: 0`.

## Verification

- Frontend: `npm run format:check`, `npm run lint`, `npm run typecheck`,
  Vitest **16 files / 203 tests**, production build, and `npm audit
  --audit-level=high` (exit 0, pre-existing moderate dev-only `minimatch`
  advisories only).
- Backend: `ruff check`, `ruff format --check`, `mypy --config-file
  pyproject.toml` clean (115 source files); full pytest with `-W error`
  reports **747 passed, 66 skipped**, and only the two pre-existing
  environment TLS hostname failures (`test_redirect_host_is_san_limited`
  and `test_redirect_falls_back_to_certificate_san`, local hostname
  `catalystforge` vs `example.test`). Targeted theme list-style test passes.
- Docs validator and `git diff --check` pass.
- Headless Firefox static-fixture verification (`list-0056-tiptap.html` and
  `list-0056-sd-article.html`) with geckodriver and current CSS confirms:
  top-level list marker origins equal the paragraph/heading left edge; the
  gap is a constant `7.65px` (`0.45em` at 17px) across bullet and ordered
  markers, variable ordered styles, and nested depths; ordered items `8`/`9`
  and `10`/`11` share per-item widths with double-digit markers widening only
  their own marker cell and pushing only their own text right; nested mixed
  lists indent exactly `32px` from the parent item's text column; bullet
  masks use matching `12.24px` (`0.72em`) boxes with first-line `margin-top`
  centering, depth mask cycling, and vector bold/italic/underline mirroring
  (underline `left: 0`); item rhythm is `4px` and trailing gaps are `16px`
  across both families, with editor/published geometry matching and no
  horizontal overflow.
- Staging-app browser verification remains constrained in this environment;
  verification used built static `.tiptap`/`.sd-article` fixtures in headless
  Firefox with geckodriver.
- No database migration, new dependency, CSP change, inline style, or
  unrelated behavioral change. Implementation `82e283e` pushed to `dev`;
  all three workflows green on `82e283e` (lint-type-test `53025624224`,
  security `53025624101`, packaging `53025624233`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev` closeout
  commit. M5 remains paused under 0042.

## Disclosures and limits

- Ordered-list `reversed` lists are unsupported across Scriptorium (never
  produced by editor/import/export) and are explicitly out of scope for the
  explicit counter-increment rule; the owner's requirement covers all
  supported ordered-list styles, depths, starts, and digit counts.
- Headless Firefox fixture verification is not a substitute for a
  staging-app pass; the staging environment limitation is disclosed rather
  than claimed as verified.
