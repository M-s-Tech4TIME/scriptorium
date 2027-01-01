# 0057 — Native tables: approved program, rectangular foundation, and committed follow-ons

- **Status:** accepted (architecture, scope, and rulings approved);
  **implementation not started**
- **Decided:** 2027-01-01 (owner approved recommended Options A for
  R1–R8 and ruled Middle for R9; also directed that table style library,
  banding, borders, and cell margins/padding are required, not deferred,
  while colour-related table features wait for Scriptorium's editorial
  colour system)
- **Approver:** owner
- **Amends:** decision 0017's table-exclusion clause — tables are now an
  approved native capability delivered as a committed table program; the
  original exclusion remains historical context until Phase 1 replaces
  the import rejection
- **Supersedes:** none (decision 0056 and all prior list/editorial
  contracts remain in force)
- **Scope:** native Word-like tables across the canonical TipTap model,
  RST/MyST conversion, trusted Sphinx publication, static theme CSS, and
  the editorial surface. This record is documentation/architecture only;
  no schema, converter, extension, CSS, dependency, or editor code is
  changed by this decision. M5 implementation remains paused under 0042.
- **Binding implementation plan and research record:**
  `docs/roadmap/native-tables-plan.md`

## Context

Scriptorium's vision is a native Microsoft Word-like authoring
experience with Sphinx as the engine and no shortcuts: every editorial
control must travel through canonical TipTap JSON, validated RST or MyST
source, a warning-free Sphinx build, and static, accessible, CSP-safe
published output.

Before this decision, tables were explicitly rejected by source import
and excluded from the M2 converter scope (decision 0017), no table
extension was installed in the editor, the published theme carried only
the existing D14 table rules, and the strict artifact manifest forbids
inline style attributes and `<style>` elements. The owner commissioned
deep Word behavior research and a full-stack table design, then approved
the program below with two changes to the assistant's recommendations:
R1 keeps the rectangular foundation now but commits merge/split/spans as
a mandatory future phase, and R9 sets Scriptorium's default cell vertical
alignment to Middle rather than Top. The owner also directed that the
table style library, banding, borders, and cell margins/padding are
common, required features, not optional backlog; only colour-related
table features wait for a deliberate editorial colour system.

## Product principle — Word is the floor, not the ceiling

This decision records and applies the owner's product direction:

> Scriptorium is inspired by Microsoft Word, but it is our own editorial
> platform. It should match the familiar Word-like experience people
> rely on, then enhance and expand it in its own way — closing gaps where
> Word could not. Word is the floor, not the ceiling.

Concretely, for tables: Scriptorium matches familiar editorial behaviors
(insert/delete, rich cells, alignment, resizing, hover controls,
properties and deletion dialogs, keyboard operation), while making its
own responsible choices where Word's model conflicts with portable
Sphinx source, accessible HTML, CSP-safe static publishing, or
responsive reading (for example, rectangular grids with explicit
blank-cell backfill instead of ragged row holes, and static responsive
classes instead of inline widths). This principle is also recorded in
`docs/vision.md` and `docs/ethos.md`.

## Research findings the design relies on

- **RST and MyST share a strong base only for rectangular tables.**
  `list-table` works in both formats and supports captions, `:widths:`,
  `:header-rows:`, `:stub-columns:`, `:width:`, `:align:`, classes, and
  rich multi-block cell content. RST grid tables support cell spans
  (`morecols`/`morerows`) with rich cells, but MyST does not parse grid
  tables and MyST pipe/list tables expose no portable row/column span
  syntax. MyST pipe tables are also inline-only and rectangular.
- **Table cells have no native source attributes.** A small reserved
  metadata protocol is required for vertical alignment and row minimum
  height. RST `.. sd-cell: ...` and MyST `% sd-cell: ...` parse as
  docutils `comment` children inside entries with no warnings; HTML
  comments fail because raw content is disabled. Row metadata must
  travel on the row's first cell because a row-level comment before the
  inner cell list breaks `list-table` parsing.
