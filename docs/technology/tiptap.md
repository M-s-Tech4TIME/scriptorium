# Technology — TipTap 3.32.1 (+ Vite, ESLint, Vitest)

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

- Versions (locked): `@tiptap/core` + `starter-kit` + `extension-image` +
  `extension-code-block` **3.32.1**; Vite
  **8.4.4**, ESLint **10.13.0** (flat config), Prettier **3.9.10**,
  Vitest **5.0.5**, jsdom **30.1.3**, MSW **3.0.3**. Decision 0045 added no
  dependency; decision 0046 promoted the already-installed
  `@tiptap/extension-code-block@3.32.1` to a direct exact pin; decision
  0047 adds the local `TextAlignExtension` with no new package; decision
  0048 updated only the dev/test lock (`parse5` 8.1.1 / `entities` 9.0.0);
  decision 0049 adds the local highlighting plugin using existing
  `@tiptap/pm` modules with no new frontend package (Pygments 2.21.0 is
  promoted to a direct exact pin on the backend only); decisions 0050 and
  0051 add the local paragraph-formatting extension, model, and dialog
  with no new package; decisions 0052 and 0053 are UI-only (0052 toolbar
  order/active/menu/non-modal dropdown behavior; 0053 official
  `IconMenuDeep` glyph, Contents-panel scroll/collapse, Paragraph dialog
  presentation) with no new package; 0053 updates `styles.css`; decision
  0054 adds the local list-style model/extension/menu and shared marker
  CSS with no new package; decision 0055 is CSS/UI-only list rendering
  refinements (SVG bullet masks and masked gallery previews, spacing,
  unified split-button shell and root active state), and decision 0056 is
  CSS-only unified per-item list marker layout (flush markers, fixed gap,
  nested 32px indent, shared spacing), also with no new package, lockfile,
  schema, conversion, or backend behavior change. Decision 0057
  (2027-01-01) approves the native tables program as documentation/
  architecture only — **not implemented**; Phase 1 plans exact
  `@tiptap/extension-table`, `-table-row`, `-table-cell`, and
  `-table-header` packages at `3.32.1` (MIT, four direct dependencies;
  `@tiptap/pm` already supplies `prosemirror-tables` 1.8.5) wrapped/
  extended locally for the canonical table/row/cell/header schema,
  custom table NodeView, pointer+keyboard resizing with static responsive
  classes (no inline widths), rectangular cell-shift deletion semantics,
  empty-cell sentinel, and Word-like contextual toolbar/insert picker/
  context menu/hover handles/properties+delete dialogs/keyboard paths.
  No table package is installed and no editor code changes until the
  owner approves Q-TABLE-C concrete Phase 1 values/names and
  implementation begins. Full record: `docs/decisions/0057-native-tables.md`
  and `docs/roadmap/native-tables-plan.md`.
- Why: v3 stable headless editor; custom nodes map to Sphinx directives (M2);
  JSON canonical `tiptap@1` is Yjs-compatible for Phase B (decision 0010).
- Used: `frontend/src/editor/`; extensions allowlisted per directive (Rule 4).
  Starter-kit covers the approved text/structure set; `extension-image` adds
  the V1 image node. Images must use canonical uploaded-media URLs; the
  editor resolves them to authenticated blob URLs for display and maps
  them back before saving.
- **Admonition node (0045):** one custom `admonition` node
  (`{type:"admonition", attrs:{kind,title?}, content:[…]}`) backs the 11
  published callout kinds (`note`, `seealso`, `tip`, `hint`, `important`,
  `attention`, `caution`, `warning`, `danger`, `error`, generic
  `admonition`). Typed kinds omit `title`; the generic kind requires a
  trimmed, single-line, non-empty plain-text title. Empty callouts are
  dropped and headings are rejected anywhere inside a callout; nested
  callouts/lists/quotes/code/images are allowed. `admonitions.ts` holds
  kind metadata, fixed Sphinx titles, defaults, and the canonical JSON
  serializer; `admonitionExtension.ts` supplies the custom node and DOM
  NodeView (static typed/read-only titles; inline auto-focused/selected
  generic title input with empty validation and blur restore).
