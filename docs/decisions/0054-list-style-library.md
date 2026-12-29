# 0054 — Ordered and unordered list style library

- **Status:** accepted and implemented
- **Decided:** 2026-12-29 (owner approved the consolidated full-stack plan
  and the overall-depth auto-cycling ruling)
- **Scope:** full-stack list styling: canonical `listStyle` attribute on
  `bulletList`/`orderedList`, 15 bullet and 15 ordered styles, native
  RST/MyST import/export with class-directive fallbacks, a first-party
  Sphinx extension for published classes/depth/markers and `role="list"`,
  split-button editor controls with a Word-style gallery menu and Recent
  storage, overall-depth automatic marker cycling, and marker
  bold/italic/underline mirroring. No database migration, new dependency,
  inline style, or CSP change. M5 implementation remains paused under
  decision 0042.

## Context

The Word-like editing vision calls for native list styles beyond one
fixed bullet and decimal marker, while the Sphinx translation contract
requires every editor capability to round-trip through valid RST/MyST
source and publish natively under the pinned Sphinx engine. The owner
approved the consolidated full-stack plan and ruled that automatic
marker cycling follows **overall list depth** (counting any list
ancestor, including mixed bullet/ordered nesting). This decision records
that plan and its implementation.

## Owner rulings

### 1. Canonical model and naming

- A single optional attribute, `listStyle`, is valid only on
  `bulletList` and `orderedList` nodes. Its absence means automatic
  marker behavior (depth cycling in the editor and published theme).
- Explicitly choosing a default style (`bullet-disc` or
  `ordered-decimal-period`) stores the value so that the list stays
  fixed at every depth, distinct from automatic cycling.
- Unordered tokens (15):

  | Token | Glyph |
  |---|---|
  | `bullet-disc` | `•` |
  | `bullet-circle` | `○` |
  | `bullet-square` | `■` |
  | `bullet-square-hollow` | `□` |
  | `bullet-star` | `★` |
  | `bullet-arrow` | `→` |
  | `bullet-plus` | `+` |
  | `bullet-dash` | `–` |
  | `bullet-diamond` | `◆` |
  | `bullet-diamond-hollow` | `◇` |
  | `bullet-four-diamonds` | `❖` |
  | `bullet-arrowhead` | `➢` |
  | `bullet-check` | `✓` |
  | `bullet-cross` | `✗` |
  | `bullet-square-shadow` | `❑` |

  `☺` and `☹` are deliberately omitted from the library.

- Ordered tokens (15): `ordered-<family>-<delimiter>`, where `family`
  is one of `upper-roman`, `upper-alpha`, `decimal`, `lower-alpha`,
  `lower-roman` and `delimiter` is one of:
  - `period` — `.` after the value (`1.`, `A.`, `i.`)
  - `paren` — `)` after the value (`1)`, `A)`, `i)`)
  - `parens` — parentheses around the value (`(1)`, `(A)`, `(i)`)
- Source and theme classes are `sd-list-<token>` (for example
  `sd-list-bullet-arrow`, `sd-list-ordered-upper-roman-parens`). The
  gallery includes `None` to remove list formatting; `Define New Bullet`
  is omitted.
- The attribute is validated at the canonical trust boundary:
  unsupported tokens, non-string values, wrong-family tokens (for
  example a bullet token on an ordered list), and `listStyle` on any
  other node type fail loudly (`ConversionError` → `422`). `null` is
  treated as absent and omitted from canonical JSON.

### 2. RST and MyST import/export