- **Docutils emits inline styles for widths.** Docutils/HTML5 emits
  `<table style="width: ...">` and `<col style="width: ...%">`; both
  violate the manifest's strict CSP (`style-src 'self'`, no inline
  styles). Published geometry must become static classes through a
  trusted Sphinx translator.
- **Stock TipTap table support is a base, not the product.** Official
  `3.32.1` packages exist as MIT releases and `@tiptap/pm` already
  supplies `prosemirror-tables` 1.8.5. The stock packages have column
  resizing only, write inline widths, and lack vertical alignment,
  cell-shift deletion, row/table resizing, and Scriptorium-specific
  canonicalization/UI.
- **Word permits ragged rows; Scriptorium's native structures do not.**
  Word's Delete Cells Shift left can shrink a row and leave a ragged
  hole; Shift up moves affected-column cells upward and blank-fills the
  bottom. ProseMirror tables, accessible HTML tables, and `list-table`
  all assume a coherent grid, so Scriptorium adapts the behavior
  explicitly (R2).
- **One translator must own both list and table publication.** The
  existing first-party `scriptorium_lists` Sphinx extension already
  replaces the HTML5 translator to restore `role="list"`. A second
  independently chaining translator extension would be order-dependent
  and could silently drop list semantics; the trusted extensions must
  be consolidated (R7).
- **Existing D14 table styling** sets cells to `vertical-align:
  baseline`, left text alignment, full table width, and horizontal
  rules only. The approved default change in R9 replaces `baseline`
  with `middle` when tables are implemented.

## Owner rulings

Each ruling below records the options presented, the trade-offs, and
the owner's decision. R1–R8 approved Option A; R9 approved Middle.

### R1 — First-release table scope

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Rectangular rich tables in both RST and MyST now: no merged/split cells, nested tables, or headings in cells; approved rich cell blocks and limits. Merge/split/spans are a committed mandatory later phase. | Portable, accessible rectangular source and clean round trips immediately; merge/split wait for a dedicated source ruling. |
| B | Include merged cells now only for RST grimoires using grid tables; MyST rejects spans. | More Word-like sooner, but capability differs by immutable grimoire `source_format` and requires a second table writer. |
| C | Include spans in both formats through a Scriptorium-specific MyST encoding/directive. | Feature parity, but source no longer builds as ordinary MyST without Scriptorium-specific support. |

**Ruling — A now.** The first delivery is rectangular rich tables in both
source formats. **Merge cells, split cells, and table spans are a
mandatory committed follow-on (Phase 3), not an optional idea or
indefinite backlog.** The owner explicitly directed that MyST adaptation
be researched; if merge/split cannot be represented viably in MyST,
RST/reStructuredText must still have them. Detailed terminology,
research status, options, and sequencing are recorded under
"Committed Phase 3 — spans, merge, and split" below and tracked in
`docs/brain/OPEN-QUESTIONS.md` (Q-TABLE-A).

### R2 — Cell deletion semantics

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Rectangular invariant with blank-cell backfill for Shift left/up, true grid shrinkage for Delete row/column, and separate Clear contents. | Predictable, accessible, representable in RST/MyST and ProseMirror; differs from Word's ragged-row holes. |
| B | Implement Word-exact ragged rows. | Requires a non-rectangular canonical model, custom source encoding, custom HTML/Sphinx translation, and weaker table semantics. |
| C | Make partial shifts shrink the whole grid or reject them unless a full row/column is selected. | Simpler, but removes useful cell-shift behavior or changes unrelated cells. |

**Ruling — A.** Word's Delete Cells dialog options are confirmed as
Shift cells left, Shift cells up, Delete entire row, and Delete entire
column (Shift cells right/down belong to Insert Cells, not deletion).
Under Scriptorium's rectangular model:

- **Shift cells left:** cells to the right move left; vacated slots at
  the end of that row become empty cells.
- **Shift cells up:** lower cells in the affected columns move up;
  vacated bottom slots become empty cells.
- **Delete entire row / column:** genuinely shrinks the grid.
- **Insertion:** direct Insert row/column commands replace Word's ragged
  Insert Cells shift-right/down operations.
