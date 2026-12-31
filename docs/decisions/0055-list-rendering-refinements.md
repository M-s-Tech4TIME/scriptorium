# 0055 — List rendering refinements

- **Status:** accepted and implemented
- **Decided:** 2026-12-31 (owner approved the refinement batch and the
  ordered-marker gutter ruling)
- **Scope:** rendering and UI only: first-party SVG bullet masks shared by
  markers and gallery previews, uniform bullet sizing/alignment/gap,
  in-flow ordered-list marker gutters that keep markers inside the
  editorial area and push text right, collapse-equivalent list spacing,
  and a unified bordered split-button shell. Narrowly supersedes only
  decision 0054's bullet glyph rendering, marker geometry/layout, and
  split-button styling clauses; the 0054 canonical model, conversion,
  published extension, gallery behavior, and Recent storage are unchanged.
  No schema, conversion, database, migration, dependency, inline style,
  or CSP change. M5 implementation remains paused under decision 0042.

## Context

Decision 0054 shipped the full list style library with CSS `::before`
markers, native-glyph bullets, left-hanging ordered markers in the list
padding, and attached split-button segments. Owner review requested a
rendering refinement batch: consistent vector bullets across all 15
bullet styles, bullets shared with gallery previews, uniform optical
sizing/weight and first-line centering, and one bordered split-button
shell matching sibling toolbar controls. For ordered lists the owner
rejected accepting left overflow or widening the list padding, and
directed that the entire ordered-list feature keep markers inside the
editorial inset and push text right for every digit count, style, depth,
and start value.

## Owner rulings

### 1. First-party SVG bullet masks

- All 15 bullet markers are rendered from first-party CSS data-URI SVG
  masks (`--sd-bullet-mask-<token>`, 16×16 `viewBox`), shared by the
  `.tiptap` editor, published `.sd-article`, and gallery previews. The
  gallery bullet items render an empty masked preview span
  (`.list-style-preview-bullet.list-style-preview-<token>`) instead of
  text glyphs, so marker and preview geometry never drift.
- Bullet markers use a uniform optical box (`--sd-list-marker-size:
  0.72em`), gap (`--sd-list-marker-gap: 0.45em`), `background:
  currentColor`, and `mask`/`-webkit-mask` `center / contain no-repeat`.
  They are right-anchored in the editorial gutter (`right: calc(100% +
  var(--sd-list-marker-gap))`) and vertically centered on the first
  text line (`top: calc((1.65em - var(--sd-list-marker-size)) / 2)`),
  preserving the established right-anchored bullet geometry.
- Bullet marker bold/italic/underline mirroring uses effects that work
  on masks: `drop-shadow` thickening for bold, `skewX(-12deg)` for
  italic, and a positioned `::after` underline bar. Ordered text markers
  keep the 0054 font-weight/font-style/text-decoration rules. Marker
  formatting remains conditioned on the first paragraph being uniformly
  marked.
- The existing strict CSP already permits data-URI images (`img-src
  'self' data:`), so no CSP change is needed. All masks remain static
  first-party CSS constants; no inline styles or user-supplied CSS are
  introduced.

### 2. Ordered markers stay inside the editorial area and push text right

- Ordered lists use an in-flow two-column CSS grid
  (`grid-template-columns: max-content minmax(0, 1fr)`, `column-gap:
  var(--sd-list-marker-gap)`). Marker column width is determined by the
  widest marker in the list, so long decimal/roman markers size the
  column and push item text right rather than extending left outside the
  32px editorial inset.
- Each ordered item spans the grid with `display: grid; grid-column:
  1 / -1; grid-template-columns: subgrid; align-items: start`. The
  `::before` marker occupies column 1 / row 1; direct item children
  occupy column 2 with `min-width: 0` so nested lists and wide content
  cannot force horizontal overflow.
- Because `display: grid` on `li` suppresses automatic
  `counter(list-item)` increments, ordered items explicitly set
  `counter-increment: list-item`, preserving counters, `start`, nesting,
  mixed lists, and sibling lists. `reversed` is not supported anywhere
  in Scriptorium and remains out of scope.
- The same rules apply in `.tiptap` and `.sd-article` in lockstep, with
  the published theme using `var(--sd-s4)`/`var(--sd-s6)` equivalents for
  the 16px/32px editor spacing. The list style formats, icons, commands,
  and 0054 canonical/conversion contracts are unchanged.

### 3. Preserved list spacing

- Grid formatting contexts do not collapse margins, so ordered `li`
  items set `margin-bottom: 0` and rely on child `p` margins for the
  preserved 4px item gap. `ol > li:last-child > :last-child {
  margin-bottom: 0 }` keeps trailing item/list spacing identical to the
  prior collapsed-margin output.
- Existing defaults stay intact: list bottom margin 16px (`--sd-s4`),
  list left padding 32px (`--sd-s6`), and li bottom margin 4px
  (`--sd-s1`) for bullet lists and unordered items. Both stylesheets and
  CSS contract tests pin these values and the grid/trailing rules.

### 4. Unified split-button shell

- The list split buttons render as one bordered shell matching sibling
  toolbar controls: `30px` tall, `1px solid var(--line)` border, `6px`
  radius, surface background, and inherited ink color.
