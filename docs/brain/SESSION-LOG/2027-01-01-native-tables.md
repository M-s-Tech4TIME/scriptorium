# Session log — 2027-01-01 — native tables program documentation

## Scope

Record the owner-approved native tables program after deep research into
Microsoft Word table behavior and Scriptorium's editor, canonical
conversion, Sphinx publication, static theme, accessibility, and security
layers. This is a documentation/architecture-only tranche: no table code
has begun. M5 remains paused under decision 0042.

## Delivered

- `docs/decisions/0057-native-tables.md`: binding owner-approved
  architecture and rulings — R1–R8 Option A, R9 owner override Middle
  (default cell vertical alignment middle; D14 `baseline`→`middle` when
  implemented); "Word is the floor, not the ceiling" principle; approved
  canonical model, source/Sphinx/editor design, advanced formatting and
  colour boundaries, committed phases, Word feature disposition,
  verification contract, preserved contracts, and open owner items
  Q-TABLE-A/B/C.
- `docs/roadmap/native-tables-plan.md`: full research record, Word
  feature matrix, approved architecture, phased delivery sequence,
  acceptance gates, and boundaries.
- Amended `docs/decisions/0017-m2-design.md` table-exclusion clause only;
  importer keeps rejecting tables until Phase 1 replaces that behavior.
- Updated `docs/vision.md` (Word-is-floor principle, committed native
  table program and phases, separated aspirational directions) and
  `docs/ethos.md` (product disposition beside craft ethos, not a rule or
  gate).
- Updated `docs/README.md`, `docs/roadmap/phases.md`,
  `docs/technology/conversion.md`, `docs/technology/tiptap.md`,
  `docs/technology/sphinx.md`, and `docs/history/PROJECT-HISTORY.md` with
  accurate current-state and planned-architecture notes (explicitly not
  implemented).
- Updated brain records: `PROJECT-SUMMARY.md`, `CURRENT-STATE.md`,
  `HANDOFF.md`, `TASKS.md` (in progress, phased Todo items, Blocked
  entries), `OPEN-QUESTIONS.md` (Q-TABLE-A/B/C and decision resolution
  note), `DECISIONS-INDEX.md`, and `GLOSSARY.md`.
- Added `docs/changelog/2027-01-01-native-tables.md` and this session log.

## Verification

- Docs-only: `bash scripts/validate-docs.sh` and `git diff --check`
  pass locally. No schema, conversion, database, migration, dependency,
  Sphinx extension, CSS, published theme, inline style, or CSP change.
- Normal CI workflows run on push; closeout records CI results and
  promotion.

## Closeout

- Documentation record `8c8302b` pushed to `dev`; all three workflows
  green on `8c8302b` (lint-type-test `53095454807`, security
  `53095454802`, packaging `53095454744`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  remains paused under 0042.

## Next

- Obtain owner approval for Q-TABLE-C (concrete Phase 1 contract:
  sizing grids/bounds, caption bound, metadata grammar/keys, static
  `sd-*` class tokens, table alignment domain) before starting Phase 1.
- Phase 2 awaits Q-TABLE-B; Phase 3 awaits Q-TABLE-A (MyST span research
  opens after Phase 1 green; RST grid-table support proven); Phase 4
  awaits an editorial colour system.
- M5 remains paused under 0042.

## Scope boundaries

- No table implementation, dependency (`@tiptap/extension-table*`
  packages not installed), schema, conversion, Sphinx extension, CSS,
  published theme, manifest, inline style, or CSP change.
- All approved 0054–0056 list contracts and all other prior behavior
  remain untouched; M5 remains paused.
