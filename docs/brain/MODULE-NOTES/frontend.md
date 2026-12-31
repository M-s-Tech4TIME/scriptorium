# MODULE-NOTES — frontend (V1 app)

Last updated: 2027-01-01 / Ref: list marker layout (0056); M5 paused

- Purpose: React 19.3.1 + TypeScript 7.0.2 + TipTap 3.32.1 WYSIWYG,
  tree/TOC management, publishing controls, and media upload UX.
- Key files:
  - `frontend/src/main.tsx` — lazy `createBrowserRouter` routes;
  - `frontend/src/auth/AuthProvider.tsx` — memory-only access token,
    refresh-cookie bootstrap, `/auth/me`;
  - `frontend/src/api/client.ts` — typed wrapper, single-flight refresh,
    `ApiError`, authenticated media blob fetch;
  - `frontend/src/pages/` — login, dashboard, Athenaeum, grimoire editor;
  - `frontend/src/editor/EditorSurface.tsx` — TipTap starter-kit (heading
    levels 1–6; stock code block disabled) + custom code-block and
    admonition nodes + image; toolbar order is icon-only `Heading level`
    H1–H6 dropdown → standalone `Paragraph` (Pilcrow) button →
    icon-only `Admonition` dropdown; distinct `IconCode`/`IconCodeblock`
    glyphs; all four toolbar dropdowns non-modal with outside-click
    clicked-target focus retention (0052); Special Indent uses official
    `IconMenuDeep`; wraps editor scroll area in `.editor-viewport` with
    optional `floatingPanelControl` overlay before `.editor-scroll`
    (0053);
  - `frontend/src/editor/admonitions.ts` + `admonitionExtension.ts` —
    11-kind callout metadata/fixed titles/canonical serializer and custom
    TipTap node + DOM NodeView (generic inline title input/validation,
    static typed/read-only titles);
  - `frontend/src/editor/codeLanguages.ts` + `codeBlockExtension.tsx` —
    41-language metadata/aliases/filter/canonicalizer and custom code-block
    NodeView (published `.sd-cb` chrome, searchable manual combobox, copy
    success check, static read-only badge, input rules);
  - `frontend/src/editor/codeHighlight.ts` — live code-block highlighting
    ProseMirror plugin (server-side Pygments JSON segments → inline
    decorations, 120 ms debounce, stale-response ignore, plain fallback,
    response validation, meta-only transactions, cleanup);
  - `frontend/src/editor/textAlign.ts` + `textAlignExtension.ts` —
    alignment values/type guard/class helper, recursive canonicalizer
    (omits null/undefined/`left`, preserves empty/unknown for fail-loud
    server rejection), and local TipTap extension parsing `.sd-align-*`
    classes/inline `style.textAlign`, rendering classes, set/unset
    commands on paragraph/heading only;
  - `frontend/src/editor/paragraphFormat.ts` +
    `paragraphFormatExtension.ts` + `paragraphFormatDialog.tsx` +
    `selectedBlocks.ts` — eight-attr paragraph/heading formatting model
    (grids/ranges, 187-class table, recursive canonicalizer preserving
    invalid/conflicting values, quick indent/special-indent helpers,
    explicit-positive spacing detection), local TipTap extension with
    set/reset/adjust-indent/set-special-indent commands, Word-style
    line-spacing Indentation/Spacing dialog with mixed/edit-only/Reset/OK/
    Cancel/Escape/inline validation/focus/read-only behavior,
    `DialogField` explicit label/control ids, fixed hint/error slots,
    approved persistent hints with exact validation `role="alert"`
    messages, ~720px two-column/single narrow layout, symmetric divider
    spacing (0053), and shared recursive selected-block collector;
  - `frontend/src/editor/PanelToggle.tsx` — `CONTENTS_PANEL_ID`
    (`editor-contents-panel`), `PanelCollapseButton`, and
    `PanelExpandButton` with official Tabler sidebar icons,
    `aria-label`/`title`, `aria-expanded`, `aria-controls`, and refs
    (0053);
  - `frontend/src/editor/TreePanel.tsx` + `treeMove.ts` — tree CRUD,
    dnd-kit drag organization, keyboard move mode, optimistic moves, copy;
    panel split into fixed `.tree-head` (Contents/Add/collapse) and
    scrollable `.tree-body` (tree/errors/empty/root drop) with
    `id="editor-contents-panel"` (0053);
  - `frontend/src/styles.css` — local Inter faces + `.tiptap` published
    typography parity + 11-kind callout palette/structure parity +
    code-block chrome/picker styles + all 56 published Pygments token
    selectors under `.tiptap .sd-cb` + `.tiptap .sd-align-*` alignment
    parity + all 187 paragraph-formatting rules + dialog/menu styles +
    pinned Special Indent/line-spacing trigger and menu CSS parity; plus
    0053 panel head/body layout, collapse grid transition/visibility,
    floating expand overlay styling/layering, `.editor-viewport`/
    `.editor-state` wrappers, wider Paragraph dialog, fixed message-slot
    heights, symmetric divider spacing, and narrow responsive rules;
    back/drag/drop/overlay/keyboard/focus/admonition-menu styles;
    `frontend/public/fonts/` — byte-identical theme Inter woff2 + OFL copies;
  - `frontend/src/pages/GrimoirePage.tsx` — editor page, icon-only
    `.back-link`, copy; persisted Contents-panel collapse state
    (`scriptorium-editor-panel-open`, fail-open), focus handoff, floating
    expand control in normal/loading/empty/document-error `.editor-viewport`
    states, History drawer unchanged (0053); `HistoryPanel.tsx`, `media.ts`.