- **Clear contents:** clears cell content without changing geometry.
- `Delete` clears contents when whole cells are selected; `Backspace`
  opens the cell-deletion dialog instead of silently reshaping the
  table. All structural operations are undoable with focus restoration
  and announcements.

### R3 — Sizing model

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Static responsive classes: column widths on an integer percentage grid with a minimum column width, table-width presets, row minimum heights on a bounded rem grid; auto widths available; pointer drag snaps; keyboard/dialog controls the exact values; no inline styles or per-artifact CSS; whole-table drag changes width only. | Responsive, CSP-safe, deterministic classes and source; not arbitrary physical measurements; exact heights that clip content are avoided. |
| B | Store exact numeric widths/heights and generate an external CSS asset per artifact or use permissive HTML width attributes. | Closer to Word numbers, but adds generated-asset/cache/manifest complexity and exact heights reflow/clip badly. |
| C | Fixed pixel/rem widths with horizontal scrolling. | Closest to Word measurements, but poor for narrow screens and unlike Scriptorium's responsive publishing. |

**Ruling — A.** Persisted sizing uses static classes, never inline
styles or per-artifact CSS. Implementation details of the allowed
grids, presets, minimums, and class tokens are part of the concrete
Phase 1 implementation contract requiring owner approval before coding
(Q-TABLE-C).

### R4 — Cell horizontal alignment

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Apply the existing paragraph/heading `textAlign` to all selected text blocks inside the cells; only vertical alignment is a cell attribute. | No duplicate state or precedence conflicts; matches how Word stores cell text alignment; reuses existing alignment contracts. |
| B | Add a separate cell-level horizontal-alignment attribute. | Convenient in isolation, but duplicates existing alignment controls, needs override rules, and expands the metadata protocol. |

**Ruling — A.**

### R5 — Source metadata encoding

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Reserved invisible comments inside cells, hoisted by the trusted Sphinx extension. | Works for empty and multi-block cells, remains valid plain RST/MyST, and is ignored outside Scriptorium. |
| B | Reserved `rst-class` classes on the first content block. | Standard syntax, but empty cells need placeholder content and multi-block cells need awkward attachment. |
| C | A custom table/cell directive. | Cleanest structured syntax, but source cannot be parsed or built without Scriptorium-specific extensions and duplicates standard table syntax. |

**Ruling — A.** The reserved convention is `.. sd-cell: ...` in RST and
`% sd-cell: ...` in MyST inside the cell. Row metadata (such as minimum
height) travels on the row's first cell. The trusted extension consumes
and removes the comments; vanilla docutils ignores them safely.
Malformed reserved metadata and unknown keys fail import rather than
being dropped. The exact metadata grammar and key names are part of the
Phase 1 implementation contract (Q-TABLE-C), with the approved
mechanism fixed here.

### R6 — TipTap dependency choice

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Add the official `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-cell`, and `@tiptap/extension-table-header` packages at exact `3.32.1` (MIT), then wrap/extend them locally for the custom schema, NodeView, and resizing behavior. | Reuses maintained editing commands and selection behavior; adds four direct dependencies. |
| B | Build everything locally over the already-present ProseMirror table module. | No new packages, but substantially more custom editing code and maintenance risk. |

**Ruling — A.** `@tiptap/pm` already supplies `prosemirror-tables` 1.8.5;
the four official table packages are added at exact `3.32.1` and
extended locally. No other dependency is approved by this decision.

### R7 — Sphinx extension architecture

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Consolidate trusted list and table transforms into one `scriptorium_theme` extension with one HTML5 translator. | Clean, order-independent, and avoids breaking list semantics; requires a focused refactor of the recently delivered list extension and generated configuration. |
| B | Add a separate `scriptorium_tables` extension and chain translator overrides with `scriptorium_lists`. | Smaller immediate diff, but brittle extension-order coupling between two `set_translator` overrides. |

**Ruling — A.** One trusted first-party `scriptorium_theme` extension
owns the shared HTML5 translator and both list and table doctree
transforms. The existing list behavior (`role="list"`, classes, depth,
marker formatting) is preserved with regression coverage.

### R8 — Table editing interface

