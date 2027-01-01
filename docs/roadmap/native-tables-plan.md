# Native tables — approved program and implementation plan (0057)

Last updated: 2027-01-01 / Ref: native tables program (0057); Phase 1 not started

This plan records the research, approved architecture, Word feature
matrix, and phased delivery for native Word-like tables. Decision 0057 is
the binding owner-approved record; this document is the working design
and tracking plan. No table implementation has started.

## 1. Direction and product principle

Scriptorium is inspired by Microsoft Word, but Word is the floor, not
the ceiling: match the familiar editorial behaviors people rely on,
then improve and expand them where Word leaves gaps, while keeping
source portability, accessibility, and deterministic publishing intact.

Tables are a core authoring surface, not an isolated add-on. They must
be dynamic, robust, feature-rich, and native across the entire chain:

```text
editor action
  → canonical TipTap JSON (tiptap@1)
  → validated RST or MyST source
  → Sphinx -W build
  → static, accessible, CSP-safe published HTML/CSS
```

Empty cells, rich cell blocks, source-format differences, CSP, theme
parity, keyboard/screen-reader operation, and failed-round-trip
behavior are part of the design from the start. Nothing is achieved by
painting an editor interaction while export drops or flattens it.

The approved program phases (decision 0057):

1. **Phase 1 — Core rectangular tables** (approved architecture;
   concrete Phase 1 contract values pending Q-TABLE-C).
2. **Phase 2 — Advanced formatting** (required: style library, banding,
   borders, cell margins/padding; theme-token driven, colour-free;
   catalog/presets/grids/UI pending Q-TABLE-B).
3. **Phase 3 — Spans, merge, and split** (mandatory committed follow-on;
   MyST source research/ruling pending Q-TABLE-A; RST grid tables proven
   viable; research opens immediately after Phase 1 is green).
4. **Phase 4 — Colour-aware table presentation** (cell shading,
   text/border colours, palette selection; blocked on Scriptorium's
   editorial colour system).

M5 implementation remains paused under decision 0042.

## 2. Research findings

### 2.1 Microsoft Word behavior

The research covered Word's table insertion, editing, layout, styling,
data, and accessibility surfaces:

- **Insertion and deletion:** Insert Table dialog/grid, Draw Table,
  Convert Text to Table, Insert Cells with Shift cells right/down and
  Insert entire row/column; Delete Cells with Shift cells left/up and
  Delete entire row/column; Delete key vs Backspace behavior; Clear
  Contents; row/column insertion above/below, left/right.
- **Structure:** merge cells, split cells (by rows/columns), split
  table, nested tables, row/column selection, multi-cell selection,
  drag-move row/column via hover handles, repeat header row across
  pages, allow row to break across pages, text direction, cell margins,
  cell alignment (horizontal and vertical), table alignment/indentation.
- **Sizing:** AutoFit (AutoFit to Contents/Window, Fixed Column Width),
  Distribute Rows/Columns, drag column borders, drag row borders, drag
  table corner/edge to scale the whole table, numeric Table Properties
  dimensions, exact/minimum row heights, preferred widths/percentages,
  cells/table wrap and floating positioning.
- **Appearance:** table styles gallery and options (header row, first/
  last column, total/footer row, banded rows/columns), borders and
  border presets, shading, borders painter, cell margins, table
  properties tabs (Table, Row, Column, Cell, Alt Text).
- **Editing and data:** captions (Insert Caption), table of figures,
  sort, formulas, convert table↔text, alt text title/description.
- **Keyboard and pointer:** Tab/Shift-Tab navigation, Tab in the last
  cell adds a row, context menu, hover insertion control, resize
  handles with pointer hover feedback, selection with Shift+arrows and
  drag, column/row/cell selection shortcuts.
- **Confirmed cell-deletion shift consequence:** Word's Delete Cells
  dialog offers Shift cells left, Shift cells up, Delete entire row, and
  Delete entire column (Shift cells right/down belong to Insert Cells).
  Shift cells left can shrink a row and leave a ragged hole; Shift cells
  up moves lower cells upward in affected columns and blank-fills the
  bottom. Word's own rows can therefore become ragged/misaligned.

### 2.2 RST, MyST, docutils, and Sphinx

Probes against the pinned engine stack confirmed:

