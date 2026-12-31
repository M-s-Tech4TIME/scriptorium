# Frontend support matrix and dependency policy

Last updated: 2027-01-01 / Ref: list marker layout (0056); M5 paused

## Runtime and toolchain

| Item | Pin | Notes |
|---|---|---|
| Node | 26.13.0 LTS | Build/test only; never shipped |
| npm | 11.20.0 | Bundled with Node 26.13.0; `packageManager` pin |
| React / React DOM | 19.3.1 | Only actively supported major |
| TypeScript | 7.0.2 | Owner override 0006; `tsc --noEmit` is the type gate |
| Vite | 8.4.4 | Build/dev server |
| Vitest | 5.0.5 | Unit/component tests |
| jsdom | 30.1.3 | DOM test environment |
| MSW | 3.0.3 | Network mocks |
| Testing Library | 16.3.3 | Component tests |
| Playwright | 1.64.1 | Browser/E2E tests |
| axe-core | 4.14.0 | Accessibility checks |
| ESLint | 10.13.0 | Flat config; JS/config only until typescript-eslint supports TS 7 |
| Prettier | 3.9.10 | Format gate |

## Application libraries

| Item | Pin | Notes |
|---|---|---|
| TipTap | 3.32.1 | Headless editor; JSON canonical `tiptap@1` |
| `@tiptap/extension-code-block` | 3.32.1 | Direct exact pin (already via StarterKit); custom code-block NodeView (0046) |
| `@dnd-kit/core` | 6.3.1 | MIT; tree drag/drop coordination, overlay, drop sensors |
| `@dnd-kit/sortable` | 10.0.0 | MIT; pinned with dnd-kit set (0044) |
| `@dnd-kit/utilities` | 3.2.2 | MIT; pinned with dnd-kit set (0044) |
| React Router | 8.5.1 | Routing |
| TanStack Query | 5.105.0 | Server state |
| React Hook Form | 7.91.0 | Forms |
| Zod | 4.6.7 | Validation |
| `@hookform/resolvers` | 6.0.2 | RHF/Zod bridge |
| Radix primitives | latest per primitive, exact pins | Dialog, menu, tabs, tooltip, toast, popover, select, switch, checkbox, radio, accordion, alert-dialog, label, separator, slot |
| Tabler icons | 3.50.0 | MIT; public theme sprite remains 3.36.0 |
| DOMPurify | 3.5.1 | Sanitization boundary |
| date-fns | 4.4.0 | Dates |
| nanoid | 6.0.2 | IDs |
| clsx | 2.1.1 | Class composition |

## Application shell (V1)

- `src/main.tsx` — `createBrowserRouter`; authenticated routes are lazy
  chunks so the TipTap editor does not load on the login/dashboard path.
- `src/auth/AuthProvider.tsx` — access token lives in memory only; boot
  refreshes via the HttpOnly cookie, then calls `GET /auth/me`.
- `src/api/client.ts` — typed API wrapper, single-flight refresh on `401`,
  `ApiError` with FastAPI `detail` extraction, authenticated media blob
  fetch.
- `src/pages/` — login, dashboard, Athenaeum (grimoires + builds +
  publication settings), grimoire editor.
