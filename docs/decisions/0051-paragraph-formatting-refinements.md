# 0051 — Paragraph formatting refinements

- **Status:** accepted and implemented (decision 0050 remains in force
  except for the clauses explicitly superseded below)
- **Decided:** 2026-12-25 (owner approved refinements from editorial
  feedback 1–5, including the proposed Scriptorium default metrics)
- **Scope:** paragraph-formatting toolbar/menu refinements, dynamic
  Add/Remove spacing toggles, Special Indent quick menu, Word-style line
  spacing modes with `At` values, multi-block alignment actions, and the
  living-defaults principle. Adds two mutually exclusive canonical
  line-spacing attributes (`lineHeightAtLeast`, `lineHeightExact`) and 32
  static utility classes (155 → 187 total). No database migration, no new
  frontend/backend dependency, no Sphinx extension, no inline style, no
  CSP change, and no pagination/page-layout implementation. M5
  implementation remains paused under decision 0042.

## Context

Decision 0050 implemented the approved paragraph-formatting primitives
with a dedicated toolbar switch/button set, a fixed line-spacing
preset/custom dialog, static Add/Remove menu labels, and line spacing as
a unitless multiplier only. Editorial review feedback 1–5 requested a
more Word-native interaction model: dynamic spacing toggles, a Special
Indent quick menu in the toolbar, fewer duplicate toolbar/dialog
controls, Word-style line-spacing modes (`Single`, `1.5 lines`, `Double`,
`At least`, `Exactly`, `Multiple`) with an `At` value, and alignment
actions that reliably apply across every selected paragraph/heading
including nested blocks.

This record supersedes **only** decision 0050's deferred Exactly/At least
line-mode clauses and its toolbar/menu/dialog-behavior clauses. Every
other 0047 and 0050 contract remains in force: the six existing relative
attributes, grids/ranges, omission/retention rules, class naming/encoding,
deterministic combined RST/MyST export order, order-independent import,
fail-loud validation, section heading-child scoping, line-block first-line
text-indent, additive explicit-spacing workaround, published/editor CSS
parity, dialog mixed/edit-only/Reset/OK/Cancel/Escape/inline-validation/
focus behavior, read-only behavior, and the preserved default metrics
below.

## Living defaults principle

**Scriptorium defaults are living, owner-governed defaults.** They are
not accidental values frozen by whatever a library or initial stylesheet
happened to use, and they are not silently mutable by implementation
details. The assistant participates in proposals by proactively
recommending default metrics and adjustments for owner approval; only the
owner can change them, through an approved decision record with matching
docs, tests, and changelog.

- Absent attributes mean “follow the current Scriptorium default”.
- Explicit attributes remain user overrides stored canonically until
  cleared.
- Existing default metrics are preserved unchanged by 0051: body
  `17px / line-height 1.65`; headings `line-height 1.25` and existing
  margins; existing paragraph/list/quote margins; zero default
  indentation and text-indent; left alignment; Special Indent `None`;
  theme-default line spacing.
- New paragraph-formatting controls are opt-in overrides only. They do
  not alter document defaults or previously unformatted content.
- Changing any Scriptorium default requires an owner-approved decision
  record, matching documentation, regression tests, and a changelog
  entry.

## Owner rulings

### 1. Dynamic Add/Remove spacing toggles

- The line-and-paragraph spacing menu shows `Remove Space Before
  Paragraph` only when **every** selected paragraph/heading block has an
  explicit positive `spaceBefore`; otherwise it shows `Add Space Before
  Paragraph`.
- The same rule applies independently to `spaceAfter`: show `Remove
  Space After Paragraph` only when every selected block has an explicit
  positive `spaceAfter`; otherwise show `Add Space After Paragraph`.
- Unset theme defaults are not positive. Mixed or partial selections
  (some blocks unset, zero, or differing) normalize to `Add …`; choosing
  `Add` sets the side to `1rem` on all selected blocks, and the next
  mutual state shows `Remove …`, which sets that side to an explicit `0`
  on all selected blocks.
- Labels/titles reflect the current state, and actions operate across
  all selected paragraph/heading blocks in one transaction.

### 2. Toolbar layout and Special Indent quick menu

- The standalone `Paragraph formatting` dialog button is removed from
  the toolbar. The dialog remains accessible through `Line Spacing
  Options…` in the line-and-paragraph spacing menu.
- The `Paragraph formatting` toolbar group keeps its position after
  `Text alignment`, in this column order:
  1. `Decrease paragraph indent`
  2. `Special indent` dropdown
  3. `Increase paragraph indent`
  4. `Line and paragraph spacing` dropdown