- **`list-table` is the shared rectangular base.** It works in both RST
  and MyST and supports captions, `:widths:`, `:header-rows:`,
  `:stub-columns:`, `:width:`, `:align:`, classes, and multi-block rich
  cells (including nested directives). MyST pipe tables are rectangular
  and inline-only; RST list/simple tables are rectangular and limited
  where exact class/rich representation is needed; export can normalize
  deterministically to `list-table`.
- **Spans are not portable across both formats.** RST grid tables
  support `morerows`/`morecols` spans with rich cell content; MyST does
  not parse RST grid tables and otherwise exposes no portable span
  syntax for list/pipe tables.
- **Cell metadata needs a reserved convention.** RST comments
  `.. sd-cell: ...` and MyST comments `% sd-cell: ...` parse as docutils
  `comment` children inside table entries with no warnings. HTML
  comments fail because raw content is disabled in hardened parsing.
  List-table row-level comments placed before the inner cell list fail
  with `two-level bullet list expected`; row metadata must therefore
  attach inside a cell (the first cell). Vanilla docutils ignores
  comments safely; the Scriptorium extension can consume them.
- **Docutils emits inline widths.** HTML5 output includes
  `<table class="align-center ... " style="width: ...">` and
  `<col style="width: ...%">`, plus `<caption>` and `<th class="head
  stub">`. The inline styles violate the manifest's strict CSP
  (`style-src 'self'`; no style tags/attributes). A trusted Sphinx
  translator must remove inline styles and emit static classes.
- **Importer hardening.** Source import already disables raw content and
  file insertion, rejects `{eval-rst}`, and fails on warning-level
  messages. Tables must preserve these guarantees: malformed cells,
  unknown reserved metadata, unrepresentable table constructs, and
  warnings fail loudly.
- **Immutable source format.** Each grimoire's `source_format` (`rst` or
  `myst`) is immutable; saving/building exports canonical JSON through
  the corresponding writer. A capability that only one source format
  can express must be deliberately ruled and fail loudly in the other.

### 2.3 Existing Scriptorium architecture

- Canonical JSON is `tiptap@1`; `backend/app/conversion/tiptap.py`
  validates/canonicalizes and rejects invalid/unknown node types and
  attrs. `import_doc.py` walks docutils doctrees for both formats and
  currently rejects tables. `export_rst.py`/`export_myst.py` write
  deterministic source with fail-loud representability guards.
- The trusted first-party `scriptorium_lists` Sphinx extension
  (`backend/app/sphinx/theme/scriptorium/lists.py`, staged as
  `scriptorium_lists.py`) already subclasses `HTML5Translator` to add
  `role="list"`, depth, and marker classes. A second independent
  translator override would be order-dependent; decision 0057 R7
  consolidates list and table transforms into one `scriptorium_theme`
  extension with one translator.
- The editor registers extensions and toolbar/dialog UI in
  `frontend/src/editor/EditorSurface.tsx`; CSS lives in
  `frontend/src/styles.css` and mirrors the published theme in
  `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`.
  Existing parity tests (`frontend/src/editor/typography.test.ts`,
  `backend/tests/test_theme_build.py`) enforce stylesheet/class parity.
- The manifest/security pipeline rejects inline styles/scripts and
  style tags; published artifacts are fully static.
- Current D14 table CSS sets cells to `vertical-align: baseline`,
  `text-align: left`, full table width, and horizontal rules only.
- The editor has no table extension. Official TipTap 3.32.1 table
  packages exist as MIT releases; `@tiptap/pm` already supplies
  `prosemirror-tables` 1.8.5 but its stock editor behavior has no
  vertical alignment, cell insert/delete shift commands, row/table
  resizing, styling controls, or Word-like deletion dialogs.

## 3. Approved canonical model

Defaults are omitted. Approved shape (binding in decision 0057):

```text
table                    caption?, colWidths?, tableWidth?, align?,
                         headerRows?, stubColumns?
tableRow                 minHeight?
tableCell | tableHeader  verticalAlign?
```

Notes and invariants:

- **Rectangular grid:** at least 1×1; every row has the same column
  count; no spans/nested tables in Phase 1.
- **Caps (approved):** at most 20 columns, 200 rows, and 4,000 cells per
  table; bounded caption and row-height values.