| Option | Description | Trade-offs |
|---|---|---|
| **A (selected)** | Contextual Table toolbar row inside tables, main-toolbar insert picker, right-click menu, hover insert/resize handles, and focused properties/delete dialogs, with complete keyboard equivalents. | Most Word-like and discoverable; adds conditional toolbar chrome. |
| B | Floating selection bubble only. | Compact, but can cover cells, behaves poorly at edges/touch, and complicates focus and assistive-technology behavior. |
| C | Side panel only. | Stable and accessible, but slower and much less Word-like. |

**Ruling — A.** No command is hover-only or pointer-only.

### R9 — Default vertical alignment (owner override of recommendation)

| Option | Description | Trade-offs |
|---|---|---|
| A | Default cells to Top alignment, matching Word's own default; change D14's `baseline` to `top`. | Consistent with Word, but does not match the owner's desired Scriptorium default. |
| B | Keep `baseline` for existing/default tables and make Top explicit. | Preserves current visuals exactly, but leaves the default inconsistent with a clean cell-alignment model and requires extra serialized state. |

**Owner ruling — Middle.** The default vertical alignment of every cell
is **Middle**, not Top and not baseline. `baseline` is not equivalent to
`middle`: `baseline` aligns the first text baselines of cells in a row,
whereas `middle` vertically centres the cell's content in the cell box.
Therefore:

- omitted canonical `verticalAlign` means `middle`;
- `middle` is the editor and published default;
- `top` and `bottom` are explicit alternatives;
- editor and published CSS use `vertical-align: middle` for normal
  cells;
- the current D14 published rule `vertical-align: baseline` changes to
  `middle` when tables are implemented, with regression coverage and
  changelog disclosure;
- Word's default is Top, but Scriptorium's owner-governed product
  default is Middle.

## Approved architecture contract

The full design and Word feature matrix are in
`docs/roadmap/native-tables-plan.md`. The binding decisions are:

### Canonical model

All defaults are omitted from canonical JSON. The approved node/attr
shape is:

```text
table                    caption?, colWidths?, tableWidth?, align?,
                         headerRows?, stubColumns?
tableRow                 minHeight?
tableCell | tableHeader  verticalAlign?
```

- **Geometry:** rectangular tables, at least 1×1, with a consistent
  column count across every row. Spans and nested tables are absent in
  Phase 1 (R1).
- **Limits:** finite caps are required; approved caps are 20 columns,
  200 rows, and 4,000 cells per table, with bounded caption and
  row-height values (concrete Phase 1 grid/bound values under
  Q-TABLE-C).
- **Widths:** table-level integer percentage `colWidths` summing to 100,
  not duplicated per-cell `colwidth` arrays; absent widths mean
  automatic layout. This removes ProseMirror's fragile per-cell width
  invariant and makes CSP-safe static class output straightforward.
- **Headers:** `headerRows` and `stubColumns` are structural leading
  positions. `tableHeader` cells must agree with those positions and
  publish as real `<th scope="col">` / `<th scope="row">`, not merely
  bold styling.
- **Vertical alignment:** `verticalAlign` is a new cell attribute with
  values `top | middle | bottom`; omitted means `middle` (R9).
- **Horizontal alignment:** uses the existing paragraph/heading
  `textAlign` model across every text block selected inside cells; no
  second cell-level horizontal alignment attribute (R4).
- **Rich cell content:** all existing inline marks work. Approved block
  content is paragraphs, bulleted/ordered lists, blockquotes, code
  blocks, images, and admonitions. Headings and nested tables are
  excluded.
- **Empty cells:** canonicalization retains one empty paragraph as an
  editing sentinel inside an empty cell (a deliberate exception to the
  normal "drop empty paragraphs" rule); export writes an empty source
  cell.
- **Caption:** optional plain-text single-line caption rendered as the
  semantic `<caption>`.
- **Error handling:** validation follows the existing fail-loud
  `ConversionError` / HTTP `422` pattern; unsupported constructs,
  malformed metadata, wrong node types, unknown keys, invalid
  grids/values, and unrepresentable source fail loudly rather than
  degrading silently.

### Source representation and conversion