- The `Special indent` quick menu offers `None`, `First Line`, and
  `Hanging`:
  - `None` clears `textIndent` on every selected block.
  - Switching `First Line` ↔ `Hanging` flips the sign of each block's
    valid existing magnitude while preserving that magnitude per block.
  - Absent or invalid existing magnitudes default to `0.5rem`.
  - `By` remains editable only in the Paragraph formatting dialog; the
    quick menu does not add an inline numeric field.
- The quick-menu active state is uniform-only; mixed selections are
  inactive.

### 3. Word-style line spacing modes

- Canonical schema keeps the `lineHeight` unitless multiplier (1–3 in
  `0.05` steps, explicit `1` retained) and adds two mutually exclusive
  rem-length attrs on `paragraph`/`heading` only:
  - `lineHeightAtLeast`: `0.25–4` rem in `0.25` rem steps (16 classes).
  - `lineHeightExact`: `0.25–4` rem in `0.25` rem steps (16 classes).
- At most one of `lineHeight`, `lineHeightAtLeast`, and
  `lineHeightExact` may be active on a block. Conflicts — in canonical
  JSON, RST/MyST classes, nested trees, save, restore, import, or
  export — fail loudly with `ConversionError` → HTTP `422`. Off-grid,
  out-of-range, non-numeric, boolean, non-finite, and wrong-node values
  fail the same way.
- Static classes continue the existing encoding: `sd-line-height-at-least-*`
  and `sd-line-height-exact-*` with `p` for the decimal point. Total
  static classes: `155 + 32 = 187`. Deterministic combined export order
  remains alignment → `indentStart` → `indentEnd` → `textIndent` →
  `spaceBefore` → `spaceAfter` → `lineHeight` → `lineHeightAtLeast` →
  `lineHeightExact`.
- Dialog `Line spacing` choices are `Theme default`, `Single`, `1.5
  lines`, `Double`, `At least`, `Exactly`, and `Multiple`. `Single`
  maps to `lineHeight: 1`, `1.5 lines` to `1.5`, `Double` to `2`, and
  `Multiple` to a `1–3` multiplier in `0.05` steps. `At least` maps to
  `lineHeightAtLeast`; `Exactly` maps to `lineHeightExact`.
- The `At` field is enabled for `At least`, `Exactly`, and `Multiple`,
  with defaults `1.5rem`, `1.5rem`, and `1` respectively. Fixed presets
  and `Theme default` show a disabled/implied `At` value. Editing a
  line-spacing mode clears the other line-spacing attrs on apply;
  switching `At least` ↔ `Exactly` preserves the existing `At` value,
  while other mode changes apply the relevant defaults as tested.
- The ribbon quick line-spacing menu keeps `Theme default` plus fixed
  presets `1`, `1.15`, `1.5`, `2`, `2.5`, `3`. Choosing Theme or a preset
  clears all three line-spacing attributes before setting the selected
  multiplier (or leaving theme default unset).

### 4. CSS rendering for line-spacing modes

- `Exactly` renders `line-height: <value>rem`.
- `At least` renders `line-height: max(<value>rem, 1.2em)` as the
  owner-approved approximation within native CSS. This is documented as
  an approximation rather than a true font-metric minimum; it never
  shrinks below a 1.2em line box and otherwise honors the selected rem
  value.
- Rules remain scoped published/editor static classes mirrored across
  `scriptorium.css` and `styles.css`; literal bounded values only, no
  author-supplied CSS. All 187 rules are pinned for selector/declaration
  parity.

### 5. Multi-block alignment

- Alignment actions apply to every selected paragraph/heading block,
  including blocks nested in containers (blockquotes, list items,
  callouts, etc.), in one undoable transaction.
- Toolbar active state is uniform-only: an alignment button is active
  only when every selected block has that alignment; mixed selections
  show no alignment button active.
- Alignment schema and fail-loud validation are unchanged from 0047.
- A shared selected-block collector (`selectedBlocks.ts`) serves
  alignment and paragraph formatting so nested selection behavior is
  consistent across actions.

## Implementation

- Backend conversion:
  - `backend/app/conversion/tiptap.py`:
    `FORMAT_ATTRS` extended with `lineHeightAtLeast` and
    `lineHeightExact`; `LINE_SPACING_ATTRS` mutual-exclusion validation in
    canonicalization, class parsing, export, and recursive tree
    validation; 187-entry `FORMAT_CLASS_TABLE`; deterministic export order.
  - `backend/app/conversion/import_doc.py`, `export_rst.py`,
    `export_myst.py`: existing combined class paths work unchanged with
    the extended table and validation.
  - `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`: 32 new
    scoped At least/Exactly rules; existing 155 rules and defaults
    preserved.