- Toolchain: Node 26.13.0 LTS / npm 11.20.0, Vite 8.4.4, Vitest 5.0.5,
  ESLint 10.13.0, Prettier 3.9.10, Playwright 1.64.1, Testing Library
  16.3.3, axe-core 4.14.0. Frozen stack 0037 with security-baseline
  fixes (2026-12-18: dompurify 3.5.1, Vite 8.4.4).
- Data/form layer: React Router 8.5.1, TanStack Query 5.105.0, React Hook
  Form 7.91.0, Zod 4.6.7, Radix primitives (latest, exact pins).
- Invariants: strict + `noUncheckedIndexedAccess`; schema `tiptap@1`; no
  `any` without approval; no CDN/remote assets; WCAG AA target; canonical
  media URLs are `/_static/media/{uuid}.{ext}` and saves never send
  `blob:` URLs.
- Gates: `npm run lint`, `format:check`, `typecheck`, `test`, `build`,
  and `npm audit --audit-level=high`; CI runs all six.
- Lint caveat: typescript-eslint 8.72.1 excludes TS 7, so ESLint covers
  JS/config only; `tsc --noEmit` is the type gate.
- Tests (167, 13 files): `src/lib/format.test.ts`, `src/editor/media.test.ts`,
  `src/api/client.test.ts`, `src/editor/TreePanel.test.tsx`,
  `src/editor/treeMove.test.ts`, `src/editor/admonitions.test.ts`,
  `src/editor/codeLanguages.test.ts`, `src/editor/codeHighlight.test.tsx`,
  `src/editor/textAlign.test.ts`, `src/editor/paragraphFormat.test.ts`,
  `src/editor/EditorSurface.test.tsx`,
  `src/editor/typography.test.ts`, `src/pages/GrimoirePage.test.tsx`.
- Editor toolbar/typography (0043–0045, 0047, 0049): inline code = `IconCode`, code
  block = `IconCodeblock`; toolbar order is icon-only Radix `DropdownMenu`
  (`aria-label="Heading level"`; Heading 1–6 only; generic `IconHeading`
  in paragraphs; active `Hn` trigger; focus restored on close), standalone
  `Paragraph` (Pilcrow) button with `aria-pressed`, then icon-only
  `Admonition` dropdown. Keep heading levels `[1,2,3,4,5,6]`. Inter
  normal/italic + OFL are vendored locally (no CDN) and `.tiptap` mirrors
  published `.sd-article` tokens; `typography.test.ts` pins byte-identical
  font/license copies, typography, and both stylesheets' 11-callout CSS
  parity. `src/test/setup.ts` polyfills jsdom Range layout methods for
  ProseMirror focus restore.