- **RST ordered lists:** all 15 native marker formats map to exact
  canonical tokens (for example `a.` → `ordered-lower-alpha-period`,
  `(1)` → `ordered-decimal-parens`). Plain `1.` without a class maps to
  automatic behavior (no `listStyle`); an explicit
  `sd-list-ordered-decimal-period` class is preserved so the list stays
  decimal at all depths. Export writes native RST marker syntax whenever
  docutils can represent the style and start:
  - decimal styles support any `start >= 0` (including `0`);
  - alphabetic and roman styles require `start >= 1`;
  - alphabetic markers are limited to values 1–26 and exclude `start = 9`
    (`i.`/`I.` would parse as roman), so a list extending past 26 or
    starting at 9 falls back;
  - roman markers support 1–4999 and exclude ambiguous single-letter
    starts `{5, 10, 50, 100, 500, 1000}` (`v`, `x`, `l`, `c`, `d`, `m`
    parse as alphabetic), so those cases fall back;
  - out-of-range, ambiguous, or non-positive starts fall back to a
    `.. rst-class:: sd-list-<token>` directive with numeric RST markers
    and the original `start` preserved.
  - Explicit `ordered-decimal-period` always exports numeric RST markers
    plus its class directive so it stays fixed.
- **RST unordered lists:** native `•` maps to `bullet-disc` and `+` maps
  to `bullet-plus`. Structural bullets `-`, `*`, `‣`, and `⁃` remain
  default automatic bullets (no `listStyle`). Export uses native `•`
  for `bullet-disc`, native `+` for `bullet-plus`, and a
  `.. rst-class:: sd-list-<token>` directive with `-` for the other 13
  explicit styles.
- **MyST:** native `1.` is automatic; `1)` maps natively to
  `ordered-decimal-paren`. Starts are preserved. Native `+` maps to
  `bullet-plus`. Explicit default and ordered/bullet styles that MyST
  cannot express natively use a fenced `{rst-class}` directive.
- **Validation:** class directives are authoritative. A conflicting
  class versus native marker style fails loudly; unknown `sd-list-*`
  tokens and wrong-type tokens fail loudly; unrelated non-`sd-list-*`
  list classes remain ignored as established by decision 0047. Invalid
  canonical `listStyle` values or wrong node types fail loudly on save,
  restore, import, and export.

### 3. Published output

- Add one small trusted first-party Sphinx extension, source
  `backend/app/sphinx/theme/scriptorium/lists.py`, staged beside the
  generated `conf.py` as `scriptorium_lists.py` and loaded as extension
  `scriptorium_lists` (after `myst_parser` for MyST projects). It is
  covered by decision 0054's extension-allowlist approval and adds no
  dependency.
- When no explicit `sd-list-*` class is present on a list node, the
  extension derives the exact class from native RST/MyST attributes
  (`+`/`•` bullets; non-default ordered family/delimiter), leaving plain
  decimal-period automatic. Explicit classes remain authoritative.
- It adds `sd-depth-1..3` cycle classes based on overall list depth
  (counting every list ancestor, mixed types included) and adds
  `sd-list-marker-bold` / `sd-list-marker-italic` /
  `sd-list-marker-underline` classes to list items whose first paragraph
  is uniformly marked. Uniformity is checked over every non-whitespace
  character in the first paragraph; raw HTML inline tags
  (`strong`/`b`/`em`/`i`/`u`) are scanned through `node.astext()`.
- It restores list semantics with `role="list"` on published `<ul>`/`<ol>`
  output via an `HTML5Translator` subclass, because the custom
  `::before` marker CSS uses `list-style: none`. No inline styles, CSP
  change, or database migration.
- Shared CSS in the published theme (`scriptorium.css`) and editor
  (`styles.css`) renders all 30 explicit styles, depth cycling, and
  marker formatting from the same rules.

### 4. Editor and UI

- New frontend modules: `frontend/src/editor/listStyles.ts` (catalog,
  tokens, source/class mappings, labels/previews, Recent storage,
  canonicalization), `listStyleExtension.ts` (node attributes, commands,
  depth/marker decorations, selection analysis), and
  `ListStyleMenu.tsx` (split-button trigger plus accessible Word-style
  gallery menu).
