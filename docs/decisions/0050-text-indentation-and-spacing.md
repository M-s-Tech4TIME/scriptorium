# 0050 — Text indentation, paragraph spacing, and line spacing

- **Status:** accepted and implemented (implementation commit `25f86b5` on
  `dev`; all three workflows green on `25f86b5`; brain closeout and `main`
  ff-only promotion recorded in the brain closeout commit)
- **Decided:** 2026-12-24 (owner approved in Build mode with the defaults
  below)
- **Scope:** native paragraph/heading indentation (`indentStart`,
  `indentEnd`, `textIndent`), paragraph spacing (`spaceBefore`,
  `spaceAfter`), and line spacing (`lineHeight`) with Word-like editor
  controls, CSS-native rendering, Sphinx-native static utility classes,
  RST/MyST round-trips, and fail-loud validation. No database migration, no
  new frontend/backend dependency, no Sphinx extension, no CSP change, and
  no pagination/page-layout implementation. M5 implementation remains
  paused under decision 0042.

## Context

The owner requested Word-like text and paragraph indentation, paragraph
spacing, and line-spacing controls while preserving Scriptorium's
Translation Contract. Sphinx and CSS can express these primitives directly
through native class directives and the published/editor stylesheets, so
this tranche uses CSS-native relative attributes and static utility
classes instead of a custom style system, inline styles, raw HTML, or a
new runtime dependency.

The approach is intentionally a native-first implementation, not a new
standing rule that freezes the stack or forbids future evolution. When
native CSS/Sphinx behavior is insufficient, the limitation is recorded
and an approved workaround or targeted future extension may be considered
under the owner's decision authority.

## Owner rulings

### 1. Canonical schema and validation

- Six canonical relative attributes are allowed only on `paragraph` and
  `heading` nodes, including paragraphs/headings inside nested blocks:

  | Attribute | Canonical range / step | Omission rule |
  |---|---|---|
  | `indentStart` | `0–6` rem in `0.25` rem steps | `0` omitted |
  | `indentEnd` | `0–6` rem in `0.25` rem steps | `0` omitted |
  | `textIndent` | `+/-0.25–4` rem in `0.25` rem steps | `0` omitted |
  | `spaceBefore` | `0–4` rem in `0.25` rem steps | explicit `0` retained |
  | `spaceAfter` | `0–4` rem in `0.25` rem steps | explicit `0` retained |
  | `lineHeight` | `1–3` in `0.05` steps | explicit `1` retained |

- `null`/absent normalizes to unset/omitted for every attribute.
  `textIndent` cannot contain a nonzero magnitude below `0.25` rem.
- Wrong node types (including `doc`, `blockquote`, `bulletList`,
  `listItem`, and `codeBlock`), non-numeric values, booleans, non-finite
  numbers, off-grid values, and out-of-range values raise
  `ConversionError` → HTTP `422` on save, restore, and export.
- The editor canonicalizer omits `null`/`undefined` and zero
  indentation/text-indent on paragraphs/headings, retains explicit zero
  spacing and `lineHeight: 1`, and deliberately preserves invalid/off-grid/
  wrong-node values so the server rejects legacy invalid data loudly
  instead of silently rewriting it.
- Canonical TipTap JSON stays the source of truth; no database schema or
  migration is required.

### 2. Native source representation and round-trip