- Admonitions (0045): `admonitions.ts` owns ordered kinds + Sphinx fixed
  titles + generic default `Admonition` + canonical serializer (typed
  `title` stripped; generic blank defaulted). `admonitionExtension.ts`
  renders static typed/read-only titles and generic inline auto-focused/
  selected input labelled `Admonition title` with validation
  `Enter a title for the admonition.` and blur restore. Menu labels:
  `Note`, `See also`, `Tip`, `Hint`, `Important`, `Attention`, `Caution`,
  `Warning`, `Danger`, `Error`, `Custom admonition`, plus `Remove
  admonition` inside a callout. Inside callouts converts in place
  preserving body; remove unwraps body (nested/sole callout safe);
  outside inserts at cursor. Keep editor CSS aligned with the current
  published `scriptorium.css` (danger = current wine/plum/skull rule).
- Code-block languages (0046): `codeLanguages.ts` owns the 41 canonical
  ids/labels, source aliases, filter/labels, `normalizeSourceLanguage`
  (aliases → canonical, `text` → null, unknown preserved), and
  `canonicalizeCodeBlocks` (omits null/empty language without rewriting
  unknown values). `codeBlockExtension.tsx` extends the direct exact
  `@tiptap/extension-code-block@3.32.1` pin: NodeView `.sd-cb` with
  non-editable `.sd-cb-head`, Radix Popover searchable combobox
  (`Search languages`, placeholder `Search languages…`, 42 options,
  checked current, Code clears, `ArrowUp/Down/Home/End/Enter/Escape`),
  input focus on open + editor focus restore on close, static read-only
  badge, copy button success check, fence input rules. Keep labels/allowlist
  in sync with backend `languages.py` and theme `LANG_NAMES` (legacy `myst`
  label stays in theme only).
- Live code-block highlighting (0049): `api.highlightCode` calls
  authenticated `POST /api/v1/highlight` returning inert `{text, class}`
  segments; `codeHighlight.ts` plugin is registered on the code-block
  extension and dispatches meta-only inline decorations (canonical JSON,
  selection, copy, undo/redo, dirty tracking and saving stay unaffected).
  Approved defaults: 120 ms debounce, 100,000-character cap, stale/
  out-of-order response ignore, plain-text fallback on failure/mismatch,
  no request for Code/empty/oversize; load/typing/language-change/read-only
  highlighting; validates response language, exact token text round-trip,
  and class tokens before applying; cleans up timers/sessions on destroy.
  `styles.css` mirrors all 56 published Pygments token selectors under
  `.tiptap .sd-cb` and `typography.test.ts` pins palette/declaration parity
  (replaces the 0046 no-live-coloring assertion). Published artifacts stay
  static; no new frontend package.