- **Code-block node (0046):** StarterKit's stock code block is disabled and
  `ScriptoriumCodeBlock` extends `@tiptap/extension-code-block@3.32.1` with a
  custom NodeView. `codeLanguages.ts` owns the approved 41 language ids +
  labels, source aliases, filter/label helpers, source normalization, and
  canonical JSON serializer (omits `null`/empty language without rewriting
  unknown values). The NodeView mirrors the published `.sd-cb` chrome (code
  icon, language button/badge, copy button, non-editable header), opens a
  Radix popover searchable combobox (`Search languages…`, 42 options
  including `Code`, manual selection only, keyboard navigation and focus
  restoration), shows a static badge and copy button in read-only mode, and
  normalizes fence input-rule aliases while preserving unknown tokens for
  fail-loud save. Live highlighting (0049) layers on `codeHighlight.ts`,
  registered via `addProseMirrorPlugins()`: it calls authenticated
  `POST /api/v1/highlight` for inert JSON `{text, class}` segments and
  applies ProseMirror inline decorations (120 ms debounce, 100k cap,
  stale-response ignore, plain fallback, response language/text/class
  validation, no request for Code/empty/oversize, meta-only transactions
  preserving canonical plain-text JSON/selection/undo/dirty/save, cleanup
  on destroy). Published artifacts remain static with build-time Pygments.
- **Text alignment (0047, refined by 0051):** the local
  `TextAlignExtension` adds a `textAlign` global attribute on
  `paragraph`/`heading` only, parsing `.sd-align-*` classes and inline
  `style.textAlign`, rendering `sd-align-*` classes, and providing
  set/unset commands across all selected nested paragraph/heading blocks
  in one undoable transaction via the shared `selectedBlocks.ts`
  collector. `textAlign.ts` owns the canonical values/type guard/class
  helper and recursive canonicalizer (omits `null`/`undefined`/`left`;
  preserves empty/unknown values so the server rejects them loudly).
  Toolbar active state is uniform-only and none is active for mixed
  selections. There is no new dependency; alignment never attaches to block
  containers or code blocks.
- **Paragraph formatting (0050, refined by 0051; toolbar/menu corrections
  0052; UI feedback corrections 0053):** the local
  `ParagraphFormatExtension` adds eight global attributes on
  `paragraph`/`heading` only (`indentStart`, `indentEnd`, `textIndent`,
  `spaceBefore`, `spaceAfter`, `lineHeight`, `lineHeightAtLeast`,
  `lineHeightExact`), parses/renders the bounded `.sd-*` classes, and
  provides set/reset/adjust-indent/set-special-indent commands across
  selected blocks. `lineHeightAtLeast`/`lineHeightExact` are mutually
  exclusive with `lineHeight`; applying one line mode clears the others.
  `paragraphFormat.ts` owns the grids/ranges, 187-class table/encoding,
  recursive canonicalizer (omits zero indentation/text-indent, retains
  explicit zero spacing and `lineHeight: 1`, preserves
  invalid/conflicting/off-grid/wrong-node values for fail-loud server
  rejection), special-indent quick semantics, explicit-positive spacing
  detection, and quick-indent clamping. No new package.
- **List styles (0054):** global `listStyle` attributes on
  `bulletList`/`orderedList` only (`ListStyleExtension`), parsing/render
  of `sd-list-*` classes with `role="list"`, and commands
  `toggleListFamily`/`applyListStyle`. `listStyles.ts` holds the 15
  bullet and 15 ordered family/delimiter catalogs, validators, labels/
  previews, class mapping, `canonicalizeListStyles` (omits null/absent;
  preserves invalid values for fail-loud server rejection), and Recent
  localStorage (`scriptorium-editor-recent-list-styles`, separate
  families, max 5, deduped newest-first, invalid values ignored,
  non-fatal failures). The main toggle applies the default with
  `listStyle` absent, removes when the selection is entirely that list
  type in any style, and converts the opposite type to the default;
  dropdown actions apply one exact style to every touched list level,
  leave untouched nested levels automatic, and unwrap lists on `None`
  while re-anchoring selection/caret to the reused textblocks. ProseMirror
  node decorations add overall-depth `sd-depth-1..3` classes (bullets
  disc → circle → square; ordered decimal → lower-alpha → lower-roman,
  modulo 3) and `sd-list-marker-bold/italic/underline` when the entire
  first paragraph is uniformly marked. There is no new dependency.