- Canonical attributes map to bounded static utility classes carried by
  Sphinx's native `rst-class` mechanism: RST `.. rst-class::` before the
  paragraph/heading at the correct indentation, and MyST fenced
  `` ```{rst-class} `` (never `{class}`). No new Sphinx extension, raw
  HTML, inline `style`, or CSP change is introduced.
- RST/MyST export combines alignment and all formatting classes into one
  deterministic directive in order: alignment, `indentStart`, `indentEnd`,
  `textIndent`, `spaceBefore`, `spaceAfter`, `lineHeight`.
- Class naming uses `p` for the decimal point and `h` for hanging
  `textIndent`:

  | Attribute | Class pattern | Class count |
  |---|---|---:|
  | `indentStart` | `sd-indent-start-*` (`0.25`–`6`) | 24 |
  | `indentEnd` | `sd-indent-end-*` (`0.25`–`6`) | 24 |
  | `textIndent` | `sd-text-indent-*` (`0.25`–`4`) / `sd-text-indent-h*` (`-0.25`–`-4`) | 32 |
  | `spaceBefore` | `sd-space-before-*` (`0`–`4`) | 17 |
  | `spaceAfter` | `sd-space-after-*` (`0`–`4`) | 17 |
  | `lineHeight` | `sd-line-height-*` (`1`–`3`) | 41 |

  Total: **155** static classes. Examples: `0.25` → `0p25`, `1.15` →
  `1p15`, `-0.75` → `sd-text-indent-h0p75`.
- Import accepts combined and order-independent alignment/formatting
  classes, validates grid/range through the same canonical rules, and
  fails loudly on unknown/malformed/conflicting formatting classes.
  Section/document/subtitle-level heading classes map to the heading child
  only, preserving 0047 behavior. Paragraph classes on RST line-block
  paragraphs map to the resulting paragraph node.
- Canonical export/import preserves hard-break line blocks and maps
  `textIndent` on line blocks to the first line via
  `.line-block > .line:first-child`.

### 3. Published and editor CSS

- `backend/app/sphinx/theme/scriptorium/static/scriptorium.css` contains
  all 155 published rules with scoped selectors for paragraphs, line
  blocks, headings, and section heading-child-only selectors; every rule
  covers the block or line-block/heading contract without affecting
  section body content.
- `frontend/src/styles.css` mirrors all 155 rules under `.tiptap` with
  matching declarations; `typography.test.ts` pins selector and
  declaration parity.
- Indentation uses logical inline margins (`margin-inline-start` /
  `margin-inline-end`); special indentation uses `text-indent`; line
  spacing is a literal unitless CSS multiplier. Values are literal
  bounded numbers, never author-supplied CSS.
- **Additive spacing workaround (documented):** native CSS margin
  collapsing would collapse adjacent paragraph margins. Therefore an
  explicit `spaceBefore`/`spaceAfter` zeroes that side's base margin and
  applies block padding (`margin-top: 0; padding-top: <value>rem` /
  `margin-bottom: 0; padding-bottom: <value>rem`), so explicitly spaced
  adjacent blocks add their values instead of collapsing. Explicit `0`
  clears that side's base theme margin; unset sides keep the existing
  theme margins. Documents without formatting attributes retain prior
  theme defaults and rendering.
- Line spacing supports the theme default, presets `1`, `1.15`, `1.5`,
  `2`, `2.5`, `3`, and a bounded custom multiplier `1–3` in `0.05` steps.
  It is a literal unitless multiplier rather than Word's “Single” or
  Exactly/At least modes. Published/editor defaults stay 1.65 body and
  1.25 headings when `lineHeight` is unset.

### 4. Editor UX

- A dedicated `Paragraph formatting` toolbar group follows the Text
  alignment group and contains:
  - `Decrease paragraph indent` / `Increase paragraph indent` icon-only
    buttons adjusting `indentStart` by `±0.5` rem per selected block,
    clamped to `0–6` rem (zero omitted).
  - A line-and-paragraph-spacing dropdown (`Line and paragraph spacing`)
    with `Theme default` plus presets `1`, `1.15`, `1.5`, `2`, `2.5`, `3`,
    `Add Space Before Paragraph` (sets `spaceBefore = 1` rem),
    `Remove Space After Paragraph` (sets `spaceAfter = 0`), and
    `Line Spacing Options…` opening the dialog.
  - A `Paragraph formatting` dialog button.
- The Paragraph formatting dialog contains **Indentation** (`Before
  text`, `After text`, `Special` None/First line/Hanging, `By`) and
  **Spacing** (`Before`, `After`, `Line spacing` preset/custom) sections.
  Alignment remains in the existing toolbar only and is not duplicated in
  the dialog.
- Dialog behavior:
  - Blank spacing means theme default; explicit `0` is retained. Unset
    indentation displays `0`. Mixed selections show `Mixed`; only fields
    the user edits are applied, preserving untouched mixed values.
  - Selecting First line/Hanging with an empty `By` defaults `By` to
    `0.5` rem. Changing Special does not auto-adjust `Before text`.
  - `Reset` clears indentation/spacing/line-height without touching
    alignment. `OK` applies atomically; `Cancel` and Escape discard;
    focus restores to the editor.
  - Inline validation prevents invalid/off-grid values and disables `OK`
    while errors exist. Opening focuses `Before text`.
  - All formatting controls are hidden in read-only mode while canonical
    formatted content still renders with its static classes.
- Existing alignment, heading levels, nested blocks, list/blockquote
  paragraphs, code blocks, admonitions, and read-only behavior remain
  preserved.

### 5. Deferred items and vision boundary

- Not approved or implemented: a Word-like “same style” spacing checkbox
  (no paragraph-style system), Exactly/At least line-spacing modes, and
  pagination controls (keep lines together, page break before,
  widow/orphan control).
- `docs/vision.md` records the aspirational future of a continuous versus
  paginated/page layout mode with explicit paper sizes such as A4,
  orientation, margins, headers/footers, page breaks, and exact
  print/PDF output from the same editorial composition. This is vision
  only: no pagination/page-layout/print/PDF implementation is approved in
  decision 0050.

## Implementation

- Backend conversion:
  - `backend/app/conversion/tiptap.py`: `FORMAT_ATTRS`,
    `canonical_format_attr`, bounded 155-entry `FORMAT_CLASS_TABLE`,
    formatting class encoding/decoding, `paragraph_attrs_from_classes`,
    `paragraph_export_classes`, tree validation
    (`validate_paragraph_format_tree`), and canonicalizer handling for
    paragraphs/headings only; existing alignment/class parsing combined.
  - `backend/app/conversion/import_doc.py`: maps combined paragraph/
    heading/section/line-block classes to canonical formatting attrs.
  - `backend/app/conversion/export_rst.py` and `export_myst.py`: emit one
    deterministic combined `rst-class` directive and pre-validate the raw
    tree.
  - `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`: 155
    scoped utility rules with additive spacing behavior.
- Frontend:
  - `frontend/src/editor/paragraphFormat.ts`: six-attr specs, grid/range
    validation, class table/encoding, recursive canonicalizer, quick
    indent clamping, and display helpers.
  - `frontend/src/editor/paragraphFormatExtension.ts`: local TipTap
    extension parsing/rendering formatting classes with set/reset/
    adjust-indent commands across selected paragraph/heading blocks.
  - `frontend/src/editor/paragraphFormatDialog.tsx`: Indentation/Spacing
    dialog with mixed state, edit-only updates, Reset/OK/Cancel/Escape,
    inline validation, special-indent defaults, and focus management.
  - `frontend/src/editor/EditorSurface.tsx`: toolbar group, quick indent,
    line-spacing dropdown actions/presets/options, canonicalizer wiring,
    read-only visibility.
  - `frontend/src/components/ui.tsx`: `Modal` focus callbacks and ref-
    capable `Input` support for dialog focus restoration.
  - `frontend/src/styles.css`: paragraph formatting dialog/menu styles and
    155 editor `.tiptap` utility rules mirroring published declarations.
- Tests:
  - `backend/tests/test_roundtrip.py`: 155-class bijection/counts, grids/
    bounds/zero/retention, wrong-node rejection, deterministic combined
    directives, order-independent import, conflicts/unknown/off-grid class
    failures, section-heading scoping, line-block round-trip.
  - `backend/tests/test_theme_build.py`: published RST/MyST classes,
    scoped CSS selectors/declarations for all 155 rules, section heading
    child-only behavior.
  - `backend/tests/test_document_api.py`: DB-gated save/restore/import
    valid canonical omission/retention and invalid 422 coverage.
  - `frontend/src/editor/paragraphFormat.test.ts`: 13 model/extension/
    canonicalizer tests.
  - `frontend/src/editor/EditorSurface.test.tsx`: 11 paragraph-formatting
    UI tests (toolbar group, indent clamp/undo, line menu presets/theme/
    actions/options, dialog defaults/mixed/edit-only/Reset/OK/Cancel/Escape/
    inline validation/default By/Special behavior/alignment preservation/
    focus restore/read-only).
  - `frontend/src/editor/typography.test.ts`: 155 published/editor
    selector/declaration parity and line-block/section scoping.

## Verification

- Backend targeted `pytest tests/test_roundtrip.py tests/test_theme_build.py
  tests/test_document_api.py -q -W error`: **283 passed, 6 skipped**
  (DB-gated API tests skip locally and run in CI); ruff check/format and
  mypy strict clean; full local pytest **494 passed, 66 skipped, 2 failed**
  (only the two pre-existing local TLS redirect config failures from
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`).
- Frontend `npm run typecheck`, `lint`, `format:check`, Vitest **13 files /
  136 tests**, production build, and `npm audit --audit-level=high` pass
  (same two pre-existing moderate dev-only `minimatch` advisories; no new
  package).