- Both RST and MyST emit standard `list-table` for rectangular tables,
  with standard options for caption, `:header-rows:`, `:stub-columns:`,
  `:widths:`, `:width:`, `:align:`, and finite style classes.
- Import may accept RST list/simple/grid tables and MyST pipe/list
  tables when they map exactly; export normalizes deterministically to
  `list-table`. Anything not exactly representable fails loudly.
- Cell metadata uses the reserved invisible comments in R5; row metadata
  travels on the first cell; the trusted Sphinx extension consumes it.
- Each grimoire's `source_format` remains immutable (`rst` or `myst`);
  both formats support Phase 1 rectangular tables.
- Phase 2 and Phase 3 source encodings are designed in their own
  approved slice plans; no Phase 2/3 syntax is decided here.

### Published Sphinx output

- One trusted first-party `scriptorium_theme` Sphinx extension owns the
  shared list and table doctree transforms and one HTML5 translator
  (R7).
- It hoists and validates cell/row metadata, converts approved widths,
  table width, alignment, and row heights into static `sd-*` classes,
  and suppresses every width-driven inline style.
- It emits semantic caption, `thead`/`tbody`, `th` scope, and
  header/stub structure.
- Wide tables are wrapped in a labelled, keyboard-focusable overflow
  region.
- Published output remains completely static — no table JavaScript.
- Editor and theme CSS share the same classes, identifiers, geometry,
  and declarations, enforced by the existing stylesheet-parity test
  pattern. D14 vertical alignment changes from `baseline` to `middle`
  (R9).
- Strict CSP is preserved: no inline styles, no `<style>` elements, no
  per-artifact CSS, no raw HTML shortcuts.

### Editor behavior and UX

- A local Scriptorium table extension layered on the official TipTap
  table packages (R6), with a custom table NodeView and resizing plugin.
  Persisted sizing uses classes, not ProseMirror's stock inline-width
  behavior.
- Core interactions: insert-table grid picker and dialog in the main
  toolbar; contextual **Table** toolbar when the cursor or selection is
  inside a table; right-click cell/row/column context menu; hover
  insert-row/column controls and visible resize handles for columns,
  rows, and whole-table width; numeric/keyboard equivalents for every
  pointer operation.
- Table Properties dialog covers caption, alignment, width,
  headers/stubs, row minimum height, and cell vertical alignment.
  Delete Cells dialog covers Shift cells left, Shift cells up, Delete
  entire row, Delete entire column, plus Clear contents (R2).
- Rich cell content uses all existing editorial features: text
  alignment, bold, italic, underline, bulleted/ordered lists, and the
  other approved inline/block capabilities.
- Word-like navigation and selection: Tab/Shift-Tab, Tab in the last
  cell adds a row, row/column/cell selection, multi-cell selection,
  undoable structural operations with focus restoration and
  screen-reader announcements.
- Accessibility: native table semantics in editor and published DOM,
  captions provide accessible names, correct header scope, no
  layout-table ARIA, dialog focus trap/restore, announced selection and
  structural changes, toolbar pressed/mixed states, keyboard paths for
  every action, contrast/forced-colors/focus/pointer-target checks.
- Table semantics remain a table in the editor even when empty; the
  editing sentinel paragraph is not exported as visible content.

## Advanced formatting (Phase 2, owner-directed requirement)

The owner reversed the assistant's initial deferral: table style library,
banding, borders, and cell margins/padding are **required table program
features**, delivered in Phase 2 after the rectangular core. Only
color-related concerns remain deferred until Scriptorium has a
deliberate editorial colour system.

Approved required scope:

- **Table-style library:** named, previewed table styles with style
  options such as header row, first/last column, and total/footer row
  emphasis.
- **Banding:** banded rows and banded columns, with the style defining
  how banding interacts with header/total rows.
- **Borders:** table- and cell-level border controls and presets — edge
  selection, width, and line style — using Scriptorium theme tokens.
- **Cell margins/padding:** user-adjustable cell spacing/padding, with
  the exact table/row/cell scope and UI to be designed and approved.