- `src/editor/EditorSurface.tsx` — TipTap 3 starter-kit (heading levels
  1–6, stock code block disabled) + image extension + custom code-block
  and admonition nodes; toolbar covers marks, lists, quote, code, rule,
  link, image, undo/redo. Inline code uses `IconCode` and code blocks use
  `IconCodeblock`; the first controls are an icon-only `"Heading level"`
  Radix `DropdownMenu` listing H1–H6 (generic `IconHeading` trigger in
  paragraphs; active `Hn` trigger in headings; editor focus restored on
  close) followed by a standalone icon-only `Paragraph` (Pilcrow) button
  with `aria-pressed`, then an icon-only `"Admonition"` dropdown. The
  admonition menu lists all 11 kinds (`Note`, `See also`, `Tip`, `Hint`,
  `Important`, `Attention`, `Caution`, `Warning`, `Danger`, `Error`,
  `Custom admonition`), reflects the active kind, converts in place
  preserving the body, inserts at the cursor outside a callout, and offers
  `Remove admonition` to unwrap the body. `Ctrl/Cmd+S` saves. A dedicated
  `Text alignment` group follows with four icon-only buttons (`Left
  align`, `Center align`, `Right align`, `Justify`) and `aria-pressed`
  active state for paragraph/heading selections (0047), now applied across
  all selected nested blocks in one undoable transaction with uniform-only
  active state and none active for mixed selections (0051). A dedicated
  `Paragraph formatting` group follows with icon-only `Decrease paragraph
  indent` button, icon-only `Increase paragraph indent` button, a `Special
  indent` dropdown (`None`, `First Line`, `Hanging`) with the official
  Tabler `IconMenuDeep` trigger icon and active treatment matching other
  active controls, and a `Line and paragraph spacing` dropdown (`Theme
  default`, presets 1/1.15/1.5/2/2.5/3, dynamic `Add`/`Remove Space Before
  Paragraph` and `Add`/`Remove Space After Paragraph` toggles, `Line
  Spacing Options…`) (0050/0051/0052/0053); the standalone Paragraph
  formatting dialog button was removed. All four toolbar dropdowns
  (Heading level, Admonition, Special indent, Line and paragraph
  spacing) are non-modal so page wheel/touchpad scrolling stays available
  while open; outside clicks close them keeping the clicked target
  focused, while Escape/item selection/trigger close restore editor
  focus (0052). `EditorSurface` also wraps the scroll area in
  `.editor-viewport` and renders the optional `floatingPanelControl`
  overlay before `.editor-scroll` (0053). List editing uses split
  bullet/numbered buttons (`ListStyleMenu.tsx`: `IconList`/
  `IconListNumbers` main toggle with `aria-pressed` plus chevron gallery
  trigger) with non-modal accessible menus showing `Recent` when
  non-empty, the 15-item bullet (5-column) or ordered (3-column) library
  grid, and `None`; the main toggle creates/converts with automatic
  `listStyle` absent so Tab depth cycling works, removes when the
  selection is entirely that list type in any style, and the dropdown
  applies exact styles across touched levels (explicit defaults stay
  fixed) or unwraps on `None` while preserving caret/selection; Recent
  records main-default and dropdown uses in browser-local
  `scriptorium-editor-recent-list-styles` (0054). Split buttons render as
  a unified 30px bordered shell matching sibling controls, with
  transparent main/dropdown segments, a visible 1px left divider, and an
  active root state (`#c7dccf`/accent-soft/accent-strong) alongside the
  main button `active`/`aria-pressed`; bullet gallery items show masked
  preview spans instead of text glyphs (0055). List marker layout (0056):
  both list families share one per-item two-column grid with markers flush
  at the editable text margin, fixed `0.45em` marker gap, left-aligned
  ordered markers, in-flow bullet mask cells with first-line centering, and
  32px nested indentation from the parent item's text column. All formatting
  controls are hidden read-only.
- `src/editor/paragraphFormat.ts` + `paragraphFormatExtension.ts` +
  `selectedBlocks.ts` — eight-attribute paragraph/heading formatting
  model (grids/ranges, validation, 187-class table/encoding, recursive
  canonicalizer that preserves invalid/conflicting values for server
  rejection, quick-indent clamping, line-spacing mutual exclusion) and
  local TipTap extension parsing/rendering classes with set/reset/
  adjust-indent/set-special-indent commands on selected paragraph/heading
  blocks (0050/0051). `selectedBlocks.ts` is the shared recursive selected
  block collector used by paragraph formatting and multi-block alignment.
- `src/editor/paragraphFormatDialog.tsx` — Word-like Indentation
  (`Before text`, `After text`, `Special` None/First line/Hanging, `By`)
  and Spacing (`Before`, `After`, Word-style `Line spacing` modes
  `Theme default`/`Single`/`1.5 lines`/`Double`/`At least`/`Exactly`/
  `Multiple`, `At`) dialog; mixed selection display, edit-only
  application, blank spacing = theme default while explicit `0` is
  retained, `At` enabled for At least/Exactly/Multiple with defaults
  1.5rem/1.5rem/1 and disabled/implied for fixed presets, conflict/clear
  handling, `Reset` clears formatting but not alignment, atomic `OK`,
  `Cancel`/Escape discard, inline validation, special-indent `By`
  defaults, and focus restoration; alignment is not duplicated
  (0050/0051). The 0053 layout widens the modal to ~720px with two equal
  columns on desktop and one column at `≤720px`; every field has an
  explicit label/control id and a fixed-height `.paragraph-dialog-message`
  slot (one line desktop, two lines narrow) referenced by
  `aria-describedby`, showing concise persistent range/step hints or the
  exact existing validation message as red `role="alert"` without moving
  fields, and the Indentation/Spacing divider carries symmetric `1rem`
  spacing above and below. `src/components/ui.tsx` supplies ref-capable
  `Input`, `Modal` focus callbacks, and optional modal `className` for it.
