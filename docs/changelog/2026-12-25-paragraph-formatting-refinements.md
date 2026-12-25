# 2026-12-25 — Paragraph formatting refinements (0051)

Implements the owner-approved refinements from editorial feedback 1–5
(decision 0051): dynamic Add/Remove spacing toggles, revised toolbar
order with a Special Indent quick menu and no standalone dialog button,
Word-style line-spacing modes with `At`, mutually exclusive
`lineHeightAtLeast`/`lineHeightExact` attributes with 32 new static
classes (155 → 187 total), multi-block nested alignment in one undoable
transaction, and the living owner-governed defaults principle. Decision
0051 supersedes only 0050's deferred Exactly/At least line-mode clauses
and its toolbar/menu/dialog clauses; all other 0047/0050 contracts and
current default metrics remain in force. No migration, no new
dependency, no Sphinx extension, no inline style, and no CSP change; M5
remains paused under 0042.

## Decision and docs

- New binding record `docs/decisions/0051-paragraph-formatting-refinements.md`
  (owner ruled 2026-12-25): records dynamic spacing semantics, toolbar
  order and Special Indent quick-menu behavior, Word-style line-spacing
  modes/`At` defaults, `lineHeightAtLeast`/`lineHeightExact` grids and
  mutual exclusion, `Exactly`/`At least` CSS rendering, multi-block
  alignment, and the living-defaults principle with preserved baseline
  metrics.