- **`colWidths`:** table-level integer percentages summing to 100;
  absent means automatic widths. Per-cell `colwidth` arrays are not the
  canonical source of truth.
- **`tableWidth`:** static responsive table-width preset; absent means
  automatic. Exact preset values and class tokens are part of Q-TABLE-C.
- **`align`:** table alignment (static class), exact domain confirmed in
  Q-TABLE-C.
- **`headerRows` / `stubColumns`:** structural leading header-row and
  stub-column counts; `tableHeader` cells must match those positions.
  Header rows publish as column headers; leading stub-column cells as
  row headers.
- **`minHeight`:** row minimum height on the approved bounded rem grid
  (exact grid in Q-TABLE-C); it is a minimum, not an exact clipping
  height.
- **`verticalAlign`:** `top | middle | bottom` on `tableCell` and
  `tableHeader`; omitted means `middle` (R9); `middle` is the product
  default even though Word's default is Top.
- **Horizontal alignment:** reuse `textAlign` on every paragraph/heading
  text block inside selected cells; no cell horizontal-alignment
  attribute. Vertical alignment is independent.
- **Rich cell blocks (approved):** paragraphs, bulleted/ordered lists,
  blockquotes, code blocks, images, admonitions; all existing inline
  marks (bold, italic, underline, strike, code, links) work. Headings
  and nested tables are excluded in Phase 1.
- **Empty cells:** canonicalization keeps one empty paragraph sentinel
  inside an empty cell so ProseMirror/TipTap can represent it; export
  writes an empty cell and import/canonicalization restores the
  sentinel. This is a deliberate documented exception to the normal
  empty-paragraph dropping rule.
- **Caption:** optional plain-text, single-line; rendered as semantic
  `<caption>`.
- **Validation:** wrong node types, invalid/out-of-range/off-grid
  values, inconsistent column counts, invalid header/stub positions,
  unknown/malformed metadata and classes, missing sentinel, and
  unrepresentable content fail loudly with `ConversionError` → HTTP
  `422` on canonicalize/import/export/tree validation, matching the
  existing conversion layer. The editor canonicalizer preserves invalid
  values for fail-loud server rejection where existing features do so.
- **IDs/names:** no database migration is required; canonical JSON stays
  in existing document storage and backup/restore formats. Exact class
  token names and metadata keys are Q-TABLE-C.

## 4. Source representation and conversion

### 4.1 Standard table source

- Both RST and MyST export deterministic standard `list-table` source
  with standard options for caption, header rows, stub columns, widths,
  table width, alignment, and finite classes.
- Import accepts RST list/simple/grid tables and MyST pipe/list tables
  when they map exactly to the canonical rectangular model; export
  normalizes to `list-table`. Any construct that cannot map exactly
  fails loudly with a clear message.
- Source-format-specific tables (for example RST grid tables without
  spans in Phase 1) import only when exact; unsupported forms fail
  loudly rather than degrade.
- The converter validates the full tree recursively before export, as
  existing exporters do, and emits no inline CSS or HTML shortcuts.

### 4.2 Reserved cell metadata (R5)

- Reserved comment inside a cell: `.. sd-cell: ...` in RST, `% sd-cell:
  ...` in MyST. Vanilla docutils treats it as a `comment` and ignores
  it; the trusted Sphinx extension validates, hoists, and removes it.
- Row metadata such as minimum height is attached inside the row's first
  cell using a reserved field; no row-level comment syntax is invented
  outside entries.
- Malformed reserved comments and unknown keys fail import loudly;
  otherwise-unknown non-reserved source comments keep existing behavior.
- Exact metadata keys/grammar are part of Q-TABLE-C; the mechanism is
  approved.
- Later phases may extend the metadata protocol by approved decision;
  they must remain valid/ignored plain source outside Scriptorium and
  must fail loudly on malformed input.

### 4.3 Empty and rich content round-trip

- Rich blocks in cells use the existing mappings (paragraphs, lists,
  blockquotes, code blocks, images, admonitions) through the same
  converter machinery and fail-loud rules; no separate HTML-rich cell
  path.
- Empty cells round-trip as empty cells with the editing sentinel
  restored in canonical JSON.
