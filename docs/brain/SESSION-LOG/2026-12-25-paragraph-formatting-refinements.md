# 2026-12-25 — Session log: paragraph formatting refinements (0051)

## Context

Owner approved editorial feedback 1–5 refinements to paragraph formatting
with proposed Scriptorium default metrics: dynamic Add/Remove spacing
toggles, approved toolbar order with Special Indent quick menu and no
standalone Paragraph formatting dialog button, Word-style line-spacing
modes with an `At` value, mutually exclusive `lineHeightAtLeast`/
`lineHeightExact` attrs, multi-block nested alignment, and the living
owner-governed defaults principle. Decision 0051 supersedes only 0050's
deferred Exactly/At least clauses and toolbar/menu/dialog clauses while
preserving all other 0047/0050 contracts and existing default metrics.
M5 remains paused under 0042.

## Work completed

- Decision 0051, changelog, vision living-defaults/0051 capability map,
  and living architecture/technology/security/structure/onboarding/
  roadmap/history/brain docs updated; historical 0050 records left
  immutable and new 0051 entries added.
- Backend `tiptap.py`: added `lineHeightAtLeast`/`lineHeightExact`
  grids/validation and mutual exclusion across all three line-spacing attrs
  in canonicalization, class parsing, export, and recursive tree
  validation; 187-entry class table and deterministic export order;
  conflicts/off-grid/wrong-node fail loudly with `ConversionError`/422.
- Published theme CSS: 32 new scoped At least (`line-height: max(<value>rem,
  1.2em)` documented approximation) and Exactly (`line-height: <value>rem`)
  rules; 155 original rules and defaults preserved.
- Backend tests: round-trip 187-class counts/bijection, grids, union/
  canonicalization/nested conflict rejection, duplicate/conflicting class
  rejection, At least/Exactly round-trips and deterministic order;
  theme-build 187 assertions/declarations; DB-gated document API 422 and
  valid save/restore/import/export cases including MyST.
- Frontend model/extension/shared block collector: eight attrs, 187
  classes/prefixes, line-spacing/special-indent/explicit-positive-spacing
  helpers, line-attr mutual exclusion in applyFormatAttrs, `setSpecialIndent`,
  shared recursive `selectedBlocks.ts` collector, multi-block nested
  alignment in one transaction, canonicalizer preserving invalid/conflicting
  values for fail-loud server rejection.
- Frontend UI: removed standalone dialog button; approved toolbar order;
  Special Indent dropdown (`None`/`First Line`/`Hanging`) with sign flip,
  per-block magnitude preservation, 0.5rem default, mixed inactive;
  dynamic Add/Remove spacing toggles over all selected blocks; quick line
  menu clearing all three attrs; Word-style dialog line modes and `At`
  enable/default/preserve/conflict/clear behavior; uniform-only alignment
  active state; 32 mirrored editor CSS rules plus menu styles.
- Frontend tests: model/grid/187-class/helper/mutual-exclusion/special-
  indent/undo/canonicalizer; text alignment multi-block nested single undo;
  typography 187-rule parity/declarations; EditorSurface toolbar order/no
  dialog button, Special Indent, dynamic spacing labels/values, quick line
  menu clearing, dialog modes/At/conflicts/validation/Reset, multi-block
  alignment uniform-only active state.

## Verification

- Backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_build.py tests/test_document_api.py -q -W error`:
  **350 passed, 6 skipped** (DB-gated API tests skip locally and run in
  CI); ruff check/format and mypy strict clean; full local pytest shows
  only the two pre-existing local TLS redirect config failures from
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **13 files / 150
  tests**, production build, and `npm audit --audit-level=high` pass
  (same two documented dev-only moderate `minimatch` advisories; no new
  package).
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Staging browser verification with Vite + mock API using the real
  converters and rebuilt real Sphinx preview:
  - toolbar order and absence of standalone dialog button confirmed;
  - Special Indent None/First Line/Hanging checked states and
    `sd-text-indent-0p5`/`sd-text-indent-h0p5` (8px/-8px) behavior plus
    magnitude flip on First↔Hanging and clear on None;
  - dynamic Add/Remove labels and `sd-space-before-1`/`sd-space-after-1`
    toggles to explicit `sd-space-before-0`, including mixed label
    normalization back to Add;
  - dialog At disabled on Theme default, enabled with default 1.5 on At
    least, 2.25 applied (`sd-line-height-at-least-2p25`, 36px), At
    preserved across At least→Exactly (`sd-line-height-exact-2p25`,
    36px), quick 1.5 preset (`sd-line-height-1p5`, 25.5px), Theme default
    cleared class and restored 28.05px;
  - mixed selection showed no alignment button pressed; selecting all 11
    paragraph/heading blocks including nested quote/list applied
    `sd-align-center` in one action;
  - generated RST combined directive in deterministic order (alignment →
    textIndent → spaceBefore → spaceAfter → lineHeightAtLeast) with nested
    classes; generated MyST fenced `{rst-class}` with Hanging text-indent
    and Exactly line-height;
  - published preview CSSOM 483 rules parsed including new At
    least/Exactly declarations and computed 36px in `.sd-article`; only
    pre-existing `/favicon.ico` 404 noise.
- No migration, new dependency, Sphinx extension, inline style, or CSP
  change; existing theme defaults remain preserved when attrs are absent.
  M5 remains paused under 0042.

## Closeout

- Implementation `9e2afa9` pushed to `dev`; all three workflows green on
  `9e2afa9` (lint-type-test `51742524169`, security `51742524173`,
  packaging `51742524199`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.