- `bash scripts/validate-docs.sh` passes.
- Staging browser verified the toolbar quick indent (0.5 rem computed
  inline margin), line/paragraph spacing menu, Indentation/Spacing dialog
  focus/Hanging default/inline validation disabling OK, combined generated
  RST directive, and published theme CSS rules parsing/loading (only
  pre-existing `/favicon.ico` 404 noise).
- No database migration, no new backend/frontend dependency, no Sphinx
  extension, and no CSP change. Existing defaults/alignment/typography
  rules remain unchanged when the new attributes are absent.
- Implementation `25f86b5` on `dev`; all three workflows green on `25f86b5`
  (lint-type-test `51640730535`, security `51640730622`, packaging
  `51640730521`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. M5 remains paused under
  0042.

## Disclosures and limits

- Local environment lacks live PostgreSQL/Redis; DB-gated API tests skip
  locally and run in CI.
- Spacing uses a padding workaround rather than native margin collapse to
  meet the additive-explicit-spacing contract; explicit and unset sides
  intentionally have different CSS behavior. Theme defaults when unset
  remain the existing published edge rules.
- Line spacing is a unitless CSS multiplier; Word-style Exact/At least,
  paragraph styles/same-style spacing, table/page layout, pagination,
  headers/footers, print, and PDF are not implemented and require separate
  owner decisions.
- A future stack/architecture evolution is not foreclosed by this record:
  native CSS/Sphinx mechanisms were preferred now because they meet the
  requested contract without adding runtime or administrative surface.