- Paragraph formatting (0050, refined by 0051; toolbar/menu corrections
  0052; UI feedback corrections 0053): `Paragraph formatting`
  toolbar group follows `Text alignment` in order: icon-only decrease
  indent (`indentStart` ±0.5 rem, clamp 0–6), icon-only increase indent,
  `Special indent` dropdown (`None` clears `textIndent`; `First Line`/
  `Hanging` flips sign preserving valid per-block magnitude, absent/invalid
  defaults to 0.5 rem; mixed inactive; `By` editable only in dialog;
  trigger uses official Tabler `IconMenuDeep` size 18,
  `.tabler-icon-menu-deep`, and the same active treatment as other active
  controls), and `Line and paragraph
  spacing` dropdown (`Theme default`, presets
  1/1.15/1.5/2/2.5/3 clearing all three line attrs; dynamic `Add`/`Remove
  Space Before Paragraph` and `Add`/`Remove Space After Paragraph` — Remove
  only when every selected block has explicit positive spacing on that
  side, Add sets 1 rem, Remove sets explicit 0; `Line Spacing Options…`).
  Standalone Paragraph formatting dialog button removed; controls hidden
  read-only. `paragraphFormat.ts` owns specs/grid validation, 187-class
  table/encoding (32 new mutually exclusive `lineHeightAtLeast`/
  `lineHeightExact` classes), recursive canonicalizer (omits zero indent/
  text-indent, keeps explicit zero spacing/lineHeight 1, preserves
  invalid/conflicting values for server rejection), special-indent and
  explicit-positive-spacing helpers, quick clamp. `ParagraphFormatExtension`
  parses/renders `.sd-*` classes and adds set/reset/adjust-indent/
  set-special-indent commands on paragraph/heading only; applying a line
  attr clears the other two. `ParagraphFormatDialog` has Indentation
  (`Before text`, `After text`, `Special` None/First line/Hanging, `By`) +
  Spacing (`Before`, `After`, Word-style `Line spacing` modes Theme
  default/Single/1.5 lines/Double/At least/Exactly/Multiple, `At` enabled
  for At least/Exactly/Multiple with defaults 1.5 rem/1.5 rem/1 and
  disabled/implied for fixed presets); mixed shows `Mixed`, only edited
  fields apply, conflicting line attrs display mixed and resolve on mode
  choice, blank spacing = theme default while explicit 0 stays, First
  line/Hanging + blank By → 0.5 rem, Special doesn't touch Before text,
  Reset leaves alignment, OK atomic, Cancel/Escape discard, inline
  validation disables OK, focus restore, no alignment duplication.
  Since 0053 `DialogField` supplies explicit label/control ids and fixed
  `.paragraph-dialog-message` slots (one line desktop, two lines ≤720px)
  with `aria-describedby`; approved persistent hints switch on error to
  exact existing red validation messages with `role="alert"` only on
  error, never shifting rows; modal is ~720px wide with two equal desktop
  columns/single column ≤720px and symmetric `1rem` divider spacing.
  `ui.tsx` adds ref-capable Input + Modal focus callbacks and optional
  modal `className`. `styles.css`
  mirrors all 187 published rules under `.tiptap` (`Exactly` rem
  line-height; documented `At least` `max(<value>rem, 1.2em)`
  approximation); `typography.test.ts` pins selector/declaration parity
  including section heading-child and line-block first-line rules, plus
  Special Indent trigger active/base/hover/open and menu-surface parity
  with the spacing trigger/menu and `.tool-button.active` (0052), and
  panel split/collapse/floating overlay/narrow/dialog CSS contracts
  (0053). All four toolbar dropdowns use Radix
  `modal={false}` with outside-pointer-down/close-auto-focus guards: page
  wheel/touchpad scrolling stays available while open, outside clicks
  close retaining clicked-target focus, and Escape/item selection/trigger
  close restore editor focus (0052). Living
  owner-governed defaults preserve existing metrics; no new dependency.
- List styles (0054): `listStyles.ts` owns the 15 bullet + 15 ordered
  family/delimiter catalogs, validators, labels/previews, class mapping,
  `canonicalizeListStyles` (omits null/absent, preserves invalid values
  for server rejection), and Recent localStorage
  `scriptorium-editor-recent-list-styles` (separate families, max 5,
  deduped newest-first, invalid values ignored, failures non-fatal, no
  server sync). `listStyleExtension.ts` adds global `listStyle` on
  `bulletList`/`orderedList` with `role="list"`/`sd-list-*` rendering,
  selection analysis/commands (`toggleListFamily` main default applies/
  removes/converts with `listStyle` absent for auto; `applyListStyle`
  exact style to every touched level leaving untouched nested levels
  auto; `None` unwraps lists and re-anchors selection/caret onto reused
  textblocks), adjacent-list merging, overall-depth
  `sd-depth-1..3` decorations (any list ancestor; mixed types count), and
  uniform first-paragraph `sd-list-marker-bold/italic/underline`
  decorations (combined marks work; 0017 export fail-loud unchanged).
  `ListStyleMenu.tsx` + `EditorSurface.tsx` render split buttons
  (`IconList`/`IconListNumbers` main toggle with `aria-pressed` plus
  `IconChevronDown` gallery trigger), non-modal accessible Word-style
  menus with `Recent` when non-empty, 5-column bullet / 3-column ordered
  library grids, `None`, active style, focus restore, and Recent updates
  recording main-default and dropdown uses (never `None`/removals).
  Tab/Shift-Tab sink/lift preserved (0054). Rendering refinements (0055):
  all 15 bullet styles use first-party SVG mask variables shared with
  masked gallery preview spans (bullet items render empty preview spans);
  vector bold/italic/underline mirroring; split buttons use a unified 30px
  bordered shell with a 1px left divider and active root fill/border/color
  (root receives `active`). List marker layout (0056): both unordered and
  ordered lists share one per-item two-column grid with list roots
  `padding-left: 0` (markers flush at editable text margin), each item's
  own `max-content` marker cell followed by fixed `0.45em` gap and text
  column, direct children column 2 with `min-width: 0`, left-aligned
  ordered markers growing rightward with explicit `counter-increment:
  list-item`, in-flow `0.72em` bullet mask boxes with first-line
  `margin-top`, underline `left: 0`, nested `li > :is(ul, ol)` 32px indent
  from the parent item's text column, and shared trailing/4px paragraph
  rhythm. `styles.css` mirrors `.sd-article` masks/markers/counters/depth/
  formatting, shared per-item layout, and split-button/menu/focus styles;
  `typography.test.ts` pins selector/declaration/mask parity, shared
  per-item grid/marker geometry, nested indent, in-flow bullet geometry,
  counter/spacing rules, no `subgrid`/list-level `ol` grid, and
  split-button chrome.
