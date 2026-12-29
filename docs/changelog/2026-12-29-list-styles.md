# 2026-12-29 — Ordered and unordered list style library (0054)

Implemented the owner-approved full-stack Word-like list style library:
canonical `listStyle` on bullet/ordered lists, 15 bullet and 15 ordered
styles, native RST/MyST round-trips with class fallbacks, a first-party
Sphinx extension for published classes/depth/markers and list semantics,
split-button editor controls with an accessible gallery menu and Recent
storage, overall-depth automatic marker cycling, and marker
bold/italic/underline mirroring.

## Backend

- `conversion/tiptap.py`: list style catalogs/constants, class mapping,
  `canonical_list_style`, `list_style_from_classes`,
  `validate_list_style_tree`, and canonical `listStyle` validation
  (wrong node types/values fail loudly; `null` omitted).
- `conversion/import_doc.py`: native RST/MyST ordered/bullet marker
  mappings, authoritative `sd-list-*` classes, fail-loud conflicts/
  unknown/wrong-type tokens, explicit-default versus automatic
  distinction, unrelated non-`sd-list-*` classes ignored per 0047, start
  preservation including `0`.
- `conversion/export_rst.py`: all native RST ordered marker formats where
  docutils can represent the style/start, documented alpha/roman
  representability fallbacks to class + numeric markers, native `•`/`+`
  bullets and class + `-` for the other 13 explicit bullet styles,
  explicit decimal-period class directive, `start=0` preserved.
- `conversion/export_myst.py`: native `+` and decimal-paren lists,
  fenced `{rst-class}` directives for non-native/explicit-default styles,
  start preservation, tree prevalidation.
- New first-party Sphinx extension
  `sphinx/theme/scriptorium/lists.py` staged as `scriptorium_lists.py`
  and loaded as `scriptorium_lists` (after `myst_parser` for MyST): derives
  `sd-list-*` classes from native attrs when no explicit class exists,
  adds overall-depth `sd-depth-1..3` cycle classes, adds
  `sd-list-marker-bold/italic/underline` classes for uniformly marked
  first paragraphs (including raw inline tags), and restores `role="list"`
  via an `HTML5Translator` subclass. Parallel-safe; no dependency.
- Shared published CSS markers/counters/depth/explicit styles/marker
  formatting in `theme/scriptorium/static/scriptorium.css`.

## Frontend

- `editor/listStyles.ts`: 15 bullet + 15 ordered catalogs, validators,
  labels/previews, source class mapping, Recent localStorage
  (`scriptorium-editor-recent-list-styles`, separate families, max 5,
  deduped newest-first, invalid values ignored, failures non-fatal), and
  `canonicalizeListStyles`.
- `editor/listStyleExtension.ts`: global `listStyle` attribute with
  `role="list"`/`sd-list-*` rendering, selection analysis and commands,
  main toggle semantics (default apply/remove/convert with `listStyle`
  absent), dropdown exact-style application across touched levels, `None`
  list unwrapping with caret/selection re-anchoring, adjacent-list
  merging, overall-depth marker decorations, and uniform first-paragraph
  marker-format decorations.
- `editor/ListStyleMenu.tsx` + `EditorSurface.tsx`: non-modal split
  buttons (main toggle + dropdown trigger), accessible Word-style gallery
  with Recent when non-empty, 5-column bullet / 3-column ordered grids,
  `None`, active style, focus restore, and Recent updates recording
  main-default and dropdown uses (never `None`/removals). Tab/Shift-Tab
  sink/lift and all prior toolbar behavior preserved.
- Shared editor CSS markers/counters/depth/explicit styles/marker
  formatting and split-button/menu/focus styles in `src/styles.css`.

## Tests

- Backend `tests/test_list_styles.py`: catalog/classes, validation,
  conflicts, ignored unrelated classes, all 15 ordered RST markers,
  starts `0/1/3/9/27/5000`, RST fallbacks, MyST native/class rules, all 15
  bullet mappings/fallbacks, structural markers.
- `test_theme_build.py` published list styling/depth/marker/role build
  regression; `test_sourcegen.py` extension wiring.
- Frontend `listStyles.test.ts`, `listStyleExtension.test.ts`,
  `EditorSurface.lists.test.tsx`, updated `EditorSurface.test.tsx` and
  `typography.test.ts` (marker geometry, auto/depth/explicit markers,
  marker formatting, focus outline, grid columns).

## Gates and scope

- Backend mypy (115 files), ruff check/format clean; pytest with
  `-W error`: **747 passed, 66 skipped, 2 failed** (only pre-existing
  environment TLS hostname tests, unrelated).
- Frontend format/lint/typecheck clean; Vitest **16 files / 202 tests**;
  production build (pre-existing >500 kB chunk advisory only); `npm audit
  --audit-level=high` exit 0 (same pre-existing moderate dev-only
  `minimatch` advisories).
- Docs validator and `git diff --check` clean.
- Browser verification unavailable in this environment (Firefox/Playwright
  launch constrained); covered by jsdom, CSS contract, and Sphinx build
  tests.
- Decision `0054`; vision/README/architecture/technology/security/
  structure/onboarding/roadmap/history and brain updates. No database
  migration, new dependency, CSP change, inline style, or unrelated
  behavior change.
- `scriptorium_lists` is a new trusted first-party extension added to the
  allowlist by decision 0054. M5 remains paused under 0042.