- **Toolbar/menu:** `EditorSurface.tsx` orders the icon-only `Heading
  level` H1–H6 dropdown, standalone `Paragraph` button, then icon-only
  `Admonition` dropdown, followed by a dedicated `role="group"`
  `aria-label="Text alignment"` of four icon-only buttons: `Left align`,
  `Center align`, `Right align`, `Justify` (Tabler icons, `aria-pressed`
  uniform-only active state, keyboard/focus restore; left clears the
  attribute across all selected nested blocks). A dedicated `Paragraph
  formatting` group follows alignment in order: icon-only `Decrease
  paragraph indent`, icon-only `Increase paragraph indent`, a `Special
  indent` dropdown (`None`, `First Line`, `Hanging`) whose trigger uses
  the official Tabler `IconMenuDeep` at size 18 (`tabler-icon-menu-deep`;
  paths `M4 6h16`, `M7 12h13`, `M10 18h10`) and the same active treatment
  as other active controls (uniform-only: active for shared First
  Line/Hanging, inactive for None/unset/invalid/mixed), and a `Line and
  paragraph spacing` dropdown (`Theme default`, presets 1/1.15/1.5/2/
  2.5/3, dynamic `Add`/`Remove Space Before Paragraph` and `Add`/`Remove
  Space After Paragraph`, `Line Spacing Options…`) (0052/0053). The
  bullet and numbered lists are split buttons (`IconList`/
  `IconListNumbers` main toggle plus `IconChevronDown` gallery trigger):
  non-modal Radix menus show `Recent` when non-empty, the 15-item
  `Bullet Library`/`Numbering Library` grid (5 bullet columns, 3 ordered
  columns), and `None`, with accessible labels, checked active style,
  and focus restore (0054). Split buttons share one 30px bordered shell
  matching sibling controls with transparent main/dropdown segments joined
  by a visible 1px left divider and active root fill/border/color
  (`#c7dccf`/accent-soft/accent-strong) (0055). All four paragraph/heading toolbar dropdowns
  are Radix `modal={false}` with outside-pointer-down/close-auto-focus
  guards: editing-page wheel/touchpad scrolling stays available while
  open, outside clicks close and retain the clicked target's focus, and
  Escape/item selection/trigger close restore editor focus. The
  standalone `Paragraph formatting` dialog button is gone; `Line Spacing
  Options…` opens the dialog. Inside a callout the menu reflects the
  active kind, converts in place preserving the body, and offers `Remove
  admonition` (unwrapping the body, including nested/sole callouts). The
  code-block language picker lives in each code block's header, not the
  main toolbar.