**Colour boundary (Phase 4):** cell shading/backgrounds, user-selected
text colours, border colours, and palette selection are deferred until
Scriptorium has a deliberate editorial colour system. Initial Phase 2
styles, banding, borders, and padding use approved theme tokens only.
This avoids creating a one-off table colour system that would later
conflict with broader editorial colour controls.

The exact style catalog, border presets, spacing grids, source metadata
extension, CSS classes, and UI are **not** decided here. They are
proposed for owner approval when Phase 2 is planned
(Q-TABLE-B) before implementation.

## Committed Phase 3 — spans, merge, and split

Terminology: **spans are the underlying structural mechanism** — a cell
occupying multiple grid columns (`colspan`) and/or rows (`rowspan`).
**Merge and split are the user operations** built on that structure.

The owner made merge cells and split cells a core priority and directed
that if MyST cannot adapt, RST must still have them. Research status:

- RST grid tables support spans (`morecols`/`morerows`) with rich cell
  content.
- Standard MyST pipe tables and `list-table` have no native row/column
  span syntax.
- MyST adaptation options require dedicated research and a separate
  owner ruling before Phase 3 implementation:
  - **RST-only spans** via grid tables; MyST rejects span constructs —
    no new extension, but capability differs by immutable
    `source_format`.
  - **Scriptorium-specific MyST encoding/directive** — feature parity,
    but source no longer builds as ordinary MyST without Scriptorium
    support.
  - **Valid-but-non-portable metadata encoding** — keep source parseable
    while the extension interprets span metadata; portable parsing does
    not mean portable span rendering.
- Phase 3 must design and document the chosen canonical span
  representation, validation/canonicalization, RST/MyST import/export,
  semantic HTML (`rowspan`/`colspan` with accessible header
  relationships), editor merge/split commands/selection/focus/undo,
  CSS parity, and tests. It is a mandatory committed phase, not
  optional; its design research opens immediately after Phase 1 is
  green (Q-TABLE-A).

## Committed table program phases

1. **Phase 1 — Core rectangular tables (0057 foundation):** canonical
   schema/validation; RST/MyST import/export and corpus/failure tests;
   consolidated `scriptorium_theme` extension and CSP-safe static HTML/CSS;
   editor table extension/NodeView/commands/selection/resizing; Word-like
   toolbar/dialogs/handles/context menu/keyboard/accessibility; full
   browser/accessibility verification and documentation. Default vertical
   alignment is Middle; D14 baseline changes to middle.
2. **Phase 2 — Advanced formatting (required):** named table style
   library and style options; row/column banding; borders; cell
   margins/padding; all theme-token driven, no free colour choice.
   Exact catalog/presets/grids/UI/source encoding require owner approval
   before implementation (Q-TABLE-B).
3. **Phase 3 — Spans, merge, and split (mandatory committed follow-on):**
   dedicated MyST research and owner source ruling (Q-TABLE-A); spans
   canonical model and conversion; merge/split editor operations;
   accessible HTML and theme CSS; RST grid table support (and MyST if
   approved); full tests. Research/design opens immediately once Phase 1
   is delivered and green; implementation is Phase 3 (or earlier only by
   explicit owner resequencing) and cannot be silently dropped.
4. **Phase 4 — Colour-aware table presentation (blocked on editorial
   colour system):** cell shading/backgrounds, text/border colour
   controls, palette selection integrated with the broader editorial
   colour system once that system is deliberately designed and approved.

M5 implementation remains paused under decision 0042; the table program
is an owner-approved editorial tranche while M5 stays paused.

## Word feature disposition recorded by this decision

The detailed matrix is in `docs/roadmap/native-tables-plan.md`. Summary:

- **Phase 1 core:** insert table; row/column insert/delete; multi-cell
  selection; cell deletion/clear contents; captions; header rows/first
  column; vertical/horizontal alignment; column/row/table resizing;
  navigation shortcuts; hover insertion/resize; properties dialog.
- **Adapted:** ragged cell shifts become rectangular blank-cell backfill
  (R2); physical measurements become responsive static classes (R3);
  whole-table resize changes table width only, not row heights/text
  size; repeat-header-row across pages is via semantic `<thead>` and
  browser print behavior where supported; AutoFit is basic Auto width
  and Fit to width resets (content-measuring AutoFit deferred).