- `src/editor/admonitions.ts` — kind metadata/order, fixed Sphinx titles,
  generic default `Admonition`, canonical JSON serializer (typed titles
  stripped; generic blank titles defaulted).
- `src/editor/admonitionExtension.ts` — custom TipTap `admonition` node +
  DOM NodeView; static typed/read-only titles; generic inline
  auto-focused/selected title input labelled `Admonition title`, empty
  validation `Enter a title for the admonition.`, and blur restore.
- `src/editor/codeLanguages.ts` + `codeBlockExtension.tsx` — 41 canonical
  code languages + Code, approved source aliases/labels, filter/
  canonicalizer helpers, and the custom TipTap code-block NodeView with
  published-style chrome, searchable manual combobox
  (`Search languages…`), keyboard/focus behavior, copy success check,
  read-only static badge, and alias-normalizing fence input rules (0046).
- `src/editor/codeHighlight.ts` — live code-block highlighting ProseMirror
  plugin consuming authenticated `api.highlightCode` JSON segments
  (`{text, class}`) from `POST /api/v1/highlight` and applying meta-only
  inline decorations: 120 ms debounce, 100,000-character cap, stale/
  out-of-order response ignore, plain-text fallback on failure/mismatch,
  response language/exact-text/safe-class validation, no request for
  Code/empty/oversize, load/typing/language-change/read-only behavior and
  cleanup on destroy; canonical JSON/selection/copy/undo-redo/dirty/save
  unaffected; published artifacts stay static with build-time Pygments and
  no API dependency (0049).
- `src/editor/textAlign.ts` + `textAlignExtension.ts` — canonical
  alignment values/type guard/class helper and recursive canonicalizer
  (omits null/default left, preserves unknown values for fail-loud server
  rejection); local TipTap extension parsing `.sd-align-*` classes/inline
  styles, rendering classes, and providing set/unset commands on
  paragraphs/headings only (0047, no new dependency).
- `src/editor/listStyles.ts` + `listStyleExtension.ts` +
  `ListStyleMenu.tsx` — canonical 15 bullet + 15 ordered catalogs,
  validators, labels/previews, `sd-list-*` mapping, Recent localStorage
  (`scriptorium-editor-recent-list-styles`, separate families, max 5,
  deduped newest-first, invalid values ignored, failures non-fatal), and
  `canonicalizeListStyles`; local TipTap extension adding `listStyle` on
  `bulletList`/`orderedList` with `role="list"`/`sd-list-*` rendering,
  `toggleListFamily`/`applyListStyle` commands, adjacent-list merging,
  overall-depth `sd-depth-1..3` and uniform first-paragraph
  `sd-list-marker-bold/italic/underline` decorations, and `None` unwrap
  selection anchoring; split-button gallery menu UI (0054, no new
  dependency). Decision 0055 adds masked bullet gallery previews and the
  split-button root `active` state in `ListStyleMenu.tsx` (no new
  dependency).