- Capture/round-trip corpus will include multi-paragraph cells, nested
  lists, quotes, code blocks with languages, images, admonitions, CJK,
  empty cells, header rows/stub columns, captions, widths, vertical and
  horizontal alignment, row minimum heights, max-dimension failure
  cases, malformed metadata, unsupported classes, and both source
  formats.

## 5. Published Sphinx output and CSS parity

### 5.1 Unified trusted extension (R7)

- Consolidate the current list transform and the new table transform
  into one first-party `scriptorium_theme` Sphinx extension with one
  `HTML5Translator` override, staged and loaded with the existing theme
  mechanism. The focused refactor must preserve all 0054–0056 list
  contracts (`role="list"`, `sd-list-*`, depth classes, marker
  formatting) and add regression tests for them.
- The extension validates table metadata/classes against the same
  approved finite set, hoists cell/row metadata to attributes/classes,
  and consumes reserved comments so they do not leak into HTML.
- No third-party Sphinx extension or new runtime dependency is approved
  by 0057.

### 5.2 Semantic, static HTML

- Emit `<table>` with semantic `<caption>` when present, `<thead>` for
  structural header rows and `<tbody>` for body rows, `<th scope="col">`
  for column headers, `<th scope="row">` for stub headers, and `<td>`
  otherwise.
- Convert approved column widths, table width, table alignment, row
  minimum heights, and cell vertical alignment to static `sd-*` classes.
- Override docutils' width-driven inline `style` output completely:
  published HTML must contain no inline style attributes and no style
  tags (strict CSP/manifest rules unchanged). The existing manifest
  verification must prove this.
- Wrap wide tables in a labelled, keyboard-focusable overflow region
  (accessible name, e.g. via caption/label) so narrow viewports scroll
  horizontally without page overflow; published output remains static
  with no table JavaScript.
- `vertical-align: middle` is the normal cell default in both editor and
  published CSS; top/bottom are explicit classes; D14's `baseline` rule
  changes to `middle` with regression coverage and changelog disclosure.
- Header rows repeat across print pages through semantic `<thead>`
  where the browser print engine supports it; no page-layout/print
  pipeline is added.

### 5.3 CSS parity and accessibility

- Editor `.tiptap` and published `.sd-article` share table class names,
  identifiers, geometry, and declarations; parity tests pin them.
- Native table semantics and header scope are required; no
  `role="table"` ARIA padding on native tables unless explicitly needed
  and approved. A caption gives the table an accessible name; the
  overflow region has an accessible label and keyboard focus.
- Editor toolbar states expose `aria-pressed`/mixed states; result
  messages announce structural/selection changes appropriately;
  dialogs trap and restore focus. Every pointer operation has a
  keyboard/dialog equivalent.
- Check contrast, forced-colors behavior, focus visibility, and minimum
  pointer target sizes for table chrome and resize handles.
- No colour styling is added in Phase 1 beyond existing theme tokens;
  Phase 2 also stays theme-token driven.

## 6. Editor architecture and Word-like UX

### 6.1 Dependency and extension model (R6)

- Add official TipTap packages at exact `3.32.1` (MIT):
  `@tiptap/extension-table`,
  `@tiptap/extension-table-row`,
  `@tiptap/extension-table-cell`,
  `@tiptap/extension-table-header`. `@tiptap/pm` already provides
  `prosemirror-tables` 1.8.5.
- Wrap/extend the base extensions locally for:
  - canonical table/row/cell/header attrs and serialization (omitting
    defaults, preserving invalid values for fail-loud server rejection);
  - custom table NodeView and column/row/table resizing plugin with
    pointer hover hints and handles;
  - persisted sizing via classes/attrs, not stock inline widths;
  - cell/row/column selection, commands, and Word-like deletion/insertion
    semantics;
  - empty-cell sentinel paragraph behavior;
  - header/stub structural guarantees.
- No database schema or migration is needed.

### 6.2 Controls and interaction model (R8)

- **Main toolbar:** Insert table picker (grid hover/selection plus a
  dialog for explicit dimensions/caption/options) in the primary toolbar.
- **Contextual Table toolbar:** appears when selection/caret is inside a
  table and offers common row/column operations, alignment, vertical
  alignment, sizing, properties, and delete/clear actions; grouped and
  labelled accessibly like existing toolbar groups.