- Frontend:
  - `frontend/src/editor/paragraphFormat.ts`: eight formatting attrs,
    line-spacing attrs/defaults, grids/specs, 187-class table/prefixes,
    helpers for special indent kind/value and explicit positive spacing.
  - `frontend/src/editor/selectedBlocks.ts`: shared recursive selected
    paragraph/heading collector.
  - `frontend/src/editor/paragraphFormatExtension.ts`: eight global attrs,
    shared collector, `setSpecialIndent` command, line-attr mutual
    exclusion when applying a mode.
  - `frontend/src/editor/textAlignExtension.ts`: shared collector for
    nested multi-block set/unset alignment in one transaction.
  - `frontend/src/editor/paragraphFormatDialog.tsx`: Word-style line
    modes, `At` enable/default/implied/mixed behavior, conflict handling,
    and clearing rules.
  - `frontend/src/editor/EditorSurface.tsx`: approved toolbar order,
    Special Indent quick menu, dynamic Add/Remove spacing labels,
    unified-line-menu clearing, `Line Spacing Options…` entry point,
    uniform-only alignment active state, standalone dialog button removed.
  - `frontend/src/styles.css`: mirrored 32 new line-mode rules, special
    indentation/spacing menu styles, and preserved defaults.
- Tests:
  - `backend/tests/test_roundtrip.py`: 187-class bijection/counts, grids
    and validation for both new attrs, mutual-exclusion conflicts across
    canonicalize/export/import/nested trees, duplicate/conflicting class
    rejection, At least/Exactly round-trips, deterministic export order.
  - `backend/tests/test_theme_build.py`: 187 published assertions,
    At least/Exactly HTML classes and CSS declarations, preserved
    scoped CSS. `backend/tests/test_document_api.py`: DB-gated 422
    validation (conflicts, off-grid, wrong node types, nested trees),
    canonical save/restore/export expectations, and MyST invalid/valid
    At least/Exactly cases.
  - `frontend/src/editor/paragraphFormat.test.ts`: 8 attrs/187 classes,
    grids/mapping/helpers, quick indent/special indent semantics,
    three-attr mutual exclusion, per-block+undo behavior, canonicalizer.
  - `frontend/src/editor/textAlign.test.ts`: multi-block nested alignment
    in one undoable transaction.
  - `frontend/src/editor/typography.test.ts`: 187 published/editor rule
    parity/declarations.
  - `frontend/src/editor/EditorSurface.test.tsx`: toolbar order/no
    standalone button, Special Indent options/active/magnitude
    preservation/default/mixed per-block+undo, quick line menu
    clearing/Theme/undo, dynamic Add/Remove labels/values across
    single/multi/mixed selections, Word-style dialog modes/At defaults/
    preservation/validation/clearing/Reset, and multi-block nested
    alignment/uniform-only active state.

## Verification

- Backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_build.py tests/test_document_api.py -q -W error`:
  **350 passed, 6 skipped** (DB-gated API tests skip locally and run in
  CI); ruff check/format and mypy strict clean; full local pytest shows
  only the two pre-existing local TLS redirect config failures from
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`.
- Frontend `npm run format:check`, `lint`, `typecheck`, Vitest **13 files
  / 150 tests**, production build, and `npm audit --audit-level=high`
  pass (same two pre-existing dev-only moderate `minimatch` advisories; no
  new package).
- `bash scripts/validate-docs.sh` passes.
- Staging browser verification passes (see changelog/session log for the
  full observed results: real-converter mock, modal focus/At behavior, toolbar order, dynamic spacing labels,
  Special Indent quick menu, multi-block alignment, generated RST/MyST,
  and published CSS rules parsing/loading; only pre-existing
  `/favicon.ico` 404 noise).
- No database migration, no new backend/frontend dependency, no Sphinx
  extension, no inline style, and no CSP change. Existing theme defaults
  and metrics are preserved when the new attributes are absent.
- Implementation `9e2afa9` on `dev`; all three workflows green on
  `9e2afa9` (lint-type-test `51742524169`, security `51742524173`,
  packaging `51742524199`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.

## Disclosures and limits

- Local environment lacks live PostgreSQL/Redis; DB-gated API tests skip
  locally and run in CI.
- `At least` is the approved `max(<value>rem, 1.2em)` CSS approximation;
  it is not a true font-metric minimum line-height solver. `Exactly`
  renders the rem value directly. The unitless `lineHeight` multiplier
  mode remains a literal multiplier.
- The same-style spacing checkbox, paragraph-style system, pagination
  controls, page layout, print, and PDF remain unapproved/not
  implemented (vision-only where recorded in `docs/vision.md`).
- Default metrics remain Scriptorium's guarded values; any future change
  to them requires an owner-approved decision, docs, tests, and
  changelog under the living-defaults principle.