- `public/fonts/` — byte-identical copies of the published theme's Inter
  normal/italic variable woff2 faces + `OFL-Inter.txt`. `src/styles.css`
  declares local `@font-face` rules, `.tiptap` typography mirroring the
  published `.sd-article` content surface (Inter 17px/1.65, weight-800 H1–H6
  scale, blockquote/code/pre/link/rule tokens), callout CSS mirroring
  the published 11-kind palette/structure (3px left rule, tint, mask icon,
  UI-font 600/0.9em title, uniform body ink, link/hover colors, spacing),
  published code-block chrome (`.sd-cb` header, language, icon, copy)
  plus picker popover styles, all 56 published Pygments token selectors
  mirrored under `.tiptap .sd-cb` (0049), and `.tiptap .sd-align-*`
  alignment parity plus all 187 `.sd-indent-*`/`.sd-text-indent-*`/
  `.sd-space-*`/`.sd-line-height-*` rules mirroring the published theme
  (0050/0051; including `Exactly` rem line-height and `At least`
  `max(<value>rem, 1.2em)` approximation). `src/styles.css` also holds the
  shared Special Indent/line-spacing trigger and menu rules pinned by CSS
  parity tests: active/hover/open trigger states match `.tool-button.active`
  and the spacing trigger/menu, while the Special Indent menu keeps its
  narrower `160px` minimum width (0052; source CSS unchanged by 0052).
  Decision 0053 adds `.tree-head`/`.tree-body` layout, collapse grid
  transition/visibility rules, floating expand overlay, `.editor-viewport`/
  `.editor-state` wrappers, wider Paragraph dialog, fixed message-slot
  heights, symmetric section-divider spacing, and narrow stacked/responsive
  rules, pinned by CSS contract regressions. Decision 0054 adds split-
  button/menu/focus styles (5-column bullet, 3-column ordered grids) and
  `.tiptap` list marker/counter/depth/explicit-style/marker-formatting
  rules mirroring `.sd-article`. Decision 0055 adds the 15 first-party
  SVG bullet mask variables (shared with published CSS and gallery
  previews), masked bullet geometry/formatting, collapse-equivalent
  spacing/trailing-margin rules, and the unified 30px bordered split-button
  shell/active state. Decision 0056 narrows only the marker layout: list
  roots `padding-left: 0`, nested `li > :is(ul, ol)` 32px indent, shared
  per-item `max-content minmax(0, 1fr)` grid with `column-gap:
  var(--sd-list-marker-gap)`, in-flow left-aligned marker column 1 / row 1,
  direct children column 2 `min-width: 0`, shared `li > p` 4px and trailing
  margin reset, in-flow bullet mask box with first-line `margin-top` and
  underline `left: 0`, explicit `counter-increment: list-item` on `ol > li`,
  and removal of the list-level `ol` grid and `subgrid` rules. Zero runtime
  network except the authenticated
  highlighting API used by the editor (published artifacts remain static
  and zero-network).
- `src/editor/PanelToggle.tsx` — shared `CONTENTS_PANEL_ID`
  (`editor-contents-panel`) plus `PanelCollapseButton` and
  `PanelExpandButton` using official Tabler sidebar collapse/expand icons
  with `aria-label`/`title`, `aria-expanded`, `aria-controls`, and refs
  (0053).
- `src/editor/TreePanel.tsx` — tree CRUD plus dnd-kit pointer/touch drag
  organization (visible grip handles when editing, overlay, three drop zones
  per row, root-end drop area, collapsed-target auto-expand), custom keyboard
  move mode (Space/Enter grab, arrows select target/placement, Enter/Space
  drop, Escape cancel, focus return, live-region announcements), and
  optimistic move mutation with rollback/error banner; `src/editor/treeMove.ts`
  holds the pure tree move/visible-flatten helpers. Tree heading is
  `"Contents"`; chapter/folio copy is kind-aware. Since 0053 the panel is
  `id="editor-contents-panel"` with fixed `.tree-head` (Contents, Add,
  collapse control) and scrollable `.tree-body` (tree/errors/empty/root
  drop) so the header stays stationary while the tree scrolls.
- `src/editor/HistoryPanel.tsx` — history detail + restore;
  `src/editor/media.ts` — canonical media URL ↔ blob URL mapping so the
  editor never sends blob URLs to the API.
- `src/pages/GrimoirePage.tsx` — document load/save with
  `expected_version`, 409 conflict reload/overwrite, single-file
  RST/MyST import, source preview, unsaved-change guard, history restore;
  icon-only `.back-link` back to the parent athenaeum (`"Back to
  athenaeum"`), dynamic chapter/folio loading/discard/error copy, and
  editorial vocabulary across dashboard/Athenaeum/backup/auth screens.
  Since 0053 it also owns Contents-panel collapse state persisted
  synchronously in editor-scoped `localStorage` key
  `scriptorium-editor-panel-open` (`"open"`/`"closed"`, fail-open
  `try/catch`), focus handoff between the collapse and floating expand
  toggles, and the floating expand overlay passed into `EditorSurface`
  and loading/empty/document-error state wrappers (error takes precedence
  over loading/empty; History drawer behavior unchanged).

## Gates