- Contents panel (0053): `TreePanel` renders fixed `.tree-head` (Contents,
  Add, collapse) and scrollable `.tree-body`; collapse/expand uses
  `PanelToggle` with official Tabler sidebar icons, `aria-expanded`, and
  `aria-controls="editor-contents-panel"`. `GrimoirePage` reads
  `localStorage["scriptorium-editor-panel-open"]` synchronously (`"closed"`
  collapses, anything else/failure expands), writes fail-open, animates
  grid column via `.panel-collapsed` over `0.22s ease`, delays
  `visibility: hidden`, and transfers focus via refs/effect. Floating
  expand button renders only while collapsed in `.editor-viewport` before
  `.editor-scroll` (34×34 at ~0.65rem inset, z-index below toolbar menus
  and dialogs) and is supplied in loading/empty/document-error branches
  (document error precedence preserved). At ≤760px stored closed state is
  ignored for layout, stacked panel stays visible, and both toggles are
  hidden; History drawer behavior unchanged.
- Text alignment (0047, refined by 0051): a dedicated `Text alignment`
  group follows Paragraph/Admonition with four icon-only buttons (`Left
  align`, `Center align`, `Right align`, `Justify`; Tabler align icons,
  `aria-pressed` uniform-only active state and none active for mixed
  selections, labels/titles, keyboard/focus restore, left clears).
  `TextAlignExtension` parses `.sd-align-*` classes and inline
  `style.textAlign` and renders classes; canonicalizer runs after
  code-block/admonition canonicalizers on update and save, omits
  `left`/null/undefined, and preserves empty/unknown values for server
  rejection. Alignment applies to all selected nested paragraph/heading
  blocks in one undoable transaction via shared `selectedBlocks.ts`,
  preserving heading levels; `.tiptap .sd-align-*` matches published CSS
  including heading-child-only section rules. No new dependency.
- Tree organization (0044): `@dnd-kit/core@6.3.1`, `sortable@10.0.0`,
  `utilities@3.2.2` (MIT); any chapter/folio can contain children; dragged
  node + descendants are blocked; grip handles only when `canEdit`;
  `DragOverlay`; three drop zones per row (before/inside/after) enlarged
  while dragging; root-end drop area; collapsed target auto-expands; custom
  keyboard mode (Space/Enter grab, Up/Down target, Left/Right placement,
  Enter/Space drop, Esc cancel, focus return, live region). Move contract:
  one PATCH with `parent_id` + 1-based `position`, skip no-ops, optimistic
  cache update + rollback/error banner, invalidate `["tree", grimoireId]`,
  disable overlapping moves, selected node unchanged. Pure helpers in
  `treeMove.ts` renumber source and destination siblings.
- Vocabulary (0044): UI says Athenaeum/Grimoire/chapter/folio; tree heading
  `"Contents"`; back link is icon-only `.back-link` (`aria-label`/`title`
  `"Back to athenaeum"`, href `/a/{athenaeum_id}`); copy is kind-aware in
  dialogs/confirmation/loading states. Keep `"Librarian"` wording and
  internal CSS/API/type identifiers unchanged (`book`, `library-*` classes).
- Page aliases (0041): no alias management UI; only `TreePanel.tsx` rename
  slug hint ("Changing this changes the path of this {kind}; old links
  redirect to the new path.") pinned by `TreePanel.test.tsx`.
- Unsaved changes: `useBlocker` guards SPA route changes and
  `beforeunload` guards full-page unloads.