- **Theme parity:** `.tiptap` callout CSS mirrors the current published
  `scriptorium.css` for all 11 kinds and structure, code-block chrome CSS
  mirrors `.sd-cb`/head/language/icon/copy rules, all 56 published Pygments
  token selectors mirror into `.tiptap .sd-cb` (0049),
  `.tiptap .sd-align-*` mirrors the published alignment declarations, and
  all 187 `.sd-indent-*`/`.sd-text-indent-*`/`.sd-space-*`/
  `.sd-line-height-*` rules mirror the published scoped selectors and
  declarations (0050/0051, including `Exactly` rem values and `At least`
  `max(<value>rem, 1.2em)`); `typography.test.ts` parses both stylesheets
  and pins parity including heading-child-only section selectors and
  line-block first-line rules, plus Special Indent trigger active/base/
  hover/open and menu-surface parity with the spacing trigger/menu and
  `.tool-button.active` (0052; source `styles.css` already matched and
  was unchanged), plus 0053 CSS contract tests for panel scroll/layout,
  collapse animation/visibility, floating expand overlay, narrow stacked
  behavior, and Paragraph dialog layout/message-slot/divider rules, plus
  0054 parity for all 30 list marker selectors, depth cycling, marker
  bold/italic/underline rules, marker geometry, focus outline, and grid
  columns, plus 0055 parity for all 15 SVG bullet masks shared verbatim
  between editor/theme, masked preview geometry, bullet first-line
  geometry/formatting, trailing spacing, and split-button
  shell/divider/active rules, plus 0056 parity for the shared per-item list
  grid, flush root padding, nested 32px indent, in-flow left-aligned marker
  cells, fixed `0.45em` gap, bullet in-flow geometry/underline `left: 0`,
  direct-children column/min-width, shared rhythm/trailing rules, and the
  absence of `subgrid`/list-level `ol` grid. `ListStyleMenu.tsx` renders
  empty masked preview spans for bullet gallery items and passes `active`
  to the split-button root (0055).
- Verified: 2026-12-18 (npm/tiptap.dev; lock resolved 2026-12-18); 2026-12-20
  batch 3: ESLint, Prettier check, `tsc --noEmit`, Vitest **9 files / 69
  tests**, production build, and `npm audit --audit-level=high` pass;
  2026-12-21 batch 0046: format:check, lint, typecheck, Vitest **10 files /
  83 tests**, production build, and `npm audit --audit-level=high` pass
  (same two moderate `minimatch` advisories; direct exact pin only);
  2026-12-22 batch 0047: format:check, lint, typecheck, Vitest **11 files /
  99 tests**, production build, and `npm audit --audit-level=high` pass
  (local alignment extension, no new package); 2026-12-24 batch 0049:
  format:check, lint, typecheck, Vitest **12 files / 111 tests**, production
  build, and `npm audit --audit-level=high` pass (local highlighting plugin,
  no new frontend package); 2026-12-24 batch 0050: format:check, lint,
  typecheck, Vitest **13 files / 136 tests**, production build, and
  `npm audit --audit-level=high` pass (local paragraph-formatting
  extension/model/dialog, no new package); 2026-12-25 batch 0051:
  format:check, lint, typecheck, Vitest **13 files / 150 tests**,
  production build, and `npm audit --audit-level=high` pass (local
  paragraph-formatting refinements, no new package); 2026-12-26 batch
  0052: format:check, lint, typecheck, Vitest **13 files / 152 tests**,
  production build, and `npm audit --audit-level=high` pass (toolbar
  order, non-modal dropdown behavior, CSS parity tests; no new package or
  stylesheet change); 2026-12-27 batch 0053: format:check, lint,
  typecheck, Vitest **13 files / 167 tests**, production build, and
  `npm audit --audit-level=high` pass (official `IconMenuDeep`, Contents
  panel scroll/collapse/floating control, Paragraph dialog layout/hints/
  errors, CSS contract tests; no new package; `styles.css` updated);
  2026-12-29 batch 0054: format:check, lint, typecheck, Vitest **16 files
  / 202 tests**, production build, and `npm audit --audit-level=high` pass
  (list catalog/extension/menu, Recent, selection/caret unwrap, marker
  decorations, CSS parity; no new package; `styles.css` updated);
  2026-12-31 batch 0055: format:check, lint, typecheck, Vitest **16 files
  / 203 tests**, production build, and `npm audit --audit-level=high` pass
  (SVG bullet masks, masked gallery previews, ordered grid/subgrid marker
  gutters with explicit `counter-increment: list-item`, collapse-equivalent
  spacing, unified split-button shell/active root, CSS parity tests; no
  new package; `styles.css` and `ListStyleMenu.tsx` updated);
  2027-01-01 batch 0056: format:check, lint, typecheck, Vitest **16 files
  / 203 tests**, production build, and `npm audit --audit-level=high` pass
  (shared per-item list marker layout, flush markers, nested 32px indent,
  in-flow bullet geometry, CSS parity tests; no new package; `styles.css`
  updated).