`npm run lint`, `npm run format:check`, `npm run typecheck`,
`npm test`, `npm run build`, and `npm audit --audit-level=high` all run in
CI. Vitest covers slug/date helpers, media URL mapping/cleanup, API auth
refresh/error handling, tree rename guidance/move helpers/keyboard move
mode/rollback, editor toolbar/heading/admonition/code-block behavior,
live code-block highlighting load/typing/language/read-only/debounce/
stale/fallback/meta-only/undo/destroy behavior, code language
metadata/filtering/canonicalization, alignment helpers/toolbar/save
canonicalization, paragraph formatting model/canonicalizer/extension/
toolbar/menu/dialog/validation/focus/read-only behavior, published
typography/callout/code-chrome/alignment/formatting/CSS parity including
all 56 Pygments token classes and 187 formatting rules, and grimoire
back/loading copy, Special Indent quick menu and dynamic Add/Remove
spacing toggles, Word-style line-spacing dialog modes, multi-block
nested alignment, Special Indent/line-spacing trigger/menu CSS parity,
non-modal toolbar dropdown behavior, Contents-panel head/body/collapse/
persistence/focus/state availability, official `IconMenuDeep`,
Paragraph dialog layout/hints/validation-slot/divider CSS contracts,
and list style catalog/class/Recent behavior, split-button gallery menu,
multi-level selection commands, `None` unwrap caret preservation, Tab
depth behavior, marker decorations, masked bullet previews/active shell
DOM, and list CSS parity/focus/grid/mask/counter/spacing/split-button
contracts (16 files / 203 tests; 0055/0056).

## Browser support

| Browser | Supported |
|---|---|
| Chrome / Edge | latest 2 stable |
| Firefox | latest 2 stable |
| Safari | latest 2 stable |
| iOS Safari | 18+ |
| Android Chrome | latest stable |
| Internet Explorer | not supported |

## Security and upgrade policy

- `package-lock.json` is committed; every direct dependency is an exact pin.
  dnd-kit packages (0044) are MIT; no NOTICE change was required. Batch 3
  (0045) added no dependency. Batch 0046 adds only the direct exact pin
  `@tiptap/extension-code-block@3.32.1`, already installed transitively via
  StarterKit; no new package or license. Batch 0047 adds only local editor
  code (no new package). Decision 0048 is a lockfile-only dev/test update
  (`parse5` 8.0.1 → 8.1.1, `entities` 9.0.0) and a backend engine-set
  update; `package.json` is unchanged. Decision 0049 adds no frontend
  package (`@tiptap/pm` modules come from existing TipTap deps); only the
  backend promotes already-installed Pygments 2.21.0 to a direct exact pin.
  Decision 0050 adds no dependency or package change (local editor model/
  extension/dialog and CSS only). Decision 0051 also adds no dependency or
  package change (local model/extension/dialog/toolbar/CSS refinements
  only). Decision 0052 is UI-only (`EditorSurface.tsx` + tests; no package,
  lockfile, stylesheet, schema, or backend change). Decision 0053 is also
  UI-only (`PanelToggle.tsx`, `TreePanel.tsx`, `EditorSurface.tsx`,
  `GrimoirePage.tsx`, `paragraphFormatDialog.tsx`, `ui.tsx`, `styles.css`,
  tests); it uses the already-pinned `@tabler/icons-react` 3.50.0 and adds
  no package, lockfile, schema, or backend change. Decision 0054 adds no
  frontend package (`listStyles.ts`, `listStyleExtension.ts`,
  `ListStyleMenu.tsx`, `EditorSurface.tsx`, `styles.css`, tests only; no
  lockfile change). Decision 0055 is likewise CSS/UI-only
  (`ListStyleMenu.tsx`, `styles.css`, tests; no package, lockfile, schema,
  conversion, or backend change). Decision 0056 is CSS-only
  (`styles.css`, `typography.test.ts`, published theme CSS and
  `test_theme_build.py`; no package, lockfile, schema, conversion, or
  backend behavior change).
- `npm audit --audit-level=high` is blocking in CI and the security workflow.
  A dev-only moderate `minimatch` advisory remains through ESLint 10.13.0;
  its fix requires ESLint 10.17.0, which is outside the approved pins.
- Weekly Dependabot updates for npm, pip, GitHub Actions and Docker.
- Quarterly upgrade window; security SLA: critical 24h, high 7d, medium 30d,
  low next quarter.
- CycloneDX SBOM and license checks are release-gate requirements.
- No CDN, remote fonts, remote scripts or runtime third-party assets; the
  public theme vendors its own fonts/icons and the editorial frontend
  vendors the same Inter faces locally (0043).
- TypeScript is checked by `tsc --noEmit`; ESLint currently covers
  JavaScript/config only because `typescript-eslint 8.72.1` declares
  `typescript >=4.8.4 <6.1.0`. Revisit when that peer range widens.
- Accessibility: WCAG AA is the target; axe-core is part of the test stack.