- **Context menu:** right-click inside cells offers row/column/cell
  commands, properties, and delete options.
- **Hover/pointer controls:** Word-like insertion controls for adding
  rows/columns and visible resize handles for columns, rows, and whole
  table width with hover cues; they never replace keyboard paths.
- **Dialogs:**
  - Insert Table: dimensions, optional caption, header/stub options,
    initial width/layout;
  - Table Properties: caption, alignment, width/auto width, header rows,
    stub columns, row minimum height, cell vertical alignment (plus
    applicable Phase 2 formatting tabs/sections later);
  - Delete Cells: Shift cells left, Shift cells up, Delete entire row,
    Delete entire column, plus Clear contents (R2).
  Dialogs are focused/modal (trap and restore focus), validate inline,
  support Cancel/Escape, and expose accessible descriptions/errors.
- **Keyboard:** Tab/Shift-Tab cell navigation; Tab in last cell inserts a
  new row with focus placement; cell/row/column selection commands and
  multi-cell Shift selection; `Delete` clears contents when whole cells
  are selected; `Backspace` opens the Delete Cells dialog rather than
  silently reshaping the table; resize/value operations have
  keyboard/dialog equivalents; all structural ops undoable with focus
  restoration and announcements.
- **Rich cell editing:** existing text alignment, bold, italic,
  underline, lists, code, links, images, admonitions, etc. must work in
  cells; headings/nested tables remain excluded. Empty cells remain
  editable via the sentinel paragraph.

### 6.3 Rectangular adaptation of Word cell operations (R2)

- Shift cells left: remove selected cell(s); shift remaining cells in
  each affected row left; blank-fill vacated slots at row end.
- Shift cells up: remove selected cell(s); shift lower cells in affected
  columns upward; blank-fill vacated bottom slots.
- Delete entire row/column: remove the row/column and shrink the grid.
- Insert row/column: direct commands; Word's ragged Insert Cells
  shift-right/down is intentionally not offered as a separate ragged
  operation.
- Clear contents: empties cell content but never changes geometry.
- Every operation preserves the rectangular invariant, header/stub
  consistency, and canonical validity.

### 6.4 Sizing UX (R3)

- Column widths snap to the approved percentage grid with minimum
  column width; table width uses approved presets; row height uses the
  bounded minimum-height grid; auto width remains available.
- Whole-table drag changes table width only; it does not scale row
  heights or text size. "Auto width" and "Fit to width" resets are
  provided; content-measuring AutoFit is deferred.
- Numeric/keyboard controls expose the exact allowed values; persisted
  sizing is static classes, with no inline styles/per-artifact CSS.

## 7. Word feature matrix

| Area | Word behavior / feature | Disposition |
|---|---|---|
| Insert | Insert Table dialog/grid, draw table, text↔table | Insert table picker/dialog Phase 1; draw/erase and text↔table deferred/not in program |
| Rows/columns | Insert/delete rows/columns, multi-selection, row/column select | Phase 1 |
| Cells | Delete Cells shifts, Clear contents, cell selection, merge/split | Shift/clear Phase 1 (rectangular adaptation R2); merge/split Phase 3 mandatory |
| Content | Rich multi-block cells, inline formatting, lists, etc. | Phase 1 with approved block set; headings/nested tables excluded |
| Alignment | Horizontal alignment, vertical alignment top/middle/bottom | Phase 1; horizontal via existing `textAlign`; vertical cell attr default middle (R9) |
| Sizing | Column drag, row drag, table corner/edge resize, AutoFit/Distribute, numeric properties | Phase 1 static responsive classes/presets + pointer/keyboard; Auto width/Fit to width resets Phase 1; content-measuring AutoFit and Distribute deferred |
| Structure | Caption, header rows, first column, repeat header across pages, split table | Caption/header/stub Phase 1 (`thead` repeat via browser print); split table deferred |
| Styling | Table style gallery/options, banding, borders, shading, cell margins/padding, text direction | Styles/banding/borders/padding Phase 2 (theme tokens); shading/colour Phase 4 pending editorial colour system; text direction deferred |
| Data | Sort, formulas | Deferred/not in program |
| Metadata | Alt text/title/description | Deferred/not in program |
| Layout | Floating/wrapping tables, page-relative positioning, exact pixel/physical widths, exact heights that clip | Not planned; incompatible with responsive accessible CSP-safe publishing |
| Rows | Ragged rows / Word-exact partial shift holes | Not planned; rectangular invariant with blank-cell backfill (R2) |
| Navigation | Tab/Shift-Tab, Tab adds row at end, keyboard selection | Phase 1 |
| Pointer | Hover insertion controls, resize handles, context menu | Phase 1 with keyboard equivalents |
| Accessibility | Native table semantics, caption name, header scope, keyboard/screen-reader paths | Phase 1; full Playwright/axe tests |