- Updated `docs/vision.md` (living owner-governed defaults principle and
  capability map through 0051), `docs/README.md`,
  `docs/architecture/{overview,data-model,api}.md`,
  `docs/technology/{conversion,sphinx,tiptap,frontend,compatibility-matrix}.md`,
  `docs/roadmap/phases.md`, `docs/onboarding/codebase-map.md`,
  `docs/structure/layout.md`, `docs/security/threat-model.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (current state,
  handoff, tasks, open questions, module notes, decision index, project
  summary, glossary, and session log). Historical 0050 decision,
  changelog, session log, and timeline entries remain intact; new 0051
  records were added instead. No migration and no `NOTICE` change.

## Backend

- `app/conversion/tiptap.py`: `FORMAT_ATTRS` extended with
  `lineHeightAtLeast` and `lineHeightExact` (0.25–4 rem in 0.25-rem
  steps; 16 classes each) on `paragraph`/`heading` only; `lineHeight`
  (1–3 in 0.05 steps) retained; mutual exclusion across the three line
  spacing attrs enforced in canonicalization, class parsing, export, and
  recursive tree validation; 187-entry `FORMAT_CLASS_TABLE`; conflicts,
  off-grid/out-of-range, non-numeric/boolean/non-finite, and wrong-node
  values raise `ConversionError` → HTTP `422`; deterministic combined
  export order now ends `lineHeight` → `lineHeightAtLeast` →
  `lineHeightExact`.
- `app/conversion/import_doc.py`, `export_rst.py`, `export_myst.py`:
  existing combined alignment/formatting class paths handle the extended
  schema and fail loudly on conflicting or new invalid classes.
- `app/sphinx/theme/scriptorium/static/scriptorium.css`: 32 new scoped
  rules for `sd-line-height-at-least-*` (`line-height: max(<value>rem,
  1.2em)` documented approximation) and `sd-line-height-exact-*`
  (`line-height: <value>rem`); existing 155 rules, defaults, and
  heading-child/line-block scoping preserved (187 rules total).

## Frontend

- `src/editor/paragraphFormat.ts`: eight-attribute model/grids, 187-class
  table/prefixes, canonicalizer preserving invalid/conflicting/wrong-node
  values for server rejection, line-spacing attr/default helpers,
  Special Indent kind/value helpers, and explicit-positive spacing
  detection.
- `src/editor/selectedBlocks.ts` (new): shared recursive selected
  paragraph/heading collector used by formatting and alignment.
- `src/editor/paragraphFormatExtension.ts`: registers all eight attrs;
  adds `setSpecialIndent`; applying a line-spacing attr clears the other
  two; set/reset/adjust-indent commands use the shared collector across
  selected nested blocks.
- `src/editor/textAlignExtension.ts`: set/unset alignment across all
  selected nested paragraph/heading blocks in one undoable transaction.
- `src/editor/paragraphFormatDialog.tsx`: Word-style line-spacing modes
  `Theme default`, `Single`, `1.5 lines`, `Double`, `At least`, `Exactly`,
  `Multiple`; `At` enabled for At least/Exactly/Multiple with defaults
  `1.5rem`/`1.5rem`/`1` and disabled/implied for fixed presets; mixed and
  conflicting line states display mixed and resolve on mode choice;
  mode switches clear other line attrs; At least ↔ Exactly preserves
  `At`; Reset/OK/Cancel/Escape/validation/focus behavior preserved.
- `src/editor/EditorSurface.tsx`: standalone Paragraph formatting dialog
  button removed; toolbar order is Decrease paragraph indent → Special
  indent dropdown (`None`, `First Line`, `Hanging`) → Increase paragraph
  indent → Line and paragraph spacing dropdown; Special Indent flips sign
  preserving valid per-block magnitude, defaults absent/invalid to
  `0.5rem`, and shows mixed inactive; spacing menu shows dynamic
  `Add`/`Remove Space Before/After Paragraph` labels (Remove only when
  every selected block has explicit positive spacing; Add sets `1rem`,
  Remove sets explicit `0`; mixed normalizes Add then Remove); ribbon
  line presets and Theme default clear all three line attrs;
  `Line Spacing Options…` opens the dialog; alignment active state is
  uniform-only and none active for mixed selections.
- `src/styles.css`: mirrored 32 new line-mode rules plus
  special-indent/spacing menu styles; all 187 rules and existing default
  metrics preserved.

## Tests and verification

- Backend `pytest tests/test_roundtrip.py tests/test_theme_build.py
  tests/test_document_api.py -q -W error`: **350 passed, 6 skipped**
  (DB-gated API tests skip locally and run in CI). Added 187-class
  counts/bijection, grids/ranges, union/canonicalization mutual-exclusion
  conflicts, nested tree conflict rejection, duplicate/conflicting class
  rejection, At least/Exactly round-trips, 187 published HTML/CSS
  assertions, and DB-gated 422/valid API + MyST cases. `ruff check .`,
  `ruff format --check .`, and `mypy --config-file pyproject.toml .`
  clean. Full local pytest shows only the two pre-existing local TLS
  redirect config failures from `/etc/scriptorium/config.env`
  `SC_TLS_REDIRECT_HOST=catalystforge`.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **13 files / 150
  tests**, production build, and `npm audit --audit-level=high` pass
  (same two documented dev-only moderate `minimatch` advisories; no new
  package). Added tests for 8 attrs/187 classes, grids/mapping/helpers,
  three-attr mutual exclusion, Special Indent per-block magnitude/undo,
  dynamic spacing labels/values across single/multi/mixed selections,
  Word-style dialog modes/At/defaults/preservation/conflicts/clearing/
  validation/Reset, quick line-menu clearing, multi-block nested
  alignment single undo/uniform-only active state, and 187-rule
  published/editor parity/declarations.
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Staging browser verification with Vite + mock API calling the real
  backend converters (`canon_doc`, `import_document`, `export_rst`,
  `export_myst`) and the rebuilt real Sphinx preview:
  - Toolbar order verified: Heading level → Paragraph → Admonition →
    Text alignment → Paragraph formatting (Decrease paragraph indent,
    Special indent, Increase paragraph indent, Line and paragraph
    spacing); no standalone Paragraph formatting dialog button.
  - Special Indent menu offers None/First Line/Hanging with correct
    checked state: First Line applied `sd-text-indent-0p5` (computed
    8px), Hanging switched to `sd-text-indent-h0p5` preserving the 0.5
    magnitude (computed -8px), None cleared the class/text-indent; the
    dialog's `By` field reflects the value.
  - Dynamic spacing: with no explicit spacing both labels were `Add …`;
    Add Space Before Paragraph applied `sd-space-before-1` (16px
    padding-top) and reopened as `Remove Space Before Paragraph` while
    After stayed `Add …`; adding After applied `sd-space-after-1` (16px
    padding-bottom) and both became `Remove …`; removing Before applied
    explicit `sd-space-before-0` (0px) and reverted that label to Add
    while After remained Remove.
  - Dialog line modes: `At` disabled on Theme default; selecting At
    least enabled `At` with default 1.5; applying 2.25 produced
    `sd-line-height-at-least-2p25` (computed 36px), reopening showed At
    least/2.25; switching to Exactly preserved 2.25 and applied
    `sd-line-height-exact-2p25` (computed 36px); quick preset 1.5 applied
    `sd-line-height-1p5` (25.5px); Theme default cleared all three line
    attrs and restored 28.05px (1.65 × 17px).
  - Multi-block alignment: mixed selection (one centered paragraph plus
    a default paragraph) left all four alignment buttons unpressed;
    Right align applied `sd-align-right` to both; selecting the whole
    document and choosing Center align applied `sd-align-center` to all
    11 paragraph/heading blocks including nested blockquote and list
    items in one action.
  - Source verification: RST generated
    `.. rst-class:: sd-align-center sd-text-indent-0p5 sd-space-before-0
    sd-space-after-1 sd-line-height-at-least-1p5` in deterministic order
    and emitted nested classes; MyST generated a fenced `{rst-class}`
    block with `sd-text-indent-h0p5 sd-line-height-exact-2p25`.
  - Published preview rebuilt with the real Sphinx runner and loaded on
    port 8010: 483 CSSOM rules parsed (451 prior + 32 new); the new
    At least/Exactly selectors parsed with `max(2.25rem, 1.2em)` and
    `2.25rem` declarations, and computed as 36px inside `.sd-article`.
    Only pre-existing `/favicon.ico` 404 console noise was observed.
- Implementation `9e2afa9` on `dev`; all three workflows green on
  `9e2afa9` (lint-type-test `51742524169`, security `51742524173`,
  packaging `51742524199`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. No
  migration, new dependency, Sphinx extension, inline style, or CSP
  change; existing theme defaults are preserved when new attrs are absent.