- Split buttons: each list family has a main button with the standard
  toggle behavior and default style (`•` for bullets, `1.` for ordered
  lists) plus a dropdown trigger opening a non-modal Radix gallery menu.
  The main button:
  - applies the family's default style when the selection is not already
    that list type;
  - removes list formatting when the entire selection is already that
    list type in any style;
  - converts the opposite list type to the default;
  - creates/converts with automatic style (`listStyle` absent) so Tab
    depth cycling keeps working.
  The dropdown applies one exact style to every list level touched by
  the selection, handling plain paragraphs, mixed selections, nested
  lists, and conversions between list types/styles. Untouched nested
  levels keep automatic cycling. Choosing `None` removes list
  formatting (unwraps lists into their item blocks) and anchors the
  selection/caret onto the reused textblocks so ProseMirror does not
  collapse it to the replacement edge. Choosing an explicit default via
  the dropdown stores `listStyle` and stays fixed at all depths.
- Gallery menu: accessible grid sections for `Recent` (only rendered
  when non-empty for that family), `Bullet Library` / `Numbering
  Library`, and `None`; every item has an accessible label/title,
  radio-checked active style, and visible focus styles. Selecting an
  active style still applies it (Radix invokes `onValueChange` on
  unchanged radio selection). The bullet grid is five columns and the
  ordered grid is three columns, matching the approved gallery layout.
- Tab/Shift-Tab keep the existing sink/lift behavior. Automatic lists
  cycle markers by overall list depth (any list ancestor, mixed types
  count):
  - bullets: disc → circle → square, repeating modulo 3;
  - ordered: decimal `.` → lower-alpha `.` → lower-roman `.`, repeating
    modulo 3.
  Explicit `sd-list-*` styles override cycling at every depth.
- Marker rendering uses CSS counters and `::before` (not `::marker`,
  which lacks `text-decoration`) in both editor `.tiptap` and published
  `.sd-article`, so markers mirror **bold**, **italic**, and
  **underline** only when the entire first paragraph of a list item is
  uniformly marked. Combined marks work in the editor. Existing
  combined-inline-mark RST/MyST export fail-loud behavior (0017) is
  unchanged.
- Recent styles: browser-local `localStorage` key
  `scriptorium-editor-recent-list-styles`, separate `bullet` and
  `ordered` families, maximum 5 each, newest-first, deduplicated. The
  main default toggle records `bullet-disc`/`ordered-decimal-period`
  when it applies a list; the dropdown records the chosen style; `None`
  and removals are not recorded. Invalid/corrupted stored values are
  ignored and storage failures are non-fatal. No server or database
  synchronization.

### 5. Preserved scope and boundaries

- Approved extension allowlist addition: `scriptorium_lists` (first-party
  source in the theme tree). No other extension is added.
- No database migration, backend schema change beyond canonical
  validation, new package, CSP relaxation, inline styles, or visual-style
  normalization shortcuts. All previously approved editor, published
  theme, conversion, paragraph-formatting, alignment, admonition,
  code-block, and import behavior remains preserved; default metrics are
  unchanged.
- M5 remains paused under decision 0042. No open owner question results
  from this batch.

## Implementation

- `backend/app/conversion/tiptap.py`: full bullet/ordered constants,
  `canonical_list_style`, `list_style_class`, `list_style_from_classes`,
  `validate_list_style_tree`, and `_canon_node` canonicalization of
  `listStyle` (null omitted; invalid/wrong-type fail loud).
- `backend/app/conversion/import_doc.py`: native RST/MyST ordered and
  bullet style mapping, authoritative class handling, conflict/unknown/
  wrong-type failure, explicit-default versus automatic distinction, and
  start preservation including `0`.
- `backend/app/conversion/export_rst.py`: native ordered markers,
  docutils representability probe rules and class + numeric fallback,
  bullet native/class mapping, and `start=0` preservation.
- `backend/app/conversion/export_myst.py`: native `+` and decimal-paren
  lists, fenced `{rst-class}` directives for other explicit styles,
  start preservation, and prevalidation.
- `backend/app/sphinx/theme/scriptorium/lists.py`: new first-party
  extension; derived styles, explicit-class authority, overall-depth
  cycle classes, first-paragraph uniform marker formatting (including raw
  inline tags), `role="list"` translator, parallel-safe setup.
- `backend/app/sphinx/sourcegen.py` and `runner.py`: load
  `scriptorium_lists` in generated `conf.py` (after `myst_parser` for
  MyST) and stage `lists.py` as `scriptorium_lists.py`.