## 8. Phase 2 — advanced formatting (required)

Not optional backlog. Owner directed that these are common, high-value
authoring features and must be included in the table program:

- **Table style library:** named, previewed styles with options such as
  header row, first/last column, total/footer row emphasis; theme-token
  driven.
- **Banding:** banded rows/columns with defined interaction with header
  and total/footer rows.
- **Borders:** table- and cell-level controls/presets (edge selection,
  width, line style) using theme tokens.
- **Cell margins/padding:** user-adjustable spacing/padding; exact
  table/row/cell scope and UI to be proposed.

**Colour boundary:** no free colour choice in Phase 2. Cell
shading/backgrounds, user-selected text colours, border colours, and
palette selection are Phase 4, after Scriptorium's deliberate editorial
colour system exists. Initial Phase 2 styles use approved theme tokens
only.

Before Phase 2 implementation, the owner must approve (Q-TABLE-B): exact
style catalog and option matrix, banding rules, border presets and
controls, padding grids and scope, canonical/source metadata and static
class encoding, and toolbar/dialog/panel UI. Phase 2 preserves all
Phase 1 contracts and adds regression coverage.

## 9. Phase 3 — spans, merge, and split (mandatory committed follow-on)

- **Spans** are the underlying structural mechanism: a cell occupies
  multiple grid columns (`colspan`) and/or rows (`rowspan`). **Merge**
  and **split** are the user operations built on that structure.
- RST grid tables support `morerows`/`morecols` and rich cells.
- MyST pipe/list tables have no portable span syntax. The owner directed
  research into MyST adaptation; if it is not viably representing
  merge/split in MyST, RST/reStructuredText must still have them.
- Candidate directions to research and bring for owner ruling
  (Q-TABLE-A):
  1. **RST-only spans** via grid tables; MyST rejects spans with a clear
     error. No new extension; capability differs by immutable
     `source_format`.
  2. **Scriptorium-specific MyST encoding/directive** for spans; feature
     parity, but source depends on Scriptorium support to build/render
     spans as ordinary MyST may not.
  3. **Valid-but-non-portable metadata encoding** interpreted by the
     trusted extension; source stays parseable, but portability of the
     span semantics is limited; needs validation/fail-loud rules.
- Phase 3 must deliver: canonical span representation + validation
  (rectangular grid coverage, no overlap/orphans, header/stub
  interaction); RST (and approved MyST) import/export with fail-loud
  representation guards; merge/split editor commands/selection/focus/
  undo; accessible HTML (`rowspan`/`colspan`, header scope/association);
  static CSS/theme parity; comprehensive tests and docs.
- Sequencing: research/design opens immediately after Phase 1 is
  delivered and green so the ruling is ready; implementation is Phase 3
  unless the owner explicitly resequences earlier. It must not be
  silently dropped or indefinitely deferred.

## 10. Phase 4 — colour-aware table presentation (dependency)

Cell shading/backgrounds, user-chosen text colours, border colours, and
palette selection wait until Scriptorium has a deliberate editorial
colour system. No table-specific colour system may be invented ahead of
it. Once that system is planned and owner-approved, Phase 4 brings
table styling into it with canonical validation, RST/MyST
representation, static classes, CSP compliance, accessibility contrast
checks, and theme parity.

## 11. Verification strategy

Every phase carries the full Scriptorium Definition of Done (Rules 1, 2,
6, 7, 8):

- **Backend/canonical:** validator/canonicalizer tests incl. wrong node
  types, invalid attrs, limits, inconsistent grids, header/stub
  mismatches, malformed/unknown metadata, empty-cell sentinel, fail-
  loud `ConversionError`/`422`; conversion round-trip corpus for both
  RST and MyST; representability failure tests; tree/save API
  validation.
