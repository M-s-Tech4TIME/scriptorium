# CURRENT-STATE

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused for editorial-panel review

- **Native tables program documentation (0057, 2027-01-01, docs-only;
  implementation not started):** owner approved the full native tables
  program after deep Word/RST/MyST/Sphinx/editor research, with R1–R8
  Option A and R9 owner override Middle (baseline ≠ middle; default cell
  vertical alignment Middle; D14 `baseline`→`middle` when implemented).
  Recorded in `docs/decisions/0057-native-tables.md`,
  `docs/roadmap/native-tables-plan.md`, amendment to 0017 table
  exclusion, `docs/vision.md` ("Word is the floor, not the ceiling"
  principle + committed table program), `docs/ethos.md`, docs index,
  roadmap phases, changelog, session log, and brain. Approved phases:
  (1) core rectangular rich tables in both RST/MyST with canonical
  table/row/cell/header model, rich cell blocks, caption, header/stub
  structure, vertical alignment default middle, existing `textAlign`
  horizontal alignment, static responsive sizing classes, reserved
  invisible `sd-cell` metadata comments, consolidated `scriptorium_theme`
  Sphinx translator with semantic accessible CSP-safe static HTML/CSS,
  official TipTap `3.32.1` table packages + local NodeView/resizing and
  Word-like insert/contextual toolbar/context menu/hover handles/dialogs/
  keyboard/accessibility; (2) required theme-token advanced formatting:
  table style library/options, banding, borders, cell margins/padding
  (no free colour); (3) mandatory committed merge/split/spans with MyST
  research/ruling and RST grid-table fallback; (4) colour-aware
  presentation after an editorial colour system. Docs-only: no schema,
  conversion, database, migration, dependency, CSS, Sphinx extension,
  inline style, or CSP change. Committed `8c8302b` on `dev`; all three
  workflows green on `8c8302b` (lint-type-test `53095454807`, security
  `53095454802`, packaging `53095454744`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.
  Open items: Q-TABLE-C (Phase 1 exact sizing grids/bounds/caption
  limit/metadata keys/class tokens/alignment domain — blocks Phase 1
  coding), Q-TABLE-B (Phase 2 spec), Q-TABLE-A (Phase 3 MyST span
  design; RST proven). M5 remains paused under 0042.

- **Unified list marker layout (0056, 2027-01-01):** owner-approved layout
  refinement on top of decisions 0054/0055 implemented while M5 remains
  paused under 0042; narrowly supersedes only 0055's marker-layout/gutter
  alignment rules and 32px list-root inset clause, preserving all other
  0054/0055 contracts. Both unordered and ordered lists share one per-item
  two-column grid (`grid-template-columns: max-content minmax(0, 1fr)`,
  `column-gap: var(--sd-list-marker-gap)`, `align-items: start`, `margin:
  0`, `position: relative`) with list roots `padding-left: 0` so top-level
  markers start flush at the editable text margin. Each item's own
  `max-content` marker cell sits at column 1/row 1, left-aligned, with
  direct children in column 2 (`min-width: 0`) and a fixed `0.45em`
  marker-to-text gap. Ordered markers grow rightward pushing only their
  item's text, with explicit `counter-increment: list-item` (`reversed`
  unsupported/out of scope); in-flow `0.72em` SVG bullet mask boxes use
  first-line `margin-top` centering, vector bold/italic/underline
  mirroring (`drop-shadow`, `skewX(-12deg)`), and underline `left: 0`.
  Nested `li > :is(ul, ol)` indents `32px` (`var(--sd-s6)` in the theme)
  from the parent item's text column; shared `li > p` 4px rhythm,
  `li:last-child > :last-child` margin reset, and 16px list bottom margin
  keep identical spacing across both families. CSS-only: no schema,
  conversion, database, migration, dependency, Sphinx extension, inline
  style, or CSP change. Tests: frontend format/lint/typecheck/Vitest
  **16 files / 203 tests**/build/audit pass (pre-existing advisories only);
  backend mypy/ruff/format clean, pytest `-W error` **747 passed, 66
  skipped**, only two pre-existing environment TLS hostname failures,
  targeted theme list-style test passes; docs validator and `git diff
  --check` pass; headless Firefox static fixtures + geckodriver geometry
  checks pass (staging-app browser pass constrained and disclosed).
  Decision 0056, changelog, session log, and living docs/brain updated.
  Implementation `82e283e` on `dev`; all three workflows green on `82e283e`
  (lint-type-test `53025624224`, security `53025624101`, packaging
  `53025624233`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. M5 remains paused under
  0042.

- **List rendering refinements (0055, 2026-12-31):** owner-approved
  rendering refinements on top of decision 0054 implemented while M5
  remains paused under 0042; narrowly supersedes only 0054's bullet glyph
  rendering, marker geometry/layout, and split-button styling clauses,
  preserving all other 0054 contracts. All 15 bullet styles now render
  from first-party 16×16 SVG data-URI CSS masks (`--sd-bullet-mask-*`)
  shared byte-for-byte by `.tiptap`, `.sd-article`, and masked gallery
  previews, with uniform `0.72em` optical box, `0.45em` gap, first-line
  vertical centering, and vector bold/italic/underline mirroring
  (`drop-shadow`, `skewX(-12deg)`, positioned underline bar); marker
  layout/gutter geometry was later superseded by 0056. Collapse-equivalent
  spacing is preserved (4px child paragraph gaps, trailing `:last-child`
  margin reset, 16px list bottom margin). Split buttons render as a
  unified 30px bordered shell with transparent segments, visible 1px left
  divider, and active root fill/border/color (`#c7dccf`/`accent-soft`/
  `accent-strong`); `ListStyleMenu.tsx` adds the root `active` class and
  masked bullet preview spans. CSS/UI-only: no schema, conversion,
  database, migration, dependency, Sphinx extension, inline style, or CSP
  change (existing `img-src 'self' data:` permits SVG data-URI masks).
  Tests: frontend format/lint/typecheck/Vitest **16 files / 203 tests**/
  build/audit pass (pre-existing advisories only); backend
  mypy/ruff/format clean, pytest `-W error` **747 passed, 66 skipped**, only
  two pre-existing environment TLS hostname failures, targeted theme
  list-style test passes; docs validator and `git diff --check` pass;
  headless Firefox static fixtures + geckodriver geometry/counter/old-vs-new
  spacing checks pass (staging-app browser pass constrained and
  disclosed). Decision 0055, changelog, session log, and living docs/brain
  updated. Implementation `c8f38af` on `dev`; all three workflows green on
  `c8f38af` (lint-type-test `53001867557`, security `53001867432`,
  packaging `53001867437`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  remains paused under 0042.

- **Ordered and unordered list style library (0054, 2026-12-29):**
  owner-approved full-stack plan and overall-depth auto-cycling ruling
  implemented while M5 remains paused under 0042. Canonical optional
  `listStyle` on `bulletList`/`orderedList` only (absent = automatic
  cycling; explicit defaults stored); 15 bullet and 15 ordered
  family/delimiter styles with `sd-list-*` source/theme classes and
  fail-loud validation. RST/MyST native import/export covers all 15
  ordered marker formats and starts with documented representability
  fallbacks (decimal `start>=0`; alpha/roman `start>=1`; alpha 1–26
  excluding start 9; roman 1–4999 excluding ambiguous single-letter
  starts), RST `•`/`+` bullets with native export for `bullet-disc`/
  `bullet-plus` and class+`-` for the other 13, MyST native `+`/
  decimal-paren and fenced `{rst-class}` for other explicit styles,
  authoritative classes with conflict/unknown/wrong-type failure and
  unrelated non-`sd-list-*` classes ignored per 0047. Trusted first-party
  `scriptorium_lists` Sphinx extension (`theme/scriptorium/lists.py`,
  staged as `scriptorium_lists.py`, loaded after `myst_parser` for MyST)
  derives published `sd-list-*` classes when absent, adds overall-depth
  `sd-depth-1..3` cycle classes, uniform first-paragraph
  `sd-list-marker-bold/italic/underline` classes (including raw HTML
  inline tags), and restores `role="list"`; parallel-safe, no inline
  styles/CSP change/dependency. Editor split-button controls with
  accessible Word-style gallery (`Recent` when non-empty, 15-item library
  grids, `None`), default `•`/`1.` main toggle (apply/remove/convert with
  `listStyle` absent for auto), dropdown exact-style application across
  touched levels leaving untouched nested levels auto, `None` unwrap
  re-anchoring selection/caret, Tab/Shift-Tab sink/lift preserved,
  overall-depth auto cycling (bullets disc→circle→square; ordered
  decimal→lower-alpha→lower-roman modulo 3), CSS counters/`::before`
  marker formatting in `.tiptap`/`.sd-article` mirroring bold/italic/
  underline only for uniformly marked first paragraphs, and browser-local
  Recent storage (`scriptorium-editor-recent-list-styles`, separate
  families, max 5, deduped newest-first, invalid values ignored). No
  database migration, new dependency, inline style, or CSP change.
  Local gates: backend mypy/ruff/format clean; pytest `-W error`
  **747 passed, 66 skipped**, only two pre-existing environment TLS
  hostname failures; frontend format/lint/typecheck/Vitest **16 files /
  202 tests**/build/audit pass (pre-existing warnings/advisories only);
  docs validator and `git diff --check` pass; browser verification
  unavailable (Firefox/Playwright launch constrained), disclosed.
  Implementation `aa8fef5` on `dev`; all three workflows green on
  `aa8fef5` (lint-type-test `52546899744`, security `52546899602`,
  packaging `52546899596`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  remains paused under 0042.

- **Craft ethos documentation (2026-12-28, docs-only):** added
  `docs/ethos.md` recording the owner's companion craft ethos beside
  `docs/vision.md`: we value unique, niche usability, accessibility, and
  feature enrichment most when it closes a real gap or bridges two things
  that should have been connected, and we take no shortcuts — those
  bridges must be perfect, native, efficient, and robust. It is explicitly
  not a Standing Rule, numbered principle, or gate, grants no approvals,
  and is a living compass for owner-approved work. Linked from
  `docs/vision.md`, `docs/README.md`, `project-details.md`, and
  `docs/roadmap/phases.md`; changelog and session log recorded. Docs-only;
  no code, dependency, schema, migration, workflow, published-theme,
  Sphinx extension, or M5 change. M5 remains paused under 0042.

- **Editorial UI feedback corrections (0053, 2026-12-27):** owner-approved
  editorial UI feedback implemented while M5 remains paused under 0042.
  Decision 0053 narrowly supersedes only 0052's custom Special Indent
  glyph clause and refines 0050/0051 Paragraph dialog presentation; all
  other 0052/0051/0050/0047 contracts and preserved default metrics
  remain in force. Changes: official Tabler `IconMenuDeep` (18px,
  `.tabler-icon-menu-deep`, paths `M4 6h16`/`M7 12h13`/`M10 18h10`)
  replaces local `SpecialIndentIcon`/`tabler-icon-special-indent`;
  Contents panel split into fixed `.tree-head` (Contents/Add/collapse)
  and scrollable `.tree-body` (tree/errors/empty/root drop);
  published-sidebar-style collapse/expand with `PanelToggle.tsx`
  (`IconLayoutSidebarLeftCollapse`/`IconLayoutSidebarLeftExpand`, ARIA
  wiring, `panel-collapsed` grid transition `0.22s ease`, delayed
  visibility), focus handoff, editor-scoped `localStorage` key
  `scriptorium-editor-panel-open` (`"open"`/`"closed"`, fail-open
  `try/catch`), floating 34×34 expand overlay in `.editor-viewport`
  before `.editor-scroll` below menu/dialog z-index and available in
  loading/empty/document-error states, narrow ≤760px keeps stacked panel
  expanded while hiding toggles, History drawer unchanged; Paragraph
  dialog ~720px wide with two equal desktop columns/single narrow column,
  fixed per-field message slots (one line desktop/two narrow) via
  `DialogField` with `aria-describedby`, approved persistent hints
  switching to exact validation `role="alert"` errors without layout
  shift, symmetric `1rem` divider spacing. Tests: frontend format/lint/
  typecheck/Vitest **13 files / 167 tests**/build/high audit pass; docs
  validator and `git diff --check` pass; staging browser verification
  pass (panel scroll/collapse/persistence/focus/overlay/z-index/narrow
  and dialog layout/hints/errors/divider/narrow; published preview
  unchanged; only pre-existing `/favicon.ico` 404 noise).
  Frontend-only/UI-only; no schema/backend/conversion/migration/
  dependency/published-theme/Sphinx extension/inline style/CSP change.
  Implementation `308cf7c` on `dev`; all three workflows green on
  `308cf7c` (lint-type-test `52124113801`, security `52124113789`,
  packaging `52124113779`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit.

- **Paragraph formatting toolbar corrections (0052, 2026-12-26):**
  owner-approved editorial-panel corrections implemented while M5 remains
  paused under 0042. Decision 0052 narrowly supersedes only 0051's
  toolbar-order clause; all other 0051/0050/0047 contracts and preserved
  default metrics remain in force. Changes: custom Tabler-style
  first-line-indent Special Indent trigger glyph (local inline SVG paths
  `M4 7h3`/`M9 7h11`/`M4 12h16`/`M4 17h16`, class
  `tabler-icon-special-indent`, replacing `IconPilcrowLeft`); Paragraph
  formatting order `Decrease paragraph indent` → `Increase paragraph
  indent` → `Special indent` → `Line and paragraph spacing`; Special
  Indent trigger active treatment matches other active controls
  (`active`/accent-soft) and actual uniform selection state (`First
  Line`/`Hanging` active; `None`/unset/invalid/mixed inactive); Special
  Indent menu surface matches the spacing menu; all four toolbar
  dropdowns non-modal (no body scroll lock/`pointer-events: none`;
  wheel/touchpad scrolling over the editorial page works while open;
  outside click closes retaining clicked-target focus; Escape/item
  selection/trigger close restore editor focus). CSS parity regression
  test added; source `styles.css` already matched the approved rules
  (stale Vite dev-server CSS caused the staging mismatch, resolved by
  restarting the dev server). Tests: frontend format/lint/typecheck/
  Vitest **13 files / 152 tests**/build/high audit pass; docs validator
  and staging browser verification pass (published preview unchanged;
  only pre-existing `/favicon.ico` 404 noise). UI-only; no schema/
  backend/conversion/migration/dependency/stylesheet/published-theme/
  Sphinx extension/inline style/CSP change. Implementation sequence on
  `dev`: `f1c2193` (feature) + `db802f6`/`4c56fb3` (test-only async
  toolbar-menu close race fixes) + `de14766` (test-only code-block
  language popover wait fix after post-promotion `main` CI run
  `51885547699` frontend job `160414758118` exposed the same deferred
  FocusScope close-auto-focus race; no product behavior change); all
  three workflows green on `de14766` (lint-type-test `51886254008`,
  security `51886253976`, packaging `51886254011`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit.

- **Paragraph formatting refinements (0051, 2026-12-25):** owner-approved
  refinements from editorial feedback 1–5 implemented while M5 remains
  paused under 0042. Supersedes only 0050's deferred Exactly/At least
  clauses and its toolbar/menu/dialog clauses; all other 0047/0050
  contracts (six base attrs, grids, omission/retention, class encoding,
  deterministic combined export order, section heading-child scoping,
  line-block first-line indent, additive spacing workaround,
  mixed/edit-only/Reset/OK/Cancel/Escape/validation/focus/read-only
  behavior, preserved default metrics) remain in force. Changes:
  dynamic `Add`/`Remove Space Before/After Paragraph` toggles (Remove only
  when every selected block has explicit positive spacing on that side;
  Add sets `1rem`, Remove sets explicit `0`; unset defaults are not
  positive; mixed/partial selections normalize to Add then Remove);
  toolbar order `Decrease paragraph indent` → `Special indent` dropdown
  (`None`/`First Line`/`Hanging`; None clears `textIndent`, First↔Hanging
  flips sign preserving valid per-block magnitude, absent/invalid defaults
  to `0.5rem`, mixed inactive) → `Increase paragraph indent` → `Line and
  paragraph spacing` dropdown; standalone Paragraph formatting dialog
  button removed (dialog remains via `Line Spacing Options…`); ribbon line
  menu keeps Theme default + presets 1/1.15/1.5/2/2.5/3 and clears all
  three line attrs; Word-style dialog modes Theme default/Single/1.5
  lines/Double/At least/Exactly/Multiple with `At` enabled for At least/
  Exactly/Multiple (defaults 1.5rem/1.5rem/1) and disabled/implied for
  fixed presets; canonical `lineHeight` 1–3 (0.05) kept plus mutually
  exclusive `lineHeightAtLeast`/`lineHeightExact` 0.25–4 rem (0.25 steps;
  16 classes each) with fail-loud conflicts/off-grid/wrong-node
  `ConversionError`/422 across canonicalize/import/export/tree
  validation; 155 → 187 static classes; CSS `Exactly` rem line-height and
  documented `At least` `max(<value>rem, 1.2em)` approximation; alignment
  actions apply to all selected nested paragraph/heading blocks in one
  undoable transaction with uniform-only active state and none for mixed
  selections; shared `selectedBlocks.ts` collector. Living
  owner-governed defaults principle recorded in 0051 and `docs/vision.md`:
  absent attrs follow current Scriptorium defaults, explicit attrs remain
  overrides, new controls are opt-in, and changing defaults requires
  owner-approved decision/docs/tests/changelog; body 17px/1.65, headings
  1.25/existing margins, existing paragraph/list/quote margins, zero
  default indent/text-indent, left alignment, Special Indent None, and
  theme-default line spacing preserved. Tests: frontend **13 files / 150
  tests** plus format/lint/typecheck/build/high audit pass; backend
  targeted **350 passed, 6 skipped** with `-W error`; ruff/format/mypy
  clean; full local pytest shows only the two pre-existing local TLS
  redirect config failures; docs validator and staging browser
  verification pass; implementation `9e2afa9` on `dev`; all three
  workflows green on `9e2afa9` (lint-type-test `51742524169`, security
  `51742524173`, packaging `51742524199`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.
  No migration, new dependency, Sphinx extension,
  inline style, or CSP change. Still deferred/unapproved: same-style
  spacing checkbox, pagination controls, page layout/print/PDF, M5.

- **Paragraph formatting (0050, 2026-12-24):** owner-approved editorial
  batch implemented while M5 remains paused under 0042. Adds CSS-native
  relative `indentStart`/`indentEnd` (0–6 rem, 0.25 steps; zero omitted),
  `textIndent` (±0.25–4 rem, 0.25 steps; zero omitted),
  `spaceBefore`/`spaceAfter` (0–4 rem, 0.25 steps; explicit 0 retained),
  and `lineHeight` (1–3, 0.05 steps; explicit 1 retained) on
  `paragraph`/`heading` only, including nested blocks. `null`/absent
  normalizes to unset; wrong node types, invalid types, non-finite/off-grid/
  out-of-range values raise `ConversionError` → HTTP `422` on save,
  restore, and export, while the editor canonicalizer preserves invalid
  values for fail-loud server rejection. Backend: `conversion/tiptap.py`
  owns `FORMAT_ATTRS`, canonical validation, 155-entry
  `FORMAT_CLASS_TABLE`, combined class parsing/encoding, and recursive
  tree validation; `import_doc.py` maps combined alignment/formatting
  classes (order-independent, section heading classes heading-only,
  line-block paragraph classes to the resulting paragraph, fail-loud
  unknown/conflicting/malformed/off-grid classes); `export_rst.py`/
  `export_myst.py` emit one deterministic combined `rst-class` directive
  in order alignment → indentStart → indentEnd → textIndent → spaceBefore
  → spaceAfter → lineHeight. `scriptorium.css` publishes all 155 scoped
  rules using logical inline margins, `text-indent` (including
  `.line-block > .line:first-child`), unitless `line-height`, and the
  additive spacing workaround: explicit `spaceBefore`/`spaceAfter` zeroes
  that side's base margin and applies block padding so adjacent explicit
  values add; explicit `0` clears that side while unset sides retain
  existing theme margins/defaults (1.65 body / 1.25 headings when
  `lineHeight` unset). Frontend: `paragraphFormat.ts` model/grid/155-class
  table/canonicalizer; local `paragraphFormatExtension.ts` parsing/
  rendering classes and set/reset/adjust-indent commands;
  `paragraphFormatDialog.tsx` Indentation (`Before text`, `After text`,
  `Special` None/First line/Hanging, `By`) + Spacing (`Before`, `After`,
  line preset/custom) dialog with mixed display, edit-only application,
  blank spacing = theme default while explicit 0 retained, unchanged
  untouched mixed fields, First line/Hanging empty `By` → 0.5 rem,
  Special not auto-adjusting Before text, Reset clearing formatting but
  not alignment, atomic OK, Cancel/Escape discard, inline validation
  disabling OK, focus restore, and no duplicated alignment controls;
  `EditorSurface.tsx` adds the `Paragraph formatting` group after `Text
  alignment` with quick decrease/increase indent (`±0.5` rem, clamp
  0–6), `Line and paragraph spacing` menu (`Theme default`, presets
  1/1.15/1.5/2/2.5/3, `Add Space Before Paragraph` → 1 rem,
  `Remove Space After Paragraph` → 0, `Line Spacing Options…`), and
  dialog button; formatting controls hidden read-only; `ui.tsx` adds
  ref-capable `Input` and Modal focus callbacks. `styles.css` mirrors all
  155 rules under `.tiptap`. Tests: backend targeted **283 passed,
  6 skipped** with `-W error` (DB-gated API 422 coverage skips locally,
  runs in CI), ruff/format/mypy strict clean, full local pytest 494
  passed/66 skipped with only the two pre-existing TLS redirect config
  failures; frontend format/lint/typecheck, **13 files / 136 tests**,
  production build, high audit pass (same two dev-only moderate minimatch
  advisories); docs validator passes; staging browser verified quick
  indent computed style (0.5 rem), spacing menu, dialog focus/Hanging
  default/inline error/OK disable, combined RST directive, and published
  CSS rules parsing/loading (only pre-existing `/favicon.ico` 404 noise).
  Decision 0050, changelog
  `docs/changelog/2026-12-24-paragraph-formatting.md`, session log,
  vision (capabilities through 0050 plus aspirational continuous vs
  paginated/page-layout/A4/margins/headers-footers/page-breaks/print/PDF
  direction, none implemented), technology/architecture/threat/structure/
  onboarding/roadmap/conversion/history/docs index and brain updated.
  Implementation `25f86b5` on `dev`; all three workflows green on
  `25f86b5` (lint-type-test `51640730535`, security `51640730622`,
  packaging `51640730521`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. No
  migration, new dependency, Sphinx extension, inline style, or CSP
  change. Deferred at 0050 (Exactly/At least line modes and
  toolbar/menu/dialog refinements later approved by 0051): same-style
  spacing checkbox, pagination controls, and all
  page-layout/print/PDF behavior. M5 remains paused under 0042.
- **Live code-block highlighting (0049, 2026-12-24):** owner-approved
  editorial follow-up implemented while M5 remains paused under 0042. The
  approved server-side Pygments + frontend ProseMirror decoration design
  supersedes only decision 0046's no-live-editor-coloring clause; all other
  0046 behavior (41-language allowlist + Code, manual picker, aliases,
  chrome/copy, labels) and 0047 alignment remain preserved. Backend:
  `Pygments==2.21.0` promoted to a direct exact pin in
  `backend/pyproject.toml` (already pinned in all locks; no other package
  change); `app/highlighting.py` tokenizes with canonical 41-language
  validation, lexer flags `stripnl=False`/`stripall=False`/
  `ensurenl=False`, `HtmlFormatter(nowrap=True, style=ScriptoriumStyle)`
  CSS classes, exact source round-trip verification, and the approved
  100,000-character cap; `POST /api/v1/highlight` (bearer-authenticated,
  no DB) returns inert JSON token segments `{text, class}` only, rejecting
  noncanonical/unknown languages and oversize code with `422` and missing
  auth with `401`. Frontend: `api.highlightCode`; `codeHighlight.ts`
  plugin registered by `ScriptoriumCodeBlock` with 120 ms debounce,
  stale/out-of-order response ignoring, response language/text/CSS-class
  validation, plain-text fallback on failure/mismatch/oversize, no
  request for Code/empty/oversize, per-block id preservation across
  unrelated edits, meta-only decoration transactions (`docChanged`
  absent; selection/copy/undo/redo/dirty/save and canonical plain-text
  JSON untouched), load/typing/language-change/read-only highlighting,
  and timer/session cleanup on destroy. `styles.css` mirrors all 56
  published Pygments token selectors under `.tiptap .sd-cb` (including
  `.hll`, `.n-Deleted`, `.n-Inserted` and multi-class token members);
  `typography.test.ts` pins exact palette/declaration parity and drops the
  old no-span assertion. Published artifacts remain fully static with
  build-time Pygments highlighting and no API dependency. Tests:
  `test_highlighting.py` (all 41 language exact round-trips, Python/
  multi-class YAML tokens, canonical/unknown rejects, exact cap/oversize,
  pin/lock assertions, 401/200/422 API) + `test_theme_build.py` published
  HTML vs endpoint per-character class parity (newlines normalized);
  frontend `codeHighlight.test.tsx` (load/read-only/language change/Code/
  oversize/debounce/stale/fallback/meta-only JSON+selection/multi-class/
  undo-redo/destroy). Verification: backend targeted 70 passed with
  `-W error`, ruff/format/mypy strict clean, full local pytest 427
  passed/65 skipped with only the two pre-existing TLS redirect config
  failures; frontend
  format/lint/typecheck, **12 files / 111 tests**, build, high audit pass;
  docs validator passes; staging browser verified live highlighted
  code-block spans whose computed colors match the real published Sphinx
  preview (only pre-existing favicon 404). Decision 0049, changelog
  `docs/changelog/2026-12-24-live-code-highlighting.md`, session log,
  technology/compatibility/architecture/threat/structure/onboarding/
  roadmap/vision/conversion/history/docs index and brain updated.
  Implementation `4baa28f` on `dev`; all three workflows green on
  `4baa28f` (lint-type-test `51403269016`, security `51403269135`,
  packaging `51403269042`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. No
  migration; no frontend package change; M5 remains paused under 0042.
- **Text alignment (0047, 2026-12-22):** owner-approved editorial batch
  implemented while M5 remains paused under 0042. Paragraph/heading
  alignment (including nested blocks) via four icon-only toolbar buttons
  (`Left align`, `Center align`, `Right align`, `Justify`) in a dedicated
  `Text alignment` group after Paragraph/Admonition, with `aria-pressed`
  active state, keyboard/focus restore, and left clearing the attribute.
  Local `TextAlignExtension` parses `.sd-align-*` classes and inline
  `style.textAlign`, renders alignment classes, and adds set/unset
  commands; no new dependency. Canonical `textAlign` is allowed only on
  `paragraph`/`heading` with `left|center|right|justify`; `left`/null/
  absent is omitted, and any other value or `textAlign` on another node
  (including `doc`/`listItem`) raises `ConversionError` → HTTP `422`;
  exporters recursively validate the raw tree, and the editor preserves
  empty/unknown values for fail-loud server rejection. RST emits
  `.. rst-class:: sd-align-center|sd-align-right|sd-align-justify` with
  correct indentation; MyST emits fenced `` ```{rst-class} sd-align-* ``
  (never `{class}`); import maps paragraph/heading classes including
  section/document/subtitle heading containers to heading-only
  `textAlign`, normalizes `sd-align-left` to default, and fails loudly
  on conflicting or unknown classes on paragraphs/headings/containers
  while unrelated node types keep existing import behavior. Disclosed
  importer heading-level fix offsets section depth beneath a document
  title/subtitle; regression test
  `test_import_heading_levels_under_document_title_and_subtitle`.
  Published `scriptorium.css` scopes `.sd-align-*` rules (paragraphs,
  line-blocks, headings, and section heading-child-only selectors);
  editor `styles.css` mirrors `.tiptap .sd-align-*` parity and
  `typography.test.ts` pins both. Tests: backend targeted **216 passed,
  5 skipped** (DB-gated API skips locally, runs in CI); full local pytest
  365 passed/65 skipped with only the two pre-existing TLS redirect
  config failures; ruff format/check + mypy strict (97 files) clean;
  frontend format/lint/typecheck, **11 files / 99 tests**, build, high
  audit pass; browser verified toolbar order/aria/active states/keyboard/
  focus/nested blocks/Ctrl+S/RST+MyST previews/imports/invalid-class 422/
  reload; published artifact computed styles verified scoped alignment.
  Decision 0047, changelog, technology/architecture/threat/structure/
  onboarding/roadmap/history/docs index and brain updated. No migration;
  no new dependency; 0034 theme fallback and document defaults preserved.
  Implementation `b47a107` plus test-only CI fixes `39c866e` and
  `abf8ef5` on `dev`; all three workflows green on `abf8ef5`
  (lint-type-test `51095719004`, security `51095719122`, packaging
  `51095719273`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. M5 remains paused under
  0042.

- **Security dependency update (0048, 2026-12-22):** owner-approved full
  security update prerequisite to 0047. Frontend dev/test lock only:
  `parse5` 8.0.1 → 8.1.1 (fixes high GHSA-wp8c-jm64-5g84 via
  `jsdom@30.1.3`) with required transitive `entities` 8.1.0 → 9.0.0;
  no `package.json` change. Backend engine set across
  `backend/pyproject.toml`, `packaging/build-requirements.in`, and all
  three app/prod/build locks regenerated with `uv 0.14.0`:
  `docutils` 0.22.4 → 0.23.2 (CVE-2026-144963 / CVE-2026-144966),
  `myst-parser` 5.1.0 → 5.2.1 (lifts `<0.23` cap),
  `markdown-it-py` 4.2.0 → 4.4.0, `mdit-py-plugins` 0.6.1 → 0.8.0;
  Sphinx stays 9.2.0. `build-venv.sh` proof and
  `test_packaging.py` assertions updated; manual probe script/workflow
  now targets `docutils==0.23.2`. No suppressions; both blocking audit
  gates unchanged: `pip-audit --strict` clean on all three locks,
  `npm audit --audit-level=high` passes (two existing dev-only moderate
  `minimatch` advisories remain). Manual `docutils==0.23.2` probe passed
  (`-W error`); local backend full pytest 365 passed/65 skipped with only
  the two pre-existing TLS redirect config failures; ruff format/check +
  mypy strict (97 files) clean; frontend `npm ci`, format/lint/typecheck,
  Vitest, build, high audit pass; docs validator passes. Decision 0048,
  changelog, technology/operations/history/docs index and brain updated.
  Implementation commit `ee29627`; all three workflows green on `ee29627`
  (lint-type-test `51090304709`, security `51090304612`, packaging
  `51090304473`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. No migration; no new
  direct package; M5 remains paused under 0042.

- **Code-block language selection (0046, 2026-12-21):** owner-approved
  follow-up to the vision record, implemented while M5 remains paused
  under 0042. Curated 41-language canonical allowlist + **Code** (no
  language) with approved friendly labels; 15 approved source aliases
  (`py`, `js`, `yml`, `sh`, `ps1`, `postgres`, `c++`, `cs`,
  `restructuredtext`, `md`, `tex`, `docker`, `make`, `proto`) normalize
  on import, canonical ids are case-insensitive, `text`→Code, and
  `default`/`none` fail loudly. Canonical `codeBlock.attrs.language`
  accepts exact canonical ids only (absent/null/empty omitted); unknown,
  non-string, alias, uppercase, or `default`/`none` values raise
  `ConversionError` → HTTP `422`; exporters re-validate; RST/MyST import
  accepts only `[]`/`['code']`/`['code', token]` and fails on unknown
  tokens/extra classes. New `conversion/languages.py` centralizes the
  allowlist/aliases/errors. Editor `codeLanguages.ts` +
  `codeBlockExtension.tsx` extend the direct exact
  `@tiptap/extension-code-block@3.32.1` pin with a custom NodeView
  mirroring published `.sd-cb` chrome (code icon, language badge/button,
  copy button, non-editable header), searchable Radix combobox
  (`Search languages`, placeholder `Search languages…`, 42 options,
  checked current, Code clears, keyboard navigation/focus restore),
  copy success check, static read-only badge, and alias-normalizing fence
  input rules preserving unknown tokens; no live syntax coloring (that
  clause superseded by 0049 live highlighting). Theme
  `scriptorium.js` `LANG_NAMES` maps all 41 canonical ids to approved
  labels and keeps legacy `myst`; published Pygments highlighting and
  outer `highlight-<lang>` + inner `highlight` wrapper contract remain.
  `typography.test.ts` pinned code-chrome CSS parity and asserted no
  `.sd-syn-` token styling in the editor (replaced by the 0049 token
  palette parity test). No database migration and no
  new package (only direct exact pin of the already-installed TipTap
  extension). Tests: backend targeted **183 passed** (roundtrip +
  theme label/build), ruff check/format + mypy strict clean; full local
  pytest 331 passed/64 skipped with only the two pre-existing TLS
  redirect config failures; DB-gated API 422 regressions skip locally
  and run in CI. Frontend gates: format/lint/typecheck, **10 files / 83
  tests**, production build, high audit pass (same 2 moderate minimatch
  advisories); docs validator passes; browser verified chrome/combobox/
  keyboard/focus/filtering/Code clear/copy/read-only/no syntax spans and
  RST/MyST save round-trips with a mocked API calling the real
  converters. Decision 0046, changelog, technology/architecture/threat/
  structure/onboarding/roadmap/history/docs index and brain updated.
  Legacy stored canonical documents with non-approved languages now fail
  loudly on save/export/build; the picker is the repair path.
  Implementation commit `192ae17`; all three workflows green on `192ae17`
  (lint-type-test `50856701860`, security `50856701843`, packaging
  `50856701848`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit.

- **Vision documentation (2026-12-21, docs-only):** added `docs/vision.md`
  recording the owner's native Microsoft Word-like authoring vision with
  Sphinx as the engine: core promise, mandatory editor → canonical TipTap
  JSON → RST/MyST → Sphinx `-W` → published HTML/CSS/JS translation
  contract, current capability map through 0045, owner-approved next
  batches (code-block language selection, text alignment), aspirational
  future directions, non-goals, and Rule 2/6/8 guardrails. Linked from
  `docs/README.md`, `docs/roadmap/phases.md`,
  `docs/brain/PROJECT-SUMMARY.md`, and `project-details.md` §1 (owner
  brief preserved). Brain, history, session log, changelog updated. No
  code/dependency/schema/migration/M5 change; docs validator passes.
  Implementation commit `5e01385`; all three workflows green on `5e01385`
  (lint-type-test `50847045948`, security `50847045519`, packaging
  `50847045495`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. Next approved batches:
  0046 code-block language selection, then 0047 text alignment; M5
  remains paused under 0042.

- **Editorial panel feedback batch 3 (0045, 2026-12-20):** owner feedback
  implemented during editorial-panel review. Toolbar order is icon-only
  `Heading level` H1–H6 dropdown → standalone `Paragraph` button →
  icon-only `Admonition` dropdown (all labels/titles/`aria-pressed`/focus
  restoration preserved). Callouts: one canonical `admonition` node
  `{type, attrs:{kind, title?}, content}` for all 11 published kinds
  (`note`, `seealso`, `tip`, `hint`, `important`, `attention`, `caution`,
  `warning`, `danger`, `error`, generic `admonition`); typed kinds omit
  title, generic requires a trimmed single-line non-empty plain-text title;
  headings rejected at any depth; empty admonitions dropped; nesting
  allowed; invalid canonical shapes raise `ConversionError`. Editor UI
  (`admonitions.ts`, `admonitionExtension.ts`, `EditorSurface.tsx`):
  11-kind menu with icon+label, active-kind reflection, in-place
  conversion preserving body, `Remove admonition` unwrap (nested/sole
  callout), cursor insertion, generic inline auto-focused/selected title
  input labelled `Admonition title` with default `Admonition`, empty
  validation `Enter a title for the admonition.`, blur restore, static
  typed/read-only titles. `styles.css` mirrors the current published
  callout palette/structure for all 11 kinds incl. current danger
  wine/plum/skull; `typography.test.ts` pins parity. Backend conversion:
  RST/MyST import+export for all 11 kinds incl. nested/list/quote/code/
  image/CJK; MyST `colon_fence` + `seealso` registration without Sphinx;
  dynamic fences, title escaping, RST blockquote `..` marker; import
  disables file insertion/raw, rejects `{eval-rst}`, fails on docutils
  `level >= 2` (previously ≥3), scopes directive registry; version-change
  directives/aliases and `:collapsible:` excluded/fail loudly.
  `ConversionError` lives in `conversion/tiptap.py`; invalid canonical
  TipTap and save/import/restore conversion errors return HTTP `422`.
  Tests: backend targeted **99 passed** (roundtrip + theme build), ruff
  check/format + mypy strict clean; full local pytest only the two
  pre-existing TLS redirect config failures; DB-gated API test skips
  locally. Frontend gates: format/lint/typecheck, **9 files / 69 tests**,
  build, high audit pass (same 2 moderate minimatch advisories; no new
  dependency); docs validator passes; browser verified toolbar/menu/
  insert/convert/remove/title validation/read-only/round-trip/security 422
  with a mocked API calling the real converters. Decision 0045, changelog,
  technology/architecture/threat/structure/onboarding/roadmap/history/docs
  index and brain updated. No DB migration. M5 remains paused under 0042.
  Implementation commit `278b76d`; all three workflows green on `278b76d`
  (lint-type-test `50714172535`, security `50714172613`, packaging
  `50714172529`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit.

- **Editorial panel feedback batch 2 (0044, 2026-12-19):** owner feedback
  implemented during editorial-panel review. Toolbar:
  `EditorSurface.tsx` adds a standalone icon-only `Paragraph` (Pilcrow)
  button with `aria-pressed`, immediately before the icon-only
  `"Heading level"` Radix dropdown (H1–H6 only; generic `IconHeading` in
  paragraphs, active `Hn` in headings, focus restored). Tree:
  `TreePanel.tsx` + `treeMove.ts` add dnd-kit pointer/touch drag
  organization (grip handles when editing, overlay, three drop zones per
  row, root-end area, collapsed-target auto-expand, subtree blocking) and
  an explicit keyboard move mode (Space/Enter grab, arrows target/placement,
  Enter/Space drop, Escape cancel, focus return, live announcements); moves
  send one `PATCH` with `parent_id` + 1-based `position`, skip no-ops,
  update the cache optimistically with rollback/error banner, and
  invalidate `["tree", grimoireId]`. Header: icon-only `.back-link` to
  `/a/{athenaeum_id}` (`"Back to athenaeum"`); `"Library"` text removed.
  Copy uses Athenaeum/Grimoire/chapter/folio vocabulary and approved
  copy; `"Librarian"` and internal identifiers unchanged. New exact
  dnd-kit pins `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`,
  `@dnd-kit/utilities@3.2.2` (MIT; no NOTICE change); no backend API/
  schema/conversion/theme change, plus backend regression test
  `test_node_patch_combined_reparent_and_position`. Local gates: frontend
  format:check, lint, typecheck, **8 files / 53 tests**, build, high
  audit pass (same 2 moderate minimatch advisories remain); backend ruff
  check/format, mypy strict, and `pytest tests/test_tree_api.py -q`
  (5 tests) pass; docs validator passes; staging browser verified
  vocabulary, back link, Paragraph/heading menu, pointer drag
  before/inside/after/root-end + auto-expand + overlay + PATCH payloads,
  keyboard move mode/drop/cancel/focus return. Decision 0044, changelog,
  frontend docs/module notes, structure/onboarding/roadmap/history/docs
  index updated. M5 remains paused under 0042. Implementation commit
  `b95c8fb`; all three workflows green on `b95c8fb` (lint-type-test
  `50443638111`, security `50443638824`, packaging `50443638184`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final
  `dev` closeout commit.

- **Editorial panel feedback batch 1 (0043, 2026-12-19):** owner feedback
  during editorial-panel review implemented. `frontend/src/editor/EditorSurface.tsx`:
  inline code uses `IconCode`, code blocks use `IconCodeblock`; repetitive
  H1–H3 buttons and native text-style `<select>` removed; text style is an
  icon-only Radix `DropdownMenu` (Pilcrow for Paragraph + H1–H6 icons,
  accessible labels/checked state, focus restored on close); StarterKit
  heading levels expanded to 1–6. `frontend/public/fonts/` adds
  byte-identical published-theme `inter-latin.woff2`,
  `inter-latin-italic.woff2`, and `OFL-Inter.txt`; `frontend/src/styles.css`
  adds local `@font-face` (100–900 normal/italic), published sans/mono
  stacks, heading-trigger/menu styles, and `.tiptap` typography mirrored to
  `.sd-article` (17px/1.65 Inter and ink; weight-800 H1–H6 sizes/margins;
  paragraph/list spacing; dark blockquote; inline-code chip; bordered dark
  pre with 30rem max height; link/blockquote-link colors; rule). New tests
  `EditorSurface.test.tsx` + `typography.test.ts`; `test/setup.ts` adds
  jsdom Range layout polyfills. Local gates: frontend format:check, lint,
  typecheck, **6 files / 27 tests**, build (fonts copied), high-severity
  audit pass (2 documented moderate minimatch advisories remain); docs
  validator passes; staging browser verified distinct icons, icon-only
  Paragraph+H1–H6 menu, H6 application/trigger/focus/undo, local Inter
  loading (only pre-existing `/favicon.ico` 404). Decision 0043, changelog,
  NOTICE, frontend docs/module notes, structure/onboarding/roadmap/history
  updated. No backend/conversion/schema/theme/package/lockfile change. M5
  remains paused under 0042. Implementation commit `e8773eb`; all three
  workflows green on `e8773eb` (lint-type-test `50435326790`, security
  `50435326783`, packaging `50435326787`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.

- **M5 planning/decisions (0042, 2026-12-18) — approved, NOT implemented,
  paused for owner editorial-panel review:** owner approved all
  Q-M5-A…M rulings as recommended. The complete binding contract is
  `docs/decisions/0042-m5-signed-packages.md`; the approved execution map
  is `docs/roadmap/m5-packaging-plan.md`; decision 0002 was amended
  (distro gate baseline: Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL
  9 proxy, Fedora 45; dropped EOL openSUSE Leap 15.6 and Fedora 41/43).
  Summary: offline Ed25519 primary + signing subkey in protected GitHub
  `release` Environment (required reviewer, tag-only rule); `VERSION` +
  bump sync to pyproject/package.json + annotated `vX.Y.Z` tags with
  tag==VERSION + env approval, first `v0.1.0`; CycloneDX 1.6 SBOM per
  package via cyclonedx-py 9.0.2 + cyclonedx-npm 7.0.1 + syft 1.58.0
  merged by cyclonedx-cli 0.33.1; bundled Redis 8.10.2 under RSALv2 with
  license/NOTICE + blocking license allowlist (MIT, BSD-2/3, Apache-2.0,
  ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain) + Redis
  exception; GitHub OIDC attestations (attest-build-provenance v4.2.2 +
  attest-sbom v4.1.0); lintian 2.122.0+deb13u1 + rpmlint 2.10.0 failing on
  errors and warnings with justified expiring allowlists; GitHub Releases
  only (static APT/YUM repo deferred); amd64 only (arm64 deferred);
  `docs/admin/*.md` guide packaged to `/usr/share/doc/scriptorium/admin/`
  absorbing/replacing docs/operations/*; GPG-signed `SHA256SUMS` +
  `rpmsign` RPM headers (no `debsigs`); pins nfpm 2.49.2, syft 1.58.0,
  cyclonedx-py 9.0.2, cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint
  2.10.0, lintian 2.122.0+deb13u1, attest actions v4.2.2/v4.1.0,
  upload/download-artifact v7.0.2/v8.0.2 with all actions SHA-pinned;
  full build+SBOM+lint+clean-install ×4 matrix every push/PR with caching.
  No code, package metadata, workflow, or dependency pin changed in this
  tranche (docs/brain only). Owner-side prerequisites before first signed
  release: protected `release` Environment, offline primary + signing
  subkey secrets, public key/fingerprint, `v*` tag protection, local `gh`
  auth. **Next:** owner reviews the already-built editorial panel; resume
  M5 implementation only after owner says so. Deferred/separation:
  static signed APT/YUM repository, arm64, openSUSE/Ubuntu 26.04/RHEL 10,
  cosign, debsigs, Sphinx HTML guide, Redis replacement; SEO controls
  remain a separate future phase. Recorded in docs-only commit `557d889`;
  all three workflows green on `557d889` (lint-type-test `50332503518`,
  security `50332503382`, packaging `50332503484`); `main` fast-forwarded
  to the final `dev` closeout commit.

- **Page-level path aliases (0041, 2026-12-18):** owner-approved phase
  implemented. Migration `0011pagealiases` creates `page_aliases`
  (Athenaeum-scoped old docname → node or grimoire master; path regex +
  target XOR checks; unique `(athenaeum_id, path)`; cascading FKs).
  `app/serving/paths.py` mirrors sourcegen docnames (leaf `index` →
  `index-p`, raw ancestors, master `{book}/index`). `app/page_aliases.py`
  locks the grimoire, snapshots docnames, records aliases on path-changing
  node slug/re-parent edits (node + moved descendants) and grimoire slug
  renames (all nodes + master), upserts/retargets freed paths, drops
  old-site aliases without creating target aliases on cross-Athenaeum
  moves, and resolves targets to their current docname. Serving falls
  back only in `latest`/`stable` after auth and real-file miss; requires
  the target to exist in the same resolved build artifact; returns a
  relative `308` under the current canonical public slug in the same
  channel with query preserved; public `no-cache` / private 0036 headers;
  chains flatten; deletion cascades (no page tombstones); numbered
  `/b/{n}/` builds are immutable and alias-free. Editorial/Full backups
  include the optional additive `page_aliases` field/count; restore
  validates path syntax/duplicates/XOR/target existence/count parity and
  remaps target ids; legacy archives without it restore empty; CLI
  `verify` checks paths and Athenaeum ownership. Frontend change is only
  the rename-dialog hint copy (+ `TreePanel.test.tsx`). New tests:
  `test_page_aliases.py` (path/sourcegen parity), `test_page_aliases_live.py`
  (mutations), `test_page_aliases_serving.py` (live serving),
  `test_page_aliases_backup.py` (backup/restore/CLI), migration table
  check. Local fresh-schema gates with live PG18.6/Redis: backend **253
  passed** (`-W error`), ruff check/format and mypy strict clean;
  frontend typecheck/lint/format check/**20 tests**/build/audit pass;
  docs validator and `pip-audit --strict` pass. Docs: decision 0041,
  plan, architecture/threat/roadmap/history/onboarding/structure/index/
  changelog/brain, plus approved drift fixes (overview unit count,
  frontend module notes, 0039/0040 session logs). Implementation
  `4e1bf16`; the first CI run failed `lint-type-test` on ruff format of
  `alembic/versions/0011_page_aliases.py`, fixed in `0a4685f`. All three
  workflows are green on `0a4685f` (lint-type-test `50311900386`,
  security `50311900387`, packaging `50311900376`) and `main` is
  fast-forwarded to the final `dev` closeout commit.

- **Security baseline (2026-12-18):** owner approved minimal lock fixes
  (Option A) with frozen stack unchanged. Backend dev lock:
  `filelock==4.6.2`, `opentelemetry-api==1.45.2` (matching prod);
  frontend: `dompurify==3.5.1`, `vite==8.4.4`, and non-force audit
  updates (`cross-spawn==7.1.2`, `@eslint/config-array==0.23.7`,
  nested `minimatch==11.0.18`). Remaining 2 moderate `minimatch`
  findings via pinned ESLint 10.13.0 are documented; high/critical gate
  passes. Live backend **220 passed** with PG18.6/Redis; frontend
  typecheck/lint/format/19 tests/build/audit pass; `pip-audit --strict`
  clean. See `docs/changelog/2026-12-18-security-baseline.md`.

- **CI housekeeping (2026-11-04):** owner approved removing the unused
  `docker` ecosystem from `.github/dependabot.yml`; the repository has no
  Dockerfile or Kubernetes manifest, so scheduled Dependabot Updates
  runs failed with `dependency_file_not_found`. Config-only; see
  `docs/changelog/2026-11-04-dependabot-cleanup.md`. Pushed as `5d6e4da`;
  CI ×3 green (lint `41756639817`, security `41756639699`, packaging
  `41756639708`); `main` fast-forwarded to the final closeout commit.

- **Server move/first-run + built-in TLS (0040, 2026-11-04):** owner
  approved Q-SM-A…E/G…M as recommended, revised Q-SM-F (F-A1…F-L1), and
  ownership O1. Implemented `app/config.py` (one no-shell-evaluation
  loader; env wins), the full `app/tls/` stack (local ECDSA P-384 CA +
  P-256 leaves, hardened ECDHE+AEAD TLS 1.2/1.3, `TlsUvicornWorker`,
  HTTP→HTTPS `308`, HSTS, import/renew/rollback/prune/history/verify),
  and the CLI (`setup`, `migrate`, `user create/list`, `backup export`,
  `restore`, `verify`, `tls …`). CLI restore is strict on names; the API
  restore keeps 0039 auto-suffix. Packaging adds the redirect and
  renewal units, TLS config keys, recursive `scriptorium:scriptorium`
  ownership with `ca.key` forced to `root:root 0600`, and sandboxed
  read-only code/config. Dependencies: `cryptography==50.0.2`,
  `uvicorn-worker==0.4.0`; both locks regenerated; local mypy stub added.
  New regressions: `test_config.py`, `test_tls.py`, `test_tls_redirect.py`,
  `test_cli.py`, TLS packaging assertions. Local gates: backend
  **169 passed, 51 skipped** (`-W error`; live PG18/Redis unavailable),
  ruff/format/mypy clean; packaging 12 passed; frontend
  typecheck/lint/format/19 Vitest/build/audit pass; docs validator
  passes; `pip-audit --strict` clean. Docs: decision 0040, approved plan,
  TLS/server-move/install runbooks, architecture/threat/compatibility/
  onboarding/structure/roadmap/docs index/changelog, and new
  `docs/history/` (project history + environment-migration handoff).
  Implementation `f7f6d06`; the first CI run found a test-isolation
  defect (ambient `DATABASE_URL` plus CLI tests mutating `os.environ`),
  fixed in `09850d6`. CI ×3 is green and `main` is fast-forwarded to the
  final `dev` closeout commit so both branches are byte-identical. Page
  aliases, M5, distribution, and SEO remain later; SEO still needs its
  own plan and owner rulings.

- **Server-move/first-run plan (2026-11-03):** proposal at
  `docs/roadmap/server-move-plan.md`; Q-SM-A…M were opened and are now
  resolved by 0040. It covered first-account CLI bootstrap,
  preflight/migrate sequencing, headless export/restore, strict name
  preservation, maintenance-window cutover, TLS, verification, and
  rollback. Gaps found and fixed: no user-create CLI, incomplete CLI
  config-file loading, and no global public-name tombstones in
  per-Athenaeum archives (documented as a raw-dump fallback).

- **Backup/restore phase (0039, 2026-11-01):** owner rulings A1/B3/C1/D1/E1
  implemented. Owners export one Athenaeum as ZIP or `.tar.gz` in
  **Editorial** (content, media, names, every ever-published successful
  build + served artifact) or **Full** (adds failed builds, logs, and
  artifacts for every successful build) mode. Editorial streams
  synchronously; Full is a Celery job with a 15-minute single-use
  HMAC-signed download and no retention. Restore validates the entire
  archive before any write, creates a fresh Athenaeum owned by the
  importer, preserves build numbers/pointers and numbered `/b/{n}/` URLs,
  rewrites media URLs to fresh UUIDs, nulls unmatched identities, reclaims
  free or same-user-tombstoned public names (migration `0010backup` adds
  `public_names.owner_id` + `backup_jobs`), and auto-suffixes conflicts.
  Archive hardening rejects corrupt containers, traversal/symlinks/
  duplicates/encryption, file-directory collisions, and inventory/hash/
  size mismatches. Fixed three latent production Celery defects (app
  discovery, task registration, `celery`-mode build dispatch). A
  CI-discovered media-build fix makes `runner._materialize` stage
  canonical `/_static/media/...` URLs by stripping the leading slash
  (Sphinx resolves `/` against the source dir) while keeping the
  traversal/backslash jail. Frontend `BackupPanel` covers export/job
  polling/single-use download/restore with warnings and cache
  invalidation. Backend `141 passed, 48 skipped` locally; archive suite
  23 passed; live-DB backup suite runs in CI; ruff/format/mypy clean.
  Frontend typecheck/lint/format/19 tests/build pass. Server move/
  first-run provisioning, page aliases, M5, and SEO remain later. Pushed
  as `31ac99d` + `55276ff`; CI ×3 green.

- **Editor/content completion (0038, 2026-10-31, pushed `476dfff`):** the V1 React
  app is implemented (`frontend/src/`), with memory-only access token +
  refresh-cookie bootstrap, lazy routes, dashboard/Athenaeum/editor pages,
  TipTap surface, tree CRUD, history detail/restore, source preview,
  single-file RST/MyST import, 409 conflict reload/overwrite, unsaved
  warning, and canonical media URL ↔ blob mapping. Backend adds
  `GET /auth/me`, history detail/restore, `media_assets` + migration
  `0009media`, image/GIF upload (magic bytes, 10 MiB, atomic write),
  authenticated content reads, document media validation, and build-time
  media copying. RST/MyST image round-trip. Backend `115 passed,
  44 skipped` locally and `159 passed` in CI with no skips (live PG18
  media/history/migration); frontend typecheck/lint/format/16 tests/build/
  audit pass. CI frontend job includes typecheck, test, and build.
  Backup/restore is now implemented (0039); server move/
  first-run provisioning, page aliases, M5, and SEO remain later.
- **Stack-upgrade phase (0037) implemented (2026-10-30):** Python 3.14.10
  bundled via PBS `20261026`; app and engine-only venvs built from pinned
  locks and relocated to `/opt/scriptorium`; Redis 8.10.2 built from the
  pinned source and run by `scriptorium-redis.service`; Node 26.13.0 LTS;
  Sphinx 9.2.0; FastAPI 0.162.0 / SQLA 2.1.6 / Alembic 1.20.1 / asyncpg
  0.32.0 / Celery 5.6.3; React 19.3.1 / TipTap 3.32.1 / Vite 8.3.5 /
  Vitest 5.0.5 / ESLint 10.13.0. Backend **114 passed, 40 skipped**;
  ruff/format/mypy clean; `pip-audit` clean; frontend `npm ci`, lint,
  format check and audit clean. Docutils stays 0.22.4 (probe 59 passed
  with Sphinx 9.2.0); typescript-eslint cannot lint TS 7 (tsc is the
  type gate). Decision 0037 + support matrix + CI/audit gates added.
  nfpm 2.48.0 built a 117 MB `.deb`; extracted runtimes/imports and
  `scriptorium-admin --help` verified; runtime and venvs ship without
  pip/bytecode. Pushed as `9d645e3`; CI ×3 green.
- **Phase:** **URL-durability phase (0036) pushed (`be5af83`), CI ×3
  green: owner-renamable
  public names, permanent aliases, tombstones, migration 0008, live
  regressions. Distribution and the dedicated SEO phase remain later.**
  Owner approved A1/B1/C1/D1/E1/F1 on 2026-10-28 and confirmed URL-scheme
  Option 1 (`/a/{public_slug}/`, `/latest/`, `/stable/`, `/b/{n}/`;
  `/a/` retained; numbered builds public). Public names are owner-only
  renamable via `PATCH /api/v1/athenaeums/{id}/public-slug`; old names
  become permanent `308` aliases after the current site's access check;
  deletion creates permanent tombstones; reversion to the same site's old
  alias is allowed; reserved/invalid names `422`, other-site/tombstone
  collisions `409`; no artifact rebuild. Migration `0008urldurability`
  backfills every existing `athenaeums.public_slug` into `public_names`.
  SEO is a separate later phase with per-Athenaeum editorial controls;
  canonical host/channel, robots/sitemap, structured data, and social
  metadata are not decided here. Distribution awaits Q-DIST-A…D.
  Serving phase (0035) remains pushed (`6169696`), gates/browser checks
  and CI ×3 green; M4-C3.5/M4-C4 remain pushed and green (`1add6c8`).
  M4-C1 (`2aed3ef`): decision 0026
  (per-Athenaeum site P1, manual trigger P2, subprocess sandbox P3,
  keep-all versions P4; reconciliation: staging keyed by grimoire id
  inside each build, artifact keyed by Athenaeum; design mandates:
  artifact security parity + structure-locked/skin-open) + migration
  0006 (`builds.build_number` per-Athenaeum counter, `athenaeum_id` FK,
  `grimoire_id` relaxed nullable, `ck_builds_site`,
  `uq_builds_athenaeum_number`). Edge rulings owner A/A/A (`7d14f3a`,
  0026 §Edge rulings): E1 empty athenaeum → 422; E2 empty book → skip +
  note; E3 one build per Athenaeum (409 while queued/running, C3
  enforces). M4-C2 (`3a15b52`, CI ×3): `app/sphinx/sourcegen.py` —
  pure deterministic staging: per-book dirs, `toctree` masters (RST,
  always), MyST-conditional `conf.py`, bodies direct from canonical
  TipTap, fail-loud `StagingError`; disclosed micro-defaults: `index-p`
  leaf mangle, toctree-title `«»` sanitize. M4-C3 (`c6c407d` + `fadef93`
  + `1e1637e`, CI ×3): `app/sphinx/runner.py` sandbox (whitelist env,
  RLIMIT cpu/as/fsize/core, 900 s, `sphinx -W -b html`),
  `app/sphinx/execute.py` shared executor (fresh engine/orderly
  disposal; queued→running→ok|failed), `app/worker/` celery (queue
  `scriptorium`, `CELERY_BROKER_URL` fail-loud), `app/routers/builds.py`
  POST owner-only (E1 422, E3 409, advisory-locked `max+1`) + GET
  member-visible; CI live suites prove E1/E3/numbering/artifact/
  failed-log + migration roundtrip vs library-era rows.
  **CI-discovered staging rulings** in 0026 (absolute `</docname>`
  refs, generated top sections, MyST fenced toctree, downgrade mirror,
  save-path exporter guarantee). Q-SERVE-A…E resolved by 0035; Q-DIST-A…D
  remain parked. Migrate head `0010backup`.
  **C3.5 code (this tranche):** Scriptorium's own theme shipped in
  `backend/app/sphinx/theme/scriptorium/` (`theme.conf` `inherit=none`
  — 9.1 mandates the explicit key; layout/page/search/genindex
  templates + `scriptorium.css` (tokens verbatim + 33 `--sd-adm-*`) +
  `scriptorium.js` copy script + custom `ScriptoriumStyle`), runner
  `_materialize` staging the theme + style module + engine assets
  (`searchtools/doctools/sphinx_highlight` **+ the two
  `.jinja` static templates** — with a parentless theme the builder
  never reaches basic's statics; unvendored artifact would 404
  `documentation_options.js`/`language_data.js`, silent under `-W`),
  sidebar tree via `html_context{'sidebar_categories'}` (list-typed
  html_context rejected by the engine), loader fetches category names.
  Tests +9 → **offline baseline `75 passed, 36 skipped`** (materialize
  units incl. fail-loud paths, offline-but-real sandboxed `-W` build
  asserting exact artifact `_static` inventory/search contract/
  custom-style spans, WCAG AA computed from the stylesheet, sidebar
  tree/labels/order). `ruff`/`mypy --strict` clean;
  `types-Pygments==2.21.0.20260819` added dev-only (typing stubs; no
  runtime dep, no allowlist). 0028 amended with the exact vendoring
  mechanics + exact AA outcome note.
   **0029 preview-feedback pass (2026-10-22, staged now):** owner
   reviewed preview #1 and ruled seven items (record
   `docs/decisions/0029-theme-preview-feedback.md`; 0028 pointer
   amended): ① header anchors = Tabler link glyph at every heading
   level (¶ hidden via CSS mask; quiet-until-hover accepted); ② search
   hits decorated — scope line **Category › Grimoire**
   (`#sd-map` island from `html_context{'book_categories'}`) + the
   heading chain read from the artifact's own pages, same-origin, no
   network (the themed highlight itself is engine-native:
   `span.highlighted` over the engine's own summary; scope-only on
   file:// previews, disclosed); ③ code blocks get a header bar (code
   icon + language name + always-visible copy — fixed the C3.5 copy
   bug: the button lived on a detached wrapper) + scrolling pane; ④
   pager = ruled green `--sd-accent-strong` Previous/Next (hover
   lift+shadow, active press; fill kept on hover to preserve the AA
   pair); ⑤ footer bar removed — Index centered under the sidebar
   search form, Search link gone, per-page credit block ("© Copyright
   by <librarian display name>. Last updated on <date>." / "Compiled
   by Scriptorium."; loader fetches `users.display` → `site_credit`;
   conf gains `html_last_updated_fmt = "%B %d, %Y"` — engine date is
   build-time; equal to per-page mtime here since staging rewrites all
   sources per build); ⑥ reading layout wide-left (`--sd-col-wide:
   896px` in a labeled addendum `:root` — consult `:root` verbatim) +
   sticky **On This Page** rail (`{{ toc }}` + scrollspy, hides
   <1200px — 740px measure superseded); ⑦ second preview =
   handcrafted inspection fixture (all 11 callouts, h1–h6 nested
   depth, full link inventory — hand-written post-materialization,
   never committed; fail-loud corpus discipline stands). Script
   ledger: `scriptorium.js` = copy + code chrome + search decoration +
   scrollspy. Suite **76 passed / 36 skipped** (`-W error` clean,
   ruff + mypy strict clean).
   **0030 typography pass (2026-10-23):** reading face swapped to
   **vendored Inter** (owner chose Option B + sans "Notion look";
   fetched from Google Fonts per their sourcing ruling): two variable
   latin woff2 files (upright 72.5 KB + italic 79.7 KB) under
   `theme/.../static/fonts/` + vendored OFL 1.1 text + NOTICE row;
   `@font-face` (`font-display: swap`, weight 100-900) and the ruled
   `--sd-font-body` override live in the 0029/0030 addendum `:root`
   (consult `:root` stays verbatim; `--sd-font-heading` follows);
   fallback = the ruled UI sans stack (RTD-faithful chain considered
   and dropped by the owner). Body + headings only — UI sans/mono/
   scale/AA unchanged. served `_static/fonts/` → zero network holds.
   0028 D4 (serif-leaning) superseded by this ruling; recorded 0030.
   **0032 third-feedback pass (2026-10-23/24, preview #5):** the search
   is now ONE first-party mechanism on both surfaces — engine
   `searchindex.js` as candidate pre-filter only, on-demand sectioning of
   up to 10 cached folios, phrase-first ranking (whole sentence +1000),
   all typed words highlighted (stopwords included), last-token prefix,
   OR-union candidates, 8 groups × 6 rows, progressive render; the full
   `search.html` is a first-party takeover (`?q=`, no-JS notice,
   `searchtools.js` unloaded) with the same `.sd-res-*` rows; dialog
   centred + internal scroll + Tabler x close; panel clear is clear-only;
   content headings 800; inline-code bg `#D8E7DD`; collapse beside the
   search field / expand top-bar far-left (chrome ink); scrollspy
   includes the page title and activates the final heading at the bottom;
   island is `{"books": …}`; the theme-build test crawls every internal
   link (missing/directory/escape fails). **Staging finding fixed:**
   `export_rst`/`export_myst` gained `base_level=0`; sourcegen passes 1
   because it prepends the page title, so authored h2 bodies are legal
   while standalone exports stay fail-loud. Suite **80 passed / 36
   skipped** (`-W error`), ruff + mypy strict clean; preview #5 rebuilt
   and served on `0.0.0.0:8321`.
  M3 was C1–C6 all green ×3 (typical refs: C6 `5b5dee1`, close-out
  `5f97463`).
  **Decision 0027 recorded (2026-10-21):** the theme is Scriptorium's
  **own, from scratch** — no builtin/third-party template inheritance,
  `theme.conf` no parent — while the Sphinx **engine** is fully
  inherited/utilized incl. engine-JS vendoring at build time
  and DOM contracts pinned to it. Third-party candidates
  (furo/rtd/alabaster-as-final) presented and rejected. **Decision 0028
  recorded (2026-10-22):** the design baseline is implementation-ready —
  consult tokens accepted (fixed dark-forest chrome + cream paper,
  `[data-theme]` reserved), Tabler inline-SVG sprite (16 icons), custom
  Pygments `Style`, **first-party copy script** (0027 JS clause
  amended: engine assets + one disclosed first-party `scriptorium.js`),
  zero asset-injecting extensions v1, 11-anchor per-type callout
  palette (`--sd-adm-<type>-{rule,bg,ink}`, body ink uniform
  `--sd-page-ink`), all-caps bold verdigris category labels (D15
  owner-revision), WCAG AA pair list (now test-pinned exactly),
  engine-JS vendoring mechanics verified (5 vendored incl. 2 `.jinja`
  renderer templates + engine-emitted the rest) and the search DOM
  contract pinned off the vendored
  `searchtools.js`. **0029 (2026-10-22):** all seven preview-feedback
  rulings approved (link-icon anchors, search decoration spec
  owner-amended, code chrome, green pager, footer removal + credit,
  wide reading + toc rail, inspection fixture); Tabler confirmed
  ("Tabler it is"), credit holder = librarian display name, date =
  engine last-updated. **0030 (2026-10-23):** typography — vendored
  Inter reading face (sans, "Notion look", Option B mechanics, Google
  Fonts source, OFL vendored + NOTICE; fallback = ruled UI sans stack;
  RTD chain dropped).
  **M4-C4 complete (2026-10-24):** isolated build venv
  (`packaging/scripts/build-venv.sh` + 27-pin engine lock), config
  example/queue keys, both units `Requires=redis`/`After=redis`,
  postinst artifacts/config seed/build-venv check, manual docutils-0.23
  probe (58 passed; pin stays 0.22.4), and the M4 report. Suite is
  87 passed / 36 skipped. Pushed as `1add6c8`, CI green ×3. M4
  implementation is complete. **Serving phase (0035) implemented
  (2026-10-25):** schema/API for `public_slug`/`is_public`/custom CSS +
  latest/stable pointers; FastAPI artifact routes; access cookie;
  manifest/CSP; custom-CSS sandbox; live + unit + theme regressions.
  **URL-durability phase (0036) implemented (2026-10-28):** owner
  public-name renames, permanent aliases/tombstones, migration 0008,
  auth-before-`308` serving, no rebuild. Next: dedicated SEO phase and
  Distribution (Q-DIST-A…D); sequencing not ruled.
- **Owner decisions:** 0018 (grimoire rename, per-user categories, auth
  semantics) → **amended by 0020 (2026-10-21):** native hierarchy — categories
  per-Athenaeum (Q-M3-9=A), `grimoires.athenaeum_id` NOT NULL (Q-M3-10=A),
  delete refuses 409 while grimoires remain (Q-M3-11=A), sharing stays
  grimoire-level (Q-M3-12=A), nested sidebar endpoint (Q-M3-13=A).
  Micro-defaults: per-owner slug uniqueness, migration backfills "Default"
  per user, athenaeum slug immutable (mirrors 0018 grimoire slugs),
  audit `athenaeum_*` + `grimoire_moved`. **0027 (2026-10-21):** own
  from-scratch theme + full engine inheritance
  (education-before-ruling; plan ratified before implementation).
  **0028 (2026-10-22):** theme design baseline — ①A icons, ②A Pygments
  style, ③B first-party copy script (0027 JS clause amended), ⑤ zero
  extensions v1, ⑥1 fixed scheme, ⑥2 no logo v1, ⑥3 icon breadth;
  exceptions: 11-anchor per-type callout palette (blue/violet added,
  uniform body ink), all-caps bold verdigris category labels (D15
  revision). All on the consult/gap-inventory basis. **0029 (2026-10-22)
  + 0030 (2026-10-23) + 0031 (2026-10-23) + 0032 (2026-10-23/24):**
  the four theme feedback passes — link-icon anchors, search
  decoration/dialog, code chrome, green pager, footer credit, wide
  reading + toc rail; vendored Inter; fluid width, hidden staged trees,
  first-leaf book rows, sticky collapsible panel, wine danger, chips,
  copy→check; then the unified first-party search, weight 800, split
  toggles, clear-only X, centred dialog, scrollspy title, link crawl and
  the h2 staging fix (0032 amends 0027/0028/0031). **0033 (2026-10-24):**
  Standing Rule 8 — Regression Integrity (No Collateral Breakage), the
  owner's project-wide directive that every change preserve all approved
  behavior with full gates, browser checks, and regression tests.
  **0034 (2026-10-24, accepted):** fourth feedback — panel placeholder
  only, code-language label fix with `Code` fallback, pager inside
  `.sd-reading-main`, plus the pre-paint collapsed panel fix so pager
  navigation never flashes the panel open. Preview #6 was approved;
  preview #7 is the browser-verified no-flash follow-up.
  **0035 (2026-10-24, accepted; implemented 2026-10-25):** serving —
  owner-published latest/stable pointers over immutable numbered builds
  (A2), private-default per-Athenaeum visibility with owner/member
  access (B3), FastAPI artifact serving (C1), global public
  slug + `/a/{public_slug}/{latest|stable|b/n}/` URLs (D1; now
  owner-renamable per 0036), strict
  manifest-derived CSP + bounded namespaced custom CSS (E2). Migration
  0007. URL-durability aliases/redirects were deferred at that point
  (implemented by 0036); distribution remains deferred.
  **0036 (2026-10-28, accepted; implemented):** URL durability A1/B1/C1/
  D1/E1/F1 — owner-renamable public name, permanent aliases/tombstones,
  single `public_names` namespace, `308` aliases after auth, path/query
  preservation, no rebuild, Option 1 URL shape retained; page-path
  aliases and SEO remain later phases.
- **Done (cumulative):** Q1–Q23 + Q-M2-1/2 + Q-M3-1…8 + Q-002=B(0019) +
  Q-M3-9…13=A(0020) + Q-M3-16a–e=A(0025) + Q-M4-P1…P4 + E1–E3(0026) +
  theme ruling(0027) + design baseline(0028) + preview-feedback
  rulings(0029) + typography(0030) + second feedback batch(0031) +
  third feedback batch(0032) + Standing Rule 8(0033) +
  fourth feedback(0034) + serving(0035) + URL durability(0036) +
  stack upgrade(0037) + editor/content(0038) + backup/restore(0039) +
  server move/first-run + built-in TLS(0040);
  Rules 1–8. M0 locks; M1 green (2539391); M2 A–C green; M3 C1–C6 green
  ×3; M4 C1 `2aed3ef` + C2 `3a15b52` + C3 `1e1637e` green ×3; 0028
  record `556bbce` green ×3; C3.5 baseline `b15446f` green ×3 (0029 +
  0030 + 0031 + 0032; 80 passed / 36 skipped, ruff + mypy strict clean).
- **Server-move/TLS work (0040, this tranche):** `app/config.py`, the
  full `app/tls/` lifecycle, CLI first-run/move/verify/TLS, strict-name
  restore, redirect/renewal units, ownership/sandbox packaging, new
  regressions, decision 0040, runbooks, and `docs/history/`. Local gates:
  backend **169 passed, 51 skipped** (`-W error`; live PG18/Redis
  unavailable), ruff/format/mypy clean; packaging 12 passed; frontend
  typecheck/lint/format/19 Vitest/build/audit pass; docs validator
  passes; `pip-audit --strict` clean. Implementation `f7f6d06`; the first
  CI run found a test-isolation defect (ambient `DATABASE_URL` plus CLI
  tests mutating `os.environ`), fixed in `09850d6`. CI ×3 is green and
  `main` is fast-forwarded to the final `dev` closeout commit.
- **Serving work (pushed `6169696`, CI ×3):** 0035 schema/migration,
  serving modules/routers, auth access cookie, build manifest/custom CSS,
  tests, docs/brain. Local gates: full suite **147 passed / 1 deselected**
  (PG16 local; PG18 version test excluded locally) + unit/theme suites;
  ruff + format + `mypy --strict` clean; headless Chrome verified public
  and private serving, CSP (no violations), custom CSS, search dialog,
  placeholders, and panel persistence. All three CI workflows green.
- **URL-durability work (0036, this tranche):** `public_names` registry +
  migration 0008 (backfill current names, partial unique current index,
  FK `SET NULL` tombstones); owner-only public-slug rename endpoint with
  validation/reserved words/409 collisions/reversion/audit; create/delete
  registry hooks and namespace advisory lock; alias resolution in
  `site.py` with auth-before-`308`, suffix/query preservation, flattening,
  public `no-cache`/private no-store headers; publication response
  `public_aliases`; live tests for rename/alias/tombstone/reversion/
  collision/cache/audit and migration backfill. Local fresh PG16 suite
  **149 passed / 1 deselected** with Redis for auth and Redis-backed
  ratelimit tests (PG18 version test excluded locally); ruff/format/mypy/
  compileall clean. Headless Chrome followed an alias `308` to the
  canonical page and loaded its assets.
- **Last pushed:** native tables program documentation (0057) `8c8302b`
  on `dev`; all three workflows green on `8c8302b` (lint-type-test
  `53095454807`, security `53095454802`, packaging `53095454744`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final
  `dev` closeout commit. It sits on unified list marker layout (0056)
  implementation `82e283e` on `dev`; all three workflows green on
  `82e283e` (lint-type-test `53025624224`, security `53025624101`,
  packaging `53025624233`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. It sits
  on list rendering refinements (0055) implementation `c8f38af` on `dev`;
  all three
  workflows green on `c8f38af` (lint-type-test `53001867557`, security
  `53001867432`, packaging `53001867437`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit. It
  sits on ordered and unordered list style library (0054) implementation
  `aa8fef5` + closeout `07aa4f9`; all three workflows green on `aa8fef5`
  (lint-type-test `52546899744`, security `52546899602`, packaging
  `52546899596`); `main` was fast-forwarded
  (ff-only) after the 0054 closeout. The 0054 tranche sits on the craft
  ethos docs commit `21455f4` (included in the 0054 push), which
  sits on editorial UI feedback corrections (0053)
  implementation `308cf7c` on `dev`; all three workflows green on
  `308cf7c` (lint-type-test `52124113801`, security `52124113789`,
  packaging `52124113779`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. It sits on
  paragraph formatting toolbar corrections (0052) implementation sequence
  `f1c2193` (feature) + `db802f6`/`4c56fb3` (test-only async toolbar-menu
  close race fixes) + `de14766` (test-only code-block language popover
  wait fix after post-promotion `main` CI exposed the same close-auto-focus
  race) + closeout `10d2fd0`, all three workflows green on `de14766`
  (lint-type-test `51886254008`, security `51886253976`, packaging
  `51886254011`); paragraph formatting refinements (0051) implementation
  `9e2afa9` + closeout `9ff54ee`, paragraph formatting (0050)
  implementation `25f86b5` + closeout `3f6da16`, live
  code-block highlighting (0049) implementation `4baa28f` + closeout
  `d69e32c`, text alignment (0047) implementation commits `b47a107`,
  `39c866e`, `abf8ef5` + closeout
  `6406596`, the 0048 security dependency update (`ee29627` + closeout
  `b3073df`), the 0046 code-block language selection tranche (`192ae17` +
  closeout `d45c8d4`), vision docs (`5e01385` + closeout `0b63f47`), 0045
  (`278b76d` + closeout `0c872bd`), 0044 (`b95c8fb` + closeout `e4cfb7f`),
  0043 (`e8773eb` + closeout `e3b216b`), the 0042 M5 decisions record
  (`557d889` + closeout `c8ff104`), the 0041 page-level path aliases
  tranche (`4e1bf16` + ruff-format fix `0a4685f` + closeout `e79bf98`),
  the security-baseline lock fix (`d3ebd8a`), the 0040 server-move/TLS
  tranche (`f7f6d06` + test-isolation fix `09850d6` + closeout `4332973`),
  the 0039 backup/restore tranche (`31ac99d` + media-build fix `55276ff` +
  brain closeout `5051236`), which sits on the 0038 editor/content
  tranche (`476dfff` + closeout `d635f5a`), the 0037 stack upgrade
  (`9d645e3` + closeout `a2f3926`), URL durability (`be5af83` + closeout
  `5822de3`), serving (`6169696` + closeout `9dbd8a0`), and M4-C4
  (`1add6c8`). Older approved baseline: `b15446f`
  (theme feedback passes 0029–0032), `cbe2b22` (Standing Rule 8), `2680738`
  (0034), `1add6c8` (M4-C4). The exact owner-approved preview #5 artifact is
  `b15446f`: 0029 seven-ruling pass + 0030 vendored Inter + 0031 second
  batch + 0032 unified first-party search (phrase-first, all-word
  highlight, full-page takeover), centred dialog + x close, clear-only
  panel field, weight 800, `#D8E7DD` inline code, split panel controls,
  scrollspy title, island contract fix, link-integrity crawl, and the h2
  `base_level` staging fix.
- **Remote:** `git@github.com:M-s-Tech4TIME/scriptorium.git` (public).
  `dev` carries M3 + M4 implementation + serving + URL durability +
  backup/restore + server move/TLS + page-level path aliases + editorial
  batches 0043–0047 + live code-block highlighting 0049 + paragraph
  formatting 0050 + security update 0048 + paragraph formatting
  refinements 0051 + paragraph formatting toolbar corrections 0052 +
  editorial UI feedback corrections 0053 + craft ethos docs + list style
  library 0054 + list rendering refinements 0055 + unified list marker
  layout 0056;
  `main` is fast-forwarded to the same commit at each closeout (0013).
- **Known/limitations (documented, not bugs):** docutils 0.23.2 inline
  markup does not nest — 0017 fail-loud matrix in
  `docs/technology/conversion.md`; RST writer rejects mark-run edge spaces,
  mark combinations, and heading level skips; MyST keeps them via HTML
  paths. Live-DB tests migrate to the current head (`0011pagealiases`).
  Search on the static artifact requires JavaScript; `file://` previews
  degrade to folio/heading links without snippets; candidate/group/row
  caps are 10/8/6; a build-time section index is the documented scale
  upgrade (deferred, 0032); `searchtools.js` remains vendored but
  unloaded (0027 asset contract). Serving: public numbered builds are
  immutable-cached, so making a site private cannot recall copies already
  cached at those URLs (0035 disclosure); custom CSS has no at-rules
  (including `@media`), custom JS, or remote assets; public names are
  owner-renamable (0036); page-level path aliases (0041) automatically
  redirect old `latest`/`stable` paths to current paths when the target
  exists in the same resolved artifact (no manual alias API/UI, no page
  tombstones, numbered builds keep old paths; cross-Athenaeum moves drop
  old-site aliases). Text alignment (0047) applies only to paragraphs and
  headings, not lists/tables/images/arbitrary nodes; section-level source
  alignment classes attach to the heading child only, and unknown/
  conflicting paragraph/heading classes fail loudly while other node
  types keep prior behavior. Paragraph formatting (0050, refined by 0051)
  applies only to paragraphs and headings, not lists/tables/code blocks/
  arbitrary nodes; its additive explicit spacing uses zeroed base margins
  plus bounded block padding instead of native margin collapsing, explicit
  zero spacing clears the side while unset sides keep 0034/theme defaults,
  `lineHeight` remains a unitless multiplier alongside mutually exclusive
  `lineHeightAtLeast`/`lineHeightExact` rem modes (`Exactly` renders the
  rem value; `At least` is the documented `max(<value>rem, 1.2em)`
  approximation rather than a true font-metric minimum), same-style
  checkbox is not implemented, defaults are living owner-governed values
  preserving existing metrics when attrs are absent, and
  pagination/page-layout/print/PDF remain aspirational vision only in
  `docs/vision.md`. Editor contents panel (0053) collapses only above
  760px and persists browser-locally (`scriptorium-editor-panel-open`,
  failing open when storage is unavailable); at ≤760px the stacked panel
  remains visible with toggles hidden. Paragraph dialog (0053) fixes
  desktop message slots to one line and narrow slots to two lines,
  showing approved concise hints normally and exact existing validation
  messages as `role="alert"` only on error; validation and canonical
  contracts are unchanged. Lists (0054): explicit styles fix markers at
  all depths while absent `listStyle` cycles by overall list depth
  (mixed bullet/ordered nesting counts as depth); alpha/roman RST starts
  outside representable ranges or at ambiguous single-letter values fall
  back to class + numeric markers (alpha values 1–26 excluding start 9;
  roman 1–4999 excluding starts {5,10,50,100,500,1000}; decimal supports
  `start >= 0`); RST bullets only `•`/`+` are native and the other 13
  styles use class + `-`; MyST uses native `+` and decimal-paren markers
  while other explicit styles use fenced `{rst-class}`; marker
  bold/italic/underline mirrors only when the entire first paragraph is
  uniformly marked (combined inline marks still fail loud on export per
  0017); Recent styles are browser-local only (not server-synced);
  `None` unwraps touched list levels while untouched nested levels retain
  automatic cycling; `Define New Bullet` is intentionally absent; browser
  automation could not run in this environment. Rendering refinements
  (0055/0056): both list families share one per-item grid with top-level
  markers flush at the editable text margin, per-item marker cells and a
  fixed `0.45em` gap, left-aligned growing ordered markers, in-flow bullet
  masks with underline `left: 0`, nested 32px indentation from the parent
  text column, and shared rhythm/trailing spacing; `reversed` ordered lists
  are unsupported/out of scope; staged-app browser verification remains
  constrained (headless Firefox static-fixture/geckodriver verification
  completed and recorded in decisions 0055/0056). Live code-block
  highlighting (0049)
  applies only to code blocks with a canonical language and ≤100,000
  characters while the editor API is reachable; Code/no-language, empty,
  oversize, failed/mismatched responses remain plain text, and published
  artifacts stay fully static with build-time Pygments and no API
  dependency. SEO canonical/sitemap/robots/
  structured/social policy is a dedicated later phase with per-Athenaeum
  editorial controls; distribution is not implemented. Backup/restore
  (0039): Editorial preserves every ever-published successful build and
  its numbered URL; Full adds failed builds/logs/all successful artifacts.
  Full archives are deleted after single-use download or 15-minute expiry
  (no server-side retention); a restart may leave an orphan temp file that
  the next job/status request sweeps. Restore never merges into an existing
  site; conflicting public names are auto-suffixed and conflicting aliases
  are skipped with an audit-meta warning. Full restore omits queued/running
  builds (terminal imported builds keep their numbers; gaps are valid).
  Server move/TLS (0040): the supported move is content-only per
  Athenaeum; global tombstones for deleted Athenaeums are not carried
  (raw dump fallback); imported certificates are never auto-renewed;
  there is no ACME/reverse proxy/HSTS preload; losing the local CA key
  without a backup requires generating a new CA and re-trusting clients;
  live CLI/backup tests are CI-only here. M5 is approved in decision 0042
  but implementation is paused pending owner editorial-panel review;
  distribution and SEO remain later; SEO requires its own plan and owner
  rulings.