- `backend/app/sphinx/theme/scriptorium/static/scriptorium.css` and
  `frontend/src/styles.css`: shared marker/counter/depth/style/marker-
  formatting rules, split-button/menu styles, focus-visible states,
  5-column bullet and 3-column ordered grids.
- `frontend/src/editor/listStyles.ts`: catalogs, validators, label/
  preview helpers, class mapping, `canonicalizeListStyles`, and Recent
  storage read/record with sanitization.
- `frontend/src/editor/listStyleExtension.ts`: global `listStyle`
  attribute with parse/renderHTML (`role="list"`, `sd-list-*`),
  selection analysis/commands, `mainListToggleKind`, overall-depth and
  marker-formatting decorations, adjacent-list merging, and selection
  anchoring on `None` unwrap.
- `frontend/src/editor/ListStyleMenu.tsx` and `EditorSurface.tsx`:
  split buttons, accessible gallery menus, active-state detection,
  Recent state/handlers, canonicalizer wiring, and preserved Tab/Shift-Tab
  sink/lift.
- Tests:
  - `backend/tests/test_list_styles.py`: catalog/classes, validation,
    conflicts, ignored unrelated classes, all 15 ordered RST markers,
    starts `0/1/3/9/27/5000`, RST fallback rules, MyST native/class
    rules, all 15 bullet mappings/fallbacks, and structural markers.
  - `backend/tests/test_theme_build.py`: published list styling depth/
    marker/role build regression; `test_sourcegen.py` conf assertions.
  - Frontend `listStyles.test.ts`, `listStyleExtension.test.ts`,
    `EditorSurface.lists.test.tsx`, plus updated `EditorSurface.test.tsx`
    and `typography.test.ts` (marker geometry, auto/depth/explicit
    markers, marker formatting, focus outline, grid columns).

## Verification

- Backend: `backend/.venv/bin/mypy --config-file backend/pyproject.toml
  backend/` clean (115 source files); `ruff check backend` and
  `ruff format --check backend` clean; full pytest with `-W error`
  reports 747 passed, 66 skipped, and only the two pre-existing
  environment TLS hostname failures (`test_redirect_host_is_san_limited`
  and `test_redirect_falls_back_to_certificate_san`, `catalystforge` vs
  `example.test`).
- Frontend: `npm run format:check`, `npm run lint`, `npm run typecheck`,
  `npm test` (16 files / 202 tests), production build (only the
  pre-existing >500 kB chunk advisory), and `npm audit --audit-level=high`
  pass (same two pre-existing moderate dev-only `minimatch` advisories).
- Exhaustive ad-hoc probes passed for all RST ordered markers across
  starts 0–59, alpha/roman starts up to 4999, nested explicit RST/MyST
  round-trips, `‣`/`⁃` parsing, and `0`-start round-trips.
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Browser verification is constrained in this environment: Firefox/
  Playwright browser launch was unavailable (snap Firefox wrapper blocked
  by an existing process; no Playwright browser cache found). Behavior is
  covered by jsdom component/extension tests, CSS contract tests, and the
  Sphinx theme build test; no browser pass is claimed.
- No database migration, new dependency, CSP change, inline style, or
  unrelated behavioral change. Implementation `aa8fef5` pushed to `dev`;
  all three workflows green on `aa8fef5` (lint-type-test `52546899744`,
  security `52546899602`, packaging `52546899596`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.

## Disclosures and limits

- The published extension is trusted first-party code staged with the
  generated `conf.py`; it does not accept user-supplied extension names
  or configuration.
- Marker bold/italic/underline mirroring applies only when the entire
  first paragraph of an item carries the same mark uniformly; mixed or
  partial formatting leaves the marker plain. Combined inline marks keep
  the existing 0017 export fail-loud contract.
- Recent styles are browser-local UI convenience only; they are not
  synchronized across devices or stored on the server.
- `None` removes list formatting from touched lists (unwrapping one list
  level into its item blocks); explicit styles apply to every touched
  list level, while untouched nested levels retain automatic cycling.