- The main button is `30px` wide with no border/background; the dropdown
  trigger is transparent with a visible `1px` left divider (`border-left:
  1px solid var(--line)`) and joined outer radius. The main button keeps
  its `active` class and `aria-pressed`; the split-button root also
  receives `active` when a list of that family is active, using
  `border-color: #c7dccf`, `background: var(--accent-soft)`, and `color:
  var(--accent-strong)`.

### 5. Preserved scope and boundaries

- Narrow supersession only: this decision replaces 0054's bullet glyph
  rendering, bullet/ordered marker geometry and gutter layout, and
  split-button styling. All other 0054 contracts (canonical `listStyle`,
  all 15 bullet and 15 ordered tokens, RST/MyST native import/export and
  fallbacks, class validation, `scriptorium_lists` derived classes,
  overall-depth marker cycling, marker-format mirroring conditions,
  gallery contents/Recent storage, `None`/default commands, and Tab
  sink/lift) remain accepted and in force.
- No database migration, backend schema or conversion change, new
  package, Sphinx extension change, inline style, or CSP change. M5
  remains paused under decision 0042. No open owner question results
  from this batch.

## Implementation

- `frontend/src/styles.css`: 15 `--sd-bullet-mask-*` SVG variables and
  shared `--sd-list-marker-gap`/`--sd-list-marker-size`; masked bullet
  markers, depth/automatic/explicit bullet mask selection, vector
  bold/italic/underline mirroring, masked gallery previews; ordered
  two-column grid with `subgrid` items, explicit `counter-increment:
  list-item`, content column placement, collapse-equivalent spacing and
  trailing-margin rule; unified bordered split-button shell and active
  root state.
- `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`:
  mirror of all mask, list variables, bullet geometry, ordered
  grid/subgrid, spacing, marker-formatting, and active selector rules
  using the theme spacing variables.
- `frontend/src/editor/ListStyleMenu.tsx`: bullet gallery items render
  empty masked preview spans; the split-button root receives `active`.
- Tests:
  - `frontend/src/editor/typography.test.ts`: CSS parity and contract
    assertions for list margins/padding/li margin, marker gap/size,
    all 15 unique SVG mask variables shared verbatim between editor and
    theme, bullet geometry, ordered grid/subgrid/counter/content-column
    rules, trailing-margin rule, marker formatting, active split-button
    shell/divider, and masked preview geometry.
  - `frontend/src/editor/EditorSurface.lists.test.tsx`: split-button
    root active-state and masked preview DOM assertions.
  - `backend/tests/test_theme_build.py`: published theme assertions for
    ordered grid/subgrid, explicit counter increment, marker column,
    trailing margin, bullet masks, and marker-format rules.

## Verification

- Frontend: `npm run format:check`, `npm run lint`, `npm run typecheck`,
  Vitest **16 files / 203 tests**, production build, and `npm audit
  --audit-level=high` (exit 0, pre-existing moderate dev-only `minimatch`
  advisories only).
- Backend: `ruff check .`, `ruff format --check .`, `mypy --config-file
  pyproject.toml .` clean (115 source files); full pytest with `-W error`
  reports **747 passed, 66 skipped**, and only the two pre-existing
  environment TLS hostname failures (`test_redirect_host_is_san_limited`
  and `test_redirect_falls_back_to_certificate_san`, local hostname
  `catalystforge` vs `example.test`). Targeted theme list-style test
  passes.
- Docs validator and `git diff --check` pass.
- Headless Firefox static-fixture verification: editor and published
  fixtures match visually for all 15 bullet masks, depth cycling,
  explicit styles, ordered long markers, nested mixed lists, and
  marker formatting; gallery previews and split-button shell/divider/
  active state match sibling controls. Firefox/geckodriver geometry
  checks confirm `ol` content starts at x=32, ordered marker columns
  begin at x=32, text starts after the marker column plus gap, nested
  lists indent correctly, and no right overflow occurs. Counter checks
  confirm numbering for plain lists, `start=98`, `start=0`, nested
  ordered-in-ordered with nested starts, multi-paragraph items, sibling
  lists, and `ol`-in-`ul` (`reversed` remains out of scope). An old-vs-new
  spacing geometry check confirms list heights, text positions, 4px item
  gaps, and trailing/surrounding paragraph positions are identical to the
  prior collapsed-margin output.
- Staging-app browser verification remains constrained in this
  environment; verification used built static `.tiptap`/`.sd-article`
  fixtures in headless Firefox with geckodriver.
- No database migration, new dependency, CSP change, inline style, or
  unrelated behavioral change. Implementation `c8f38af` pushed to `dev`;
  all three workflows green on `c8f38af` (lint-type-test `53001867557`,
  security `53001867432`, packaging `53001867437`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.

## Disclosures and limits

- Ordered-list `reversed` lists are unsupported across Scriptorium
  (never produced by editor/import/export) and are explicitly out of
  scope for the explicit counter-increment rule; the owner's requirement
  covers all supported ordered-list styles, depths, starts, and digit
  counts.
- Bullet markers remain in the editorial gutter left of item text while
  ordered markers sit in an in-flow column inside the content inset and
  push text right, as ruled.
- Browser fixture verification is not a substitute for a staging-app
  pass; the staging environment limitation is disclosed rather than
  claimed as verified.