- **Phase 2:** table style library/options, banding, borders, cell
  margins/padding (theme tokens; colour-free).
- **Phase 3:** merge/split cells and spans.
- **Phase 4:** colour-aware presentation after editorial colour system.
- **Deferred/not planned in this program:** table styles with
  user-selected colours, cell shading/background colours, row/column
  reorder, sort, convert text↔table, text direction, formulas, alt-text
  descriptions, draw/erase table, floating text-wrapping tables,
  page-relative positioning, exact heights that clip content, pixel
  widths, arbitrary inline CSS, and ragged rows. These are not approved
  and require their own owner ruling if pursued. (Repeat header rows and
  other standard Word behaviors remain recorded in the roadmap research
  matrix; nothing here silently removes a previously approved contract.)

## Verification contract

- Canonical validation; failed-round-trip negatives; rich and empty
  cells; both RST and MyST; metadata protocol; CSP/no-style publication;
  semantic HTML (`caption`, `thead`/`tbody`, `th scope`, overflow
  region); CSS parity including D14 middle default.
- Playwright + axe-core: insertion, rich editing, drag and keyboard
  resizing, all deletion modes, undo, save/reload, publish/full-stack
  journey, responsive overflow, focus behavior, keyboard-only operation,
  assistive semantics, and contrast/forced-colors/focus visibility.
- All normal blocking gates remain in force: lint/type/test, security,
  docs, brain, packaging, npm audit, and CI-green verification after
  push. Regression tests are required for every fix/behavior; previously
  approved behavior must be preserved (Rule 8); any unavoidable break
  requires owner approval, decision record, and migration/rollback plan.

## Preserved contracts and boundaries

- Canonical `tiptap@1` JSON remains the single stored truth; RST/MyST are
  export/source formats; fail-loud conversion remains mandatory.
- Existing list/editorial contracts (including decision 0056) remain in
  force; the shared translator refactor must preserve all list behavior.
- Strict CSP and static published artifacts unchanged: no inline styles,
  no `<style>`, no raw HTML shortcuts, no table JavaScript in published
  output, no per-artifact generated CSS.
- Existing M5 pause under 0042 unchanged; no M5 code, workflow, or pin
  changes.
- This record is docs-only. No schema, converter, Sphinx extension, CSS,
  dependency, editor code, or test is changed by decision 0057 itself.

## Open owner items

- **Q-TABLE-C (Phase 1 implementation contract):** exact sizing grids
  and bounds (percentage column width step/minimum, table-width presets,
  row minimum-height rem grid/bounds), caption length bound, concrete
  metadata grammar/keys, and static `sd-*` class token names. Blocks
  Phase 1 coding; the owner approved the mechanisms/principles in R1,
  R3, R5, R9 and the architecture above, but exact values/names require
  owner approval before implementation.
- **Q-TABLE-B (Phase 2):** table style catalog/style options, banding
  interaction rules, border presets/edge controls, cell
  margin/padding grids and scope, source encoding, static classes, and
  UI/dialog design. Blocks Phase 2 only.
- **Q-TABLE-A (Phase 3):** MyST adaptation strategy for spans and the
  canonical span/source design; RST grid-table support is already proven
  viable and is the fallback floor. Blocks Phase 3 only.
- **Phase 4 dependency:** editorial colour system and palette controls;
  no colour-aware table presentation before that separate owner-approved
  plan.

## Record status and closeout

This documentation-only decision and its plan were committed as `8c8302b`
on `dev`; all three workflows were green on `8c8302b` (lint-type-test
`53095454807`, security `53095454802`, packaging `53095454744`); the
brain closeout was committed and `main` fast-forwarded (ff-only) to the
final `dev` closeout commit. No table implementation has started. Open
owner items Q-TABLE-C (Phase 1 contract values/names), Q-TABLE-B (Phase 2
specification), Q-TABLE-A (Phase 3 MyST span research/ruling), and the
Phase 4 editorial colour-system dependency remain in force. M5 remains
paused under decision 0042.
