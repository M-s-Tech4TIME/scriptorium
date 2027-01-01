# 2027-01-01 — Native tables program (0057, documentation only)

The owner commissioned deep research into Microsoft Word table behavior
and Scriptorium's editor, conversion, Sphinx publication, and theme
layers, then approved a full-stack native tables program with rulings
R1–R8 Option A and R9 owner override Middle. This tranche records the
approved architecture, scope, phases, commitments, and open owner items.
It is **documentation/architecture only**: no table code, schema,
converter, Sphinx extension, CSS, dependency, manifest, or CSP change has
been made.

## Product principle and vision

- Recorded the owner's principle **"Word is the floor, not the ceiling"**
  in `docs/vision.md` and `docs/ethos.md`: Scriptorium matches familiar
  Microsoft Word editorial behaviors and then enhances/expands them with
  its own native improvisations, closing gaps where Word could not while
  preserving source portability, accessibility, deterministic publishing,
  and strict security.
- `docs/vision.md` now records the committed native table program (all
  phases, not yet implemented) and separates aspirational future
  directions from approved commitments. `docs/ethos.md` records the
  product disposition beside the craft ethos without making it a rule or
  gate.

## Decisions and docs

- Added `docs/decisions/0057-native-tables.md` with context, research
  findings, all owner rulings and trade-offs, approved canonical model,
  source/Sphinx/editor architecture, advanced formatting and colour
  boundaries, committed phases, Word feature disposition, verification
  contract, preserved contracts, and open owner items.
- Added `docs/roadmap/native-tables-plan.md` with the full research
  record, Word feature matrix, approved architecture, phased delivery
  sequence, acceptance gates, and boundaries.
- Amended `docs/decisions/0017-m2-design.md` to amend only its
  table-exclusion clause: tables are approved under 0057, while the
  source importer continues to reject them until Phase 1 implements the
  replacement behavior. All other 0017 contracts remain in force.
- Updated `docs/README.md` status, `docs/roadmap/phases.md`, and the
  `docs/technology/conversion.md`, `tiptap.md`, and `sphinx.md` living
  technical notes to point to the approved architecture and clearly mark
  it as not yet implemented.
- Updated `docs/history/PROJECT-HISTORY.md`, `docs/brain/` records
  (PROJECT-SUMMARY, CURRENT-STATE, HANDOFF, TASKS, OPEN-QUESTIONS,
  DECISIONS-INDEX, GLOSSARY, this session log), and
  `docs/changelog/2027-01-01-native-tables.md`.

## Approved program summary

- **Phase 1 — Core rectangular rich tables (approved architecture;
  implementation not started; concrete contract values pending
  Q-TABLE-C):** canonical `table`/`tableRow`/`tableCell`/`tableHeader`
  model with defaults omitted, caps of 20 columns/200 rows/4,000 cells,
  table-level integer percentage `colWidths` summing to 100, static
  responsive sizing classes, structural `headerRows`/`stubColumns` with
  real `th` scope, plain single-line caption, rich cell blocks
  (paragraphs, lists, blockquotes, code blocks, images, admonitions; no
  headings/nested tables/spans), empty-cell sentinel paragraph, and
  cell `verticalAlign` defaulting to **middle**; horizontal alignment
  reuses existing paragraph/heading `textAlign`. Deterministic
  `list-table` RST/MyST export, exact import acceptance, fail-loud
  validation, and reserved invisible cell metadata comments
  (`.. sd-cell:` / `% sd-cell:`) consumed/hoisted by a consolidated
  trusted `scriptorium_theme` Sphinx extension with one HTML5 translator,
  semantic accessible HTML, static classes, suppressed docutils inline
  widths, labelled keyboard-focusable overflow region, and static
  no-JavaScript published output. Editor adds official TipTap
  `3.32.1` table/table-row/table-cell/table-header packages (MIT) with
  local wrapper/NodeView/resizing, rectangular cell-shift deletion
  semantics (Shift left/up blank backfill, row/column shrink, separate
  Clear contents), contextual Table toolbar, insert picker, context
  menu, hover insert/resize handles, properties and Delete Cells dialogs,
  complete keyboard paths, and accessibility. D14 published
  `vertical-align: baseline` changes to `middle` when implemented.
- **Phase 2 — Advanced formatting (required, not deferred; pending
  Q-TABLE-B):** named/previewed table-style library with style options,
  row/column banding, table/cell borders and presets, and user-adjustable
  cell margins/padding — all theme-token driven with **no free colour
  choice**.
- **Phase 3 — Spans, merge, and split (mandatory committed follow-on;
  pending Q-TABLE-A):** spans (`colspan`/`rowspan`) are the structural
  mechanism; merge/split are user operations. RST grid tables support
  spans (`morecols`/`morerows`) with rich cells; MyST has no portable span
  syntax and requires dedicated adaptation research and a separate owner
  ruling, with RST required to have merge/split if MyST is not viable.
  Research opens immediately after Phase 1 is green; the phase cannot be
  silently dropped.
- **Phase 4 — Colour-aware table presentation:** cell shading/
  backgrounds, user-selected text colours, border colours, and palette
  selection wait for a deliberate owner-approved editorial colour system.

## Verification and scope

- Docs-only: no schema, conversion, database, migration, dependency,
  Sphinx extension, CSS, published theme, inline style, or CSP change.
- Local docs validator and `git diff --check` clean. No code gates are
  changed; normal CI workflows run on push.
- Committed as `8c8302b` on `dev`; all three workflows green on
  `8c8302b` (lint-type-test `53095454807`, security `53095454802`,
  packaging `53095454744`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit.
- All previously approved contracts remain in force, including decisions
  0054–0056 list behavior and M5's pause under decision 0042.
- Open owner items recorded: Q-TABLE-C (blocks Phase 1 coding),
  Q-TABLE-B (blocks Phase 2), Q-TABLE-A (blocks Phase 3); Phase 4 awaits
  the editorial colour system.