- **Sphinx/publication:** warning-free `-W` build fixtures; semantic
  HTML assertions (`caption`, `thead`/`tbody`, `th scope`, `<col>`/
  table classes, overflow region); no inline style attributes or style
  tags; manifest/CSP validation; CSS parity with editor; D14 middle
  default; list-extension regression tests after translator refactor.
- **Editor/accessibility:** Vitest unit/component tests for schema,
  commands, selection, deletion semantics, resizing values, dialogs,
  keyboard paths, focus/announcements, canonical JSON; Playwright +
  axe-core end-to-end (insert, rich cell content, formatting, row/column
  operations, all deletion modes, drag/keyboard sizing, undo/redo,
  save/reload, publish/build journey, responsive overflow, caption/header
  semantics, keyboard-only operation, dialog focus, projection/contrast,
  forced-colors/focus visibility). Existing list/editorial browser and
  parity checks remain.
- **Tools/gates:** `scripts/validate-docs.sh`, `git diff --check`,
  backend ruff/format/mypy strict, pytest `-W error`, frontend
  format/lint/typecheck/Vitest/build, `npm audit --audit-level=high`,
  dependency/security gates, docs/brain/changelog updated same commit,
  CI-green verification after push, and brain closeout/promotion per
  branch rules.
- **Performance/robustness:** large tables up to approved caps, many
  rows/cells, rapid resizing/editing, undo stack integrity, copy/paste
  and load/save stability, and no console/network errors.

## 12. Delivery sequence and acceptance gates

1. **Documentation record (0057)** — done in this commit: decision,
   roadmap plan, vision/ethos principle, amendment to 0017, brain/task
   tracking, open questions, changelog, session log. No code changed.
2. **Phase 1A — canonical + conversion:** schema/validation, RST/MyST
   import/export, metadata protocol, corpus/failure tests.
3. **Phase 1B — published bridge:** consolidate `scriptorium_theme`
   translator (lists + tables), semantic HTML, static classes, CSP
   verification, theme CSS including D14 middle default and parity
   tests.
4. **Phase 1C — editor foundation:** dependency pins, local schema/
   extension/NodeView, commands, selection, cell deletion semantics,
   sizing model/classes, canonical serialization.
5. **Phase 1D — Word-like UI/accessibility:** insert picker/dialog,
   contextual toolbar, context menu, hover controls/handles, properties
   and delete dialogs, keyboard navigation, focus/announcements.
6. **Phase 1E — verification and closeout:** Playwright/axe, full gates,
   docs/vision/technology/changelog/brain updates, CI green.
7. **Phase 2 — advanced formatting:** owner approves Q-TABLE-B contract
   → implement style library, banding, borders, cell margins/padding →
   tests/docs/CI.
8. **Phase 3 — spans/merge/split:** open Q-TABLE-A research right after
   Phase 1 green → owner ruling → implement mandatory merge/split/spans
   → tests/docs/CI.
9. **Phase 4 — colour-aware presentation:** after editorial colour
   system plan/ruling → implement → tests/docs/CI.

## 13. Open items and boundaries

- **Q-TABLE-C:** Phase 1 concrete contract values/names (sizing grids,
  presets, minimum/maximum bounds, caption limit, metadata keys/grammar,
  static class tokens, alignment domain) — blocks Phase 1 coding; owner
  approval required before implementation begins.
- **Q-TABLE-B:** Phase 2 style/formatting catalog/presets/grids/UI/source
  design — blocks Phase 2.
- **Q-TABLE-A:** Phase 3 MyST span adaptation/canonical span-source
  design — blocks Phase 3; RST grid tables are proven viable and remain
  the fallback floor per owner direction.
- **Phase 4 dependency:** editorial colour system not yet planned;
  blocks colour-aware table presentation.
- **Explicitly not planned:** floating text-wrapping tables, page-
  relative positioning, exact pixel/physical widths, exact heights that
  clip content, ragged rows, arbitrary inline CSS, raw HTML table
  shortcuts, published table JavaScript, per-artifact CSS, and colour
  controls ahead of the editorial colour system. Deferred Word features
  listed in the matrix require their own owner ruling if pursued.
- **M5:** remains paused under 0042; no M5 code/workflow/pin change.
