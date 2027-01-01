# HANDOFF

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

## Current tranche (2027-01-01): native tables program documented (0057, docs-only; implementation not started)

Owner approved the full native tables program after deep Word/RST/MyST/
Sphinx/editor research and ruled R1–R8 Option A plus R9 owner override
Middle. This documentation/architecture tranche is complete; **no table
code, schema, converter, extension, CSS, dependency, or test has
changed**. Binding record: `docs/decisions/0057-native-tables.md`;
research, Word feature matrix, and phased plan:
`docs/roadmap/native-tables-plan.md`.

### Owner rulings recorded

- **R1 = A:** Phase 1 rectangular rich tables in both RST and MyST; no
  spans/nested tables/headings in cells. **Merge cells, split cells, and
  spans are a mandatory committed Phase 3 follow-on** (spans = `colspan`/
  `rowspan` mechanism; merge/split = user operations). RST grid tables
  support spans (`morecols`/`morerows`); MyST has no portable span syntax
  — MyST adaptation research + separate owner ruling required (Q-TABLE-A);
  if MyST is not viable, RST must still have merge/split. Research opens
  immediately after Phase 1 is green; cannot be silently dropped.
- **R2 = A:** rectangular invariant with blank-cell backfill for Shift
  left/up, true shrinking for Delete row/column, Clear contents separate;
  Word's Delete Cells options are Shift left/Shift up/Delete row/Delete
  column (Shift right/down are Insert Cells only and replaced by direct
  insert row/column commands). `Delete` clears contents for whole-cell
  selection; `Backspace` opens Delete Cells dialog.
- **R3 = A:** static responsive sizing classes (integer percentage column
  grid/min width, table-width presets, bounded rem row minimum heights,
  auto widths); pointer drag snaps; keyboard/dialog exact values; no
  inline styles/per-artifact CSS; whole-table drag changes width only.
- **R4 = A:** horizontal cell alignment uses existing paragraph/heading
  `textAlign` across selected text blocks; no separate cell horizontal
  attribute.
- **R5 = A:** reserved invisible cell metadata comments `.. sd-cell: ...`
  (RST) / `% sd-cell: ...` (MyST), row metadata on first cell; consumed/
  hoisted by trusted extension; ignored by vanilla docutils; malformed/
  unknown fail import.
- **R6 = A:** add official TipTap `@tiptap/extension-table`,
  `-table-row`, `-table-cell`, `-table-header` exact `3.32.1` (MIT);
  wrap/extend locally (`@tiptap/pm` already supplies prosemirror-tables
  1.8.5).
- **R7 = A:** consolidate trusted list + table transforms into one
  `scriptorium_theme` Sphinx extension with one HTML5 translator
  (order-independent; preserve `role="list"` and all 0054–0056 contracts);
  semantic `caption`/`thead`/`tbody`/`th scope`, static classes, suppress
  docutils inline widths, labelled focusable overflow wrapper, fully
  static public output.
- **R8 = A:** contextual Table toolbar row, main-toolbar insert picker,
  right-click menu, hover insert/resize handles, focused Table Properties
  and Delete Cells dialogs, complete keyboard equivalents; no command is
  hover-only.
- **R9 = Middle (owner override of Top recommendation):** baseline is not
  middle; default cell vertical alignment is Middle; omitted canonical
  `verticalAlign` means middle; top/bottom explicit; D14 published
  `baseline` changes to `middle` when implemented.

### Other approved direction and phases

- **Phase 1 core rectangular tables:** approved architecture includes
  canonical `table`/`tableRow`/`tableCell`/`tableHeader` (caps 20
  columns/200 rows/4,000 cells; defaults omitted; `colWidths` integer
  percentages summing 100; `tableWidth`, `align`, `headerRows`,
  `stubColumns`, row `minHeight`, cell `verticalAlign`), rich blocks
  (paragraphs/lists/quotes/code/images/admonitions; no headings/nested
  tables), empty-cell sentinel paragraph, plain single-line caption,
  deterministic `list-table` RST/MyST export + exact import + fail-loud
  unsupported constructs, static responsive classes, editor rich cells,
  resizing, Word-like toolbar/dialogs/selection/navigation/accessibility.
- **Phase 2 = required, not deferred (owner direction):** named table
  style library with options, row/column banding, borders, user-adjustable
  cell margins/padding — theme-token driven; **no free colour choice**.
  Exact style catalog/border presets/padding grids/source encoding/UI are
  Q-TABLE-B requiring owner approval before implementation.
- **Phase 3 = mandatory committed:** spans/merge/split per R1 above;
  Q-TABLE-A blocks only Phase 3.
- **Phase 4 = colour-aware presentation:** cell shading/backgrounds,
  user text colours, border colours, palette selection wait for a
  deliberate editorial colour system (not yet planned).
- **Not planned:** floating/wrapping tables, page-relative positioning,
  exact clipping heights, pixel/physical widths, ragged rows, arbitrary
  inline CSS/raw HTML table shortcuts, published table JavaScript,
  per-artifact CSS. Other Word features (sort, text↔table, formulas,
  alt-text metadata, draw/erase, text direction, etc.) remain deferred/
  outside this program unless separately approved; repeat header row via
  `<thead>`/browser print; Auto width/Fit to width resets in Phase 1,
  content-measuring AutoFit deferred.
- **Principle recorded:** "Word is the floor, not the ceiling" in
  `docs/vision.md` and `docs/ethos.md`.
- **Project docs updated:** decision 0057, roadmap plan
  (`docs/roadmap/native-tables-plan.md`), 0017 amendment, vision, ethos,
  docs index, roadmap phases, conversion/tiptap/sphinx technology notes,
  changelog `docs/changelog/2027-01-01-native-tables.md`, session log
  `docs/brain/SESSION-LOG/2027-01-01-native-tables.md`, and brain
  (PROJECT-SUMMARY, CURRENT-STATE, HANDOFF, TASKS, OPEN-QUESTIONS,
  DECISIONS-INDEX, GLOSSARY).
- **CI and closeout:** docs-only record `8c8302b` pushed to `dev`; all
  three workflows green on `8c8302b` (lint-type-test `53095454807`,
  security `53095454802`, packaging `53095454744`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.

### Next move

1. Obtain owner approval for **Q-TABLE-C**, the concrete Phase 1
   implementation contract (sizing grids/bounds: column percentage
   step/minimum, table-width presets, row min-height rem grid/bounds,
   caption length bound, metadata keys/grammar, static `sd-*` class
   tokens, table alignment domain). Do not start Phase 1 code before
   these values/names are explicitly approved.
2. Implement Phase 1 in slices: canonical + conversion (+ tests) →
   consolidated `scriptorium_theme` extension + semantic static HTML/CSS
   (D14 middle + list regressions) → editor extension/NodeView/commands/
   resizing → toolbar/dialogs/handles/keyboard/accessibility → full
   Playwright/axe/full-stack verification, docs, changelog, brain, CI
   green.
3. Open Q-TABLE-A MyST span research once Phase 1 is green; Phase 2
   awaits Q-TABLE-B; Phase 4 awaits editorial colour system.
4. M5 remains paused under 0042 until owner explicitly resumes.

## Paused state (2027-01-01): M5 remains paused for editorial-panel review; feedback batches 1–3 (0043–0045), code-block language selection (0046), security dependency update (0048), text alignment (0047), live code-block highlighting (0049), paragraph formatting (0050), paragraph formatting refinements (0051), paragraph formatting toolbar corrections (0052), editorial UI feedback corrections (0053), ordered/unordered list style library (0054), list rendering refinements (0055), and unified list marker layout (0056) implemented; decision 0057 native tables program approved (docs-only, not implemented); no further editorial batch approved beyond 0057

Owner selected M5 packaging/hardening as the next tranche and approved
all **Q-M5-A…M** rulings as recommended on 2026-12-18. The binding record
is `docs/decisions/0042-m5-signed-packages.md`; the approved execution
plan is `docs/roadmap/m5-packaging-plan.md`. Decision **0002** was amended
(distro baseline refresh: Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL
9 proxy, Fedora 45; dropped EOL openSUSE Leap 15.6 and Fedora 41/43).
**No M5 implementation has started**: no code, package metadata, workflow,
or dependency pin was changed — this tranche is documentation/brain only.

Approved M5 rulings (full details in 0042):

- **A1 signing:** offline Ed25519 primary + dedicated signing
  subkey stored as a secret in a protected GitHub `release` Environment
  (required reviewer, tag-only deployment rule); primary offline for
  rotation. **K1 scope:** detached GPG signature over `SHA256SUMS` for
  every release artifact + `rpmsign --addsign` RPM headers; `.deb` origin
  via signed checksums + attestation until apt repository signing; no
  `debsigs`.
- **B1 versioning/trigger:** `VERSION` is the single source of truth,
  synced to `backend/pyproject.toml` and `frontend/package.json` by a
  bump script; owner pushes annotated `vX.Y.Z` tag; workflow verifies tag
  == `VERSION` and waits for protected environment approval; first
  release `v0.1.0`; manual re-run allowed.
- **C1 SBOM:** CycloneDX 1.6 JSON per package from `cyclonedx-py` 9.0.2
  (prod + build locks) + `cyclonedx-npm` 7.0.1 (frontend lock) + `syft`
  1.58.0 (bundled CPython/Redis), merged by `cyclonedx-cli` 0.33.1.
- **D1 license:** bundled unmodified Redis 8.10.2 under RSALv2 election
  with license/NOTICE; blocking allowlist MIT, BSD-2-Clause,
  BSD-3-Clause, Apache-2.0, ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1,
  Public Domain + explicit Redis exception; missing/unlisted license
  blocks release pending owner ruling.
- **E1 provenance:** GitHub OIDC attestations via
  `actions/attest-build-provenance` v4.2.2 + `actions/attest-sbom`
  v4.1.0; verify with `gh attestation verify --repo
  M-s-Tech4TIME/scriptorium`; no cosign in M5.
- **F1 lint:** Debian 13 lintian 2.122.0+deb13u1 (.deb) + rpmlint 2.10.0
  (.rpm); fail on errors and warnings; info/pedantic logged; justified,
  owner-approved, expiring allowlists enforced by CI/test.
- **G1 matrix (amends 0002):** Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9
  (RHEL 9 proxy), Fedora 45; self-built systemd containers from official
  images; PG18 from PGDG; amd64; clean install/upgrade/uninstall ×4.
- **H1/I1/J1:** GitHub Releases only (static signed APT/YUM repo
  deferred); amd64 only (arm64 deferred/unsupported documented);
  `docs/admin/*.md` chapters packaged to
  `/usr/share/doc/scriptorium/admin/` absorbing/replacing
  `docs/operations/*`; no new docs tooling.
- **L1 pins:** nfpm 2.49.2, syft 1.58.0, cyclonedx-py 9.0.2,
  cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0, lintian
  2.122.0+deb13u1, attest v4.2.2/v4.1.0, upload/download-artifact
  v7.0.2/v8.0.2; all actions pinned by full commit SHA; validate before
  committing. **M1 timing:** full build+SBOM+lint+clean-install ×4 on
  every push/PR, with caching.

**Why paused:** the owner wants to inspect and review the already-built
editorial panel (0038, extended by later phases) before M5 implementation.
Per-Athenaeum SEO editorial controls remain a separate future SEO phase
(own detailed plan + rulings required). Do not start M5 implementation
until the owner resumes.

**Recorded:** decision-record commit `557d889` on `dev` (docs-only);
all three workflows green on `557d889` (lint-type-test `50332503518`,
security `50332503382`, packaging `50332503484`); `main` fast-forwarded
to the final `dev` closeout commit. No M5 code/workflow/pin changed.

**Owner-side prerequisites before the first signed release** (workflows
can be built/dry-run first, but no real signed release without these):
create the protected `release` GitHub Environment (required reviewer +
`v*` tag rule); generate Ed25519 primary offline + signing subkey and
store the subkey/passphrase as secrets (proposed `GPG_SIGNING_KEY`,
`GPG_SIGNING_PASSPHRASE`; finalize names in implementation; never in
repo/brain); publish the public key/fingerprint and protect `v*` tags;
authenticate local `gh` (currently installed but unauthenticated).

**Resume:** read 0042 + `docs/roadmap/m5-packaging-plan.md`; confirm
prerequisites; implement workstreams 1–9 (VERSION/trigger, package
build, signing/release, SBOM+license gate, provenance, lintian/rpmlint,
clean-install matrix, admin guide, tests/docs); extend
`backend/tests/test_packaging.py` and keep existing assertions; update
docs/brain/changelog same commit; local gates; push `dev`; verify CI ×3
green; closeout brain; ff-only `main` (0013).

## Current tranche (2027-01-01): unified list marker layout (0056)

Owner-approved unified marker layout for ordered and unordered lists,
implemented while M5 remains paused under 0042. Full contract and rationale
are in `docs/decisions/0056-list-marker-layout.md`.

- **Shared per-item layout:** both `ul` and `ol` use the same list-item
  attributes: roots `padding-left: 0`; each `li` is its own two-column grid
  (`grid-template-columns: max-content minmax(0, 1fr)`, `column-gap:
  var(--sd-list-marker-gap)` = `0.45em`, `align-items: start`, `margin: 0`,
  `position: relative`); `::before` marker in flow at column 1 / row 1 with
  `text-align: left`; direct children in column 2 with `min-width: 0`.
- **Flush top-level markers and ordered growth:** top-level markers start
  at the editable text margin with no 32px inset; each item's marker cell
  is `max-content`, so ordered markers grow rightward and push only that
  item's text. Explicit `counter-increment: list-item` remains on
  `ol > li` (grid suppresses automatic counters); `reversed` remains
  unsupported/out of scope.
- **Bullet masks in flow:** keep the 0055 first-party SVG data-URI masks,
  `0.72em` box, first-line vertical centering via `margin-top`, and vector
  bold/italic/underline mirroring; the underline `::after` now anchors at
  `left: 0`.
- **Nested indent:** `li > :is(ul, ol)` indents `32px`
  (`var(--sd-s6)` in `.sd-article`) from the parent item's text column for
  both list types and mixed nesting.
- **Spacing:** `li` margin 0; shared `li > p` 4px rhythm; shared
  `li:last-child > :last-child { margin-bottom: 0 }`; 16px list bottom
  margin. Both families have identical item rhythm and trailing spacing.
- **Scope:** narrowly supersedes only 0055's marker-layout/gutter alignment
  rules and 32px list-root inset clause; all other 0054/0055 contracts
  (masks, gallery previews, split-button shell, canonical/conversion/
  extension/Recent/CSP) unchanged. CSS-only: no schema, conversion,
  database, migration, dependency, Sphinx extension, inline style, or CSP
  change.
- **Verification:** backend mypy (115 files)/ruff/format clean; pytest
  `-W error` **747 passed, 66 skipped**, only two pre-existing
  environment TLS hostname failures, targeted theme list test passes;
  frontend format/lint/typecheck, Vitest **16 files / 203 tests**,
  production build, high audit pass; docs validator and `git diff
  --check` pass. Headless Firefox static fixtures + geckodriver geometry
  checks confirm flush margins, constant 7.65px gap, per-item ordered
  growth, nested 32px indent from parent text column, in-flow bullet
  centering/mirroring/underline, shared 4px/16px rhythm, editor/theme
  parity, and no overflow (staging-app browser pass constrained and
  disclosed; `reversed` out of scope).
- **CI and closeout:** implementation `82e283e` pushed to `dev`; all
  three workflows green on `82e283e` (lint-type-test `53025624224`,
  security `53025624101`, packaging `53025624233`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** no editorial batch beyond 0056 is currently approved; M5
  remains paused under 0042 pending explicit owner resumption.

## Previous tranche (2026-12-31): list rendering refinements (0055)

Owner-approved rendering refinements layered on decision 0054, implemented
while M5 remained paused under 0042. Full contract and rationale are in
`docs/decisions/0055-list-rendering-refinements.md`. **Marker-layout/gutter
clauses (right-anchored bullet gutter, shared ordered grid/subgrid column,
and 32px list-root inset) were narrowly superseded by 0056**; the remaining
contracts stay in force:

- **Vector bullets and previews:** all 15 bullet styles use first-party
  16×16 SVG data-URI masks (`--sd-bullet-mask-*`) shared byte-for-byte
  between `.tiptap`, `.sd-article`, and gallery preview spans; uniform
  `0.72em` optical box and `0.45em` gap, first-line vertical centering,
  and vector bold/italic/underline mirroring (`drop-shadow`,
  `skewX(-12deg)`, positioned `::after` underline). Gallery bullet items
  render masked preview spans.
- **Split-button shell:** unified 30px bordered shell matching sibling
  toolbar controls, transparent main/dropdown segments joined by a
  visible 1px left divider, active root fill/border/color
  (`#c7dccf`/accent-soft/accent-strong); main button keeps `active` and
  `aria-pressed`.
- **Scope:** narrowly superseded only 0054's bullet glyph rendering,
  marker geometry/layout, and split-button styling; 0054 canonical/
  conversion/extension/gallery/Recent contracts unchanged. CSS/UI-only,
  no schema/conversion/database/migration/dependency/inline-style/CSP
  change.
- **CI and closeout:** implementation `c8f38af` pushed to `dev`; all
  three workflows green on `c8f38af` (lint-type-test `53001867557`,
  security `53001867432`, packaging `53001867437`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit.

## Previous tranche (2026-12-29): ordered and unordered list style library (0054)

Owner-approved consolidated full-stack plan and overall-depth auto-cycling
ruling implemented while M5 remains paused under 0042. Full contract and
rationale are in `docs/decisions/0054-list-style-library.md`.

- **Canonical model:** optional `listStyle` on `bulletList`/`orderedList`
  only (absent = automatic; explicit defaults stored fixed); 15 bullet
  tokens and 15 ordered `ordered-<family>-<delimiter>` tokens (5 families ×
  period/paren/parens); `sd-list-<token>` source/theme classes; `None`
  removes list formatting; no `Define New Bullet`; wrong node/type/token
  values fail loudly (`ConversionError`/`422`).
- **Conversion:** RST native ordered markers for all 15 formats with plain
  `1.` mapping auto and explicit-default class directive; native export
  when docutils can represent style/start else class + numeric fallback
  (decimal `start>=0`; alpha/roman `start>=1`; alpha 1–26 excluding start
  9; roman 1–4999 excluding ambiguous starts `{5,10,50,100,500,1000}`);
  RST bullets map `•`/`+` natively (`bullet-disc`/`bullet-plus`), `-`/`*`/
  `‣`/`⁃` remain default, other 13 export as class + `-`; MyST maps `1.`
  auto, `1)`→`ordered-decimal-paren`, `+`→`bullet-plus`, preserves starts,
  and uses fenced `{rst-class}` for other explicit styles; classes
  authoritative with fail-loud conflicts/unknown/wrong-type and unrelated
  non-`sd-list-*` classes ignored per 0047; starts including `0` preserved.
- **Published extension:** trusted first-party `scriptorium_lists`
  (`backend/app/sphinx/theme/scriptorium/lists.py`, staged as
  `scriptorium_lists.py`, loaded after `myst_parser` for MyST) derives
  `sd-list-*` when absent, adds overall-depth `sd-depth-1..3` (any list
  ancestor; mixed types count; bullets disc→circle→square, ordered
  decimal→lower-alpha→lower-roman modulo 3), adds uniform first-paragraph
  `sd-list-marker-bold/italic/underline` classes (raw inline HTML tags
  handled), restores `role="list"` via an `HTML5Translator` subclass, and
  is parallel-safe; no dependency/CSP/inline style. Shared CSS renders
  counters/`::before` markers in `.sd-article` and `.tiptap`.
- **Editor:** `listStyles.ts`, `listStyleExtension.ts`,
  `ListStyleMenu.tsx`, `EditorSurface.tsx` integration: split buttons
  (main default `•`/`1.` toggle applying/removing/converting with
  `listStyle` absent for auto; dropdown gallery applying exact styles to
  every touched level leaving untouched nested levels auto), accessible
  Word-style gallery (`Recent` when non-empty, 15-item library grids with
  5 bullet / 3 ordered columns, `None`), `None` unwrap re-anchoring
  selection/caret, overall-depth decorations, uniform first-paragraph
  marker-format decorations, Recent localStorage
  (`scriptorium-editor-recent-list-styles`, separate families, max 5,
  deduped newest-first, invalid values ignored, main-default + dropdown
  uses recorded, no server sync), preserved Tab/Shift-Tab sink/lift and
  prior toolbar contracts.
- **Verification:** backend mypy (115 files)/ruff/format clean; pytest
  `-W error` **747 passed, 66 skipped**, only two pre-existing environment
  TLS hostname failures; frontend format/lint/typecheck, Vitest **16
  files / 202 tests**, production build, and high audit pass
  (pre-existing advisory only); docs validator and `git diff --check`
  pass; browser verification unavailable in this environment (disclosed).
- **CI and closeout:** implementation `aa8fef5` pushed to `dev`; all
  three workflows green on `aa8fef5` (lint-type-test `52546899744`,
  security `52546899602`, packaging `52546899596`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit.
- **Next at 0054 closeout:** no editorial batch beyond 0054 was then
  approved; subsequent owner review approved the rendering refinements
  recorded as decision 0055 (above). M5 remains paused under 0042 pending
  explicit owner resumption.

## Previous tranche (2026-12-28): craft ethos documentation (docs-only)

Recorded the owner's companion craft ethos in `docs/ethos.md`, beside
`docs/vision.md`: unique, niche usability/accessibility/feature
enrichment matters most when it closes a gap or bridges two things that
should have been connected; no shortcuts — build those bridges perfectly,
natively, efficiently, and robustly. Explicitly not a Standing Rule,
numbered principle, or gate; no approvals or policy created; a living
compass for owner-approved work. Linked from `docs/vision.md`,
`docs/README.md`, `project-details.md`, and `docs/roadmap/phases.md`;
changelog/session log/history/brain updated. Docs-only; M5 remains paused
under 0042.

- **Next:** continue with the owner's approved work; M5 implementation
  remains paused under 0042 pending explicit owner resumption.

## Previous tranche (2026-12-27): editorial UI feedback corrections (0053)

Owner-approved editorial UI feedback implemented while M5 remains paused
under 0042. Decision 0053 narrowly supersedes only 0052's custom Special
Indent glyph clause and refines Paragraph dialog presentation; all other
0052/0051/0050/0047 contracts and preserved default metrics remain in
force. Frontend-only/UI-only: no schema, backend, conversion, migration,
dependency (uses already-pinned `@tabler/icons-react` 3.50.0),
published-theme, Sphinx extension, inline style, or CSP change.

- **Special Indent icon:** removed local `SpecialIndentIcon`; Special
  Indent trigger uses official `IconMenuDeep` size 18
  (`.tabler-icon-menu-deep`, paths `M4 6h16`/`M7 12h13`/`M10 18h10`);
  toolbar order/active/menu-surface/non-modal dropdown behavior unchanged.
- **Contents panel:** fixed `.tree-head` (`0.8rem 1rem 0.55rem`; heading,
  Add, collapse control) + scrollable `.tree-body` (`overflow: auto`;
  `0 0.55rem 0.8rem`; tree/errors/empty/live region/root drop). Collapse
  control in header (`IconLayoutSidebarLeftCollapse`, `aria-expanded`,
  `aria-controls="editor-contents-panel"`), `id` on `<aside>`; floating
  expand overlay (`IconLayoutSidebarLeftExpand`) rendered only while
  collapsed inside `.editor-viewport` as sibling before `.editor-scroll`
  at top-left below formatting toolbar (34×34, ~0.65rem inset, surface/
  border/9px radius/subtle shadow, hover/focus-visible, z-index 5 below
  menu 70/dialog 61); panel grid column animates `0.22s ease` with
  delayed `visibility: hidden`; focus handoff collapse→expand and
  expand→collapse; editor-scoped `localStorage` key
  `scriptorium-editor-panel-open` (`"open"`/`"closed"`, synchronous read,
  fail-open `try/catch`, ephemeral toggle if unavailable); loading/empty/
  document-error branches wrapped in `.editor-viewport`/`.editor-state`
  with expand available and document error checked before loading/empty;
  ≤760px preserves stacked panel expanded, hides toggles, ignores stored
  closed state for layout (does not erase it); History drawer unchanged.
- **Paragraph dialog:** `DialogField` wrappers with explicit
  `htmlFor`/control `id`, fixed `.paragraph-dialog-message` slot (one line
  desktop, two lines ≤720px) with `aria-describedby`, approved persistent
  hints (`0–6 rem · 0.25 steps`, `0.25–4 rem · 0.25 steps`, `0–4 rem ·
  0.25 steps · blank = theme`, `None, first line, or hanging`, `Theme
  default, preset, or custom`, `1–3 · 0.05 steps`, `0.25–4 rem · 0.25
  steps`, `Available for custom line spacing`) switching on error to
  exact existing validation messages as red `role="alert"` without layout
  shift; modal ~720px two equal columns desktop/single ≤720px;
  symmetric `1rem` divider between Indentation and Spacing; all existing
  dialog behavior preserved.
- **Records:** decision `0053`,
  `docs/changelog/2026-12-27-editor-ui-feedback-corrections.md`, session
  log, living README/vision/architecture/technology/security/structure/
  onboarding/roadmap/history docs, and brain updates.
- **CI and closeout:** implementation `308cf7c` pushed to `dev`; all
  three workflows green on `308cf7c` (lint-type-test `52124113801`,
  security `52124113789`, packaging `52124113779`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** no further editorial batch is currently approved; M5
  implementation remains paused under 0042 pending explicit owner
  resumption.

## Current tranche (2026-12-26): paragraph formatting toolbar corrections (0052)

Owner-approved corrections from editorial-panel review implemented while
M5 remains paused under 0042. Decision 0052 narrowly supersedes only
0051's toolbar-order clause; all other 0051/0050/0047 contracts and
preserved default metrics remain in force. UI-only: no schema, backend,
conversion, migration, dependency, stylesheet, published-theme, Sphinx
extension, inline style, or CSP change.

- **Toolbar/icon/order:** local inline `SpecialIndentIcon` replaces
  `IconPilcrowLeft` in the Special Indent trigger with three text lines
  (first line offset right, remaining lines flush left) and an indent
  marker (`M4 7h3`, `M9 7h11`, `M4 12h16`, `M4 17h16`;
  `tabler-icon-special-indent`); Paragraph formatting order is
  `Decrease paragraph indent` → `Increase paragraph indent` → `Special
  indent` → `Line and paragraph spacing`.
- **Active state/menu surface:** Special Indent trigger uses the same
  active treatment as other active controls (`active`/`--accent-soft`/
  `--accent-strong` border) and reflects actual uniform selection state
  (active for shared `First Line`/`Hanging`; inactive for `None`/unset/
  invalid/mixed); Special Indent menu surface (background/border/radius/
  shadow/layering/padding) matches the Line and paragraph spacing menu
  while retaining its narrower `160px` minimum width. Source
  `frontend/src/styles.css` already matched; stale Vite dev-server CSS
  caused the observed staging mismatch and was resolved by restarting
  the dev server.
- **Dropdown behavior:** all four editor toolbar dropdowns (`Heading
  level`, `Admonition`, `Special indent`, `Line and paragraph spacing`)
  use Radix `modal={false}` plus scoped outside-pointer-down and
  close-auto-focus guards. Opening a dropdown does not lock body scroll
  or block page wheel/touchpad scrolling; clicking outside closes the
  menu and keeps the clicked target focused; Escape, item selection, and
  open-trigger re-click close and restore editor focus.
- **Tests/gates:** frontend format:check, lint, typecheck, Vitest
  **13 files / 152 tests**, production build, and high audit pass (same
  two pre-existing dev-only moderate `minimatch` advisories; no new
  package; build only the pre-existing >500 kB chunk advisory); docs
  validator and `git diff --check` pass. Staging browser verification
  covered toolbar order/icon, inactive→active→inactive styles, menu
  surface parity, wheel scroll with menus open, outside-click dismissal
  with clicked-target focus, and Escape/trigger focus restoration.
- **Records:** decision `0052`,
  `docs/changelog/2026-12-26-paragraph-formatting-toolbar-corrections.md`,
  session log, living README/vision/architecture/technology/security/
  structure/onboarding/roadmap/history docs, and brain updates.
- **CI and closeout:** implementation sequence `f1c2193` (feature) +
  `db802f6`/`4c56fb3` (test-only async toolbar-menu close race fixes) +
  `de14766` (test-only code-block language popover wait fix after
  post-promotion `main` CI run `51885547699` frontend job `160414758118`
  exposed the race; no product behavior change) pushed to `dev`; all
  three workflows green on `de14766` (lint-type-test `51886254008`,
  security `51886253976`, packaging `51886254011`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** no further editorial batch is currently approved; M5
  implementation remains paused under 0042 pending explicit owner
  resumption.

## Current tranche (2026-12-25): paragraph formatting refinements (0051)

Owner-approved refinements from editorial feedback 1–5 implemented while
M5 remains paused under 0042. Decision 0051 supersedes only decision
0050's deferred Exactly/At least line-mode clause and its toolbar/menu/
dialog clauses; all other 0047/0050 contracts remain in force. No
migration, new dependency, Sphinx extension, inline style, or CSP change.

- **Defaults principle:** Scriptorium defaults are living,
  owner-governed defaults; absent attrs follow current defaults, explicit
  attrs remain overrides, new controls are opt-in, and changing defaults
  needs an owner-approved decision/docs/tests/changelog. Preserved
  metrics: body `17px / 1.65`, headings `1.25` + existing margins,
  paragraph/list/quote margins, zero default indent/text-indent, left
  alignment, Special Indent `None`, theme-default line spacing.
- **Canonical schema:** `lineHeight` 1–3 (0.05 steps) stays; added
  mutually exclusive `lineHeightAtLeast`/`lineHeightExact` 0.25–4 rem in
  0.25 steps (16 classes each) on `paragraph`/`heading` only, nested
  included. Conflicts, off-grid/out-of-range/wrong-node values fail
  loudly `ConversionError`/`422` across canonicalize/import/export/tree
  validation; editor preserves invalid values. 155 → 187 static classes;
  deterministic export order adds `lineHeightAtLeast` → `lineHeightExact`.
- **CSS:** `Exactly` renders `line-height: <value>rem`; `At least`
  renders documented approximation `line-height: max(<value>rem, 1.2em)`.
  All 187 rules mirrored published/editor with parity tests; 155
  original rules/defaults preserved.
- **Toolbar/menus:** group order is `Decrease paragraph indent` →
  `Special indent` dropdown (`None`/`First Line`/`Hanging`) → `Increase
  paragraph indent` → `Line and paragraph spacing`; standalone Paragraph
  formatting dialog button removed (still reachable via `Line Spacing
  Options…`). Special Indent: None clears `textIndent`; First↔Hanging
  flips sign preserving valid per-block magnitude; absent/invalid defaults
  to `0.5rem`; mixed inactive. Spacing toggles show `Remove …` only when
  every selected block has explicit positive spacing on that side,
  otherwise `Add …`; Add sets `1rem`, Remove sets explicit `0`; mixed/
  partial normalizes Add then Remove. Ribbon line menu keeps Theme +
  presets 1/1.15/1.5/2/2.5/3 and clears all three line attrs.
- **Dialog:** Word-style line modes `Theme default`, `Single`, `1.5
  lines`, `Double`, `At least`, `Exactly`, `Multiple`; `At` enabled for
  At least/Exactly/Multiple with defaults `1.5rem`/`1.5rem`/`1` and
  disabled/implied for fixed presets; mode changes clear other line attrs;
  mixed/conflicting values preserve untouched unless edited, as before.
- **Alignment:** actions apply across all selected nested paragraph/
  heading blocks in one undoable transaction; toolbar active state is
  uniform-only and none for mixed selections; shared `selectedBlocks.ts`
  collector.
- **Tests/gates:** backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_build.py tests/test_document_api.py -q -W error`:
  **350 passed, 6 skipped**; ruff/format/mypy strict clean; full local
  pytest only the two pre-existing local TLS redirect config failures.
  Frontend format:check, lint, typecheck, Vitest **13 files / 150 tests**,
  production build, and high audit pass (same two dev-only moderate
  `minimatch` advisories; no new package).
- **Records:** decision `0051`, changelog
  `2026-12-25-paragraph-formatting-refinements.md`, session log, vision
  (living-defaults + capabilities through 0051), docs index,
  architecture/api + overview + data-model, technology/conversion + sphinx
  + tiptap + frontend + compatibility-matrix, roadmap/phases,
  onboarding/codebase-map, structure/layout, security/threat-model,
  history, and brain updates.
- **CI and closeout:** docs validator and staging browser verification
  pass; implementation `9e2afa9` on `dev`; all three workflows green on
  `9e2afa9` (lint-type-test `51742524169`, security `51742524173`,
  packaging `51742524199`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.
- **Next:** no further editorial batch is currently approved; M5
  implementation remains paused under 0042 pending explicit owner
  resumption.

## Current tranche (2026-12-24): paragraph formatting (0050; refined by 0051)

Owner-approved editorial batch (decision 0050) implemented while M5 remains
paused under 0042: text/paragraph indentation, paragraph spacing, and line
spacing with a Word-like editor UX using Sphinx-native static utility
classes and CSS-native rendering. No migration, new dependency, Sphinx
extension, inline style, or CSP change.

- **Canonical schema:** six relative attrs on `paragraph`/`heading` only
  (including nested blocks): `indentStart`/`indentEnd` 0–6 rem, `textIndent`
  ±0.25–4 rem, `spaceBefore`/`spaceAfter` 0–4 rem (all 0.25 steps), and
  `lineHeight` 1–3 (0.05 steps). `null`/absent normalizes to unset; zero
  indentation/text-indent is omitted; explicit zero spacing and
  `lineHeight: 1` are retained. Wrong node types, invalid types, and
  off-grid/out-of-range values fail loudly with `ConversionError` → `422`
  on save/restore/export; editor canonicalizer preserves invalid values
  for server rejection.
- **Backend:** `app/conversion/tiptap.py` adds `FORMAT_ATTRS`,
  `canonical_format_attr`, bounded 155-entry `FORMAT_CLASS_TABLE`,
  alignment/formatting class encoding/decoding, `paragraph_attrs_from_
  classes`, `paragraph_export_classes`, and
  `validate_paragraph_format_tree`. `import_doc.py` maps combined,
  order-independent alignment/formatting classes (section heading classes
  heading-only, line-block paragraph classes to paragraph, fail-loud
  unknown/conflicting/malformed/off-grid). `export_rst.py`/`export_myst.py`
  emit one deterministic combined `rst-class` directive in order
  alignment → indentStart → indentEnd → textIndent → spaceBefore →
  spaceAfter → lineHeight, pre-validating raw trees.
  `theme/scriptorium/static/scriptorium.css` publishes all 155 scoped
  rules using logical inline margins, `text-indent` incl. line-block first
  line, unitless line-height, and additive explicit spacing (zero base
  margin + block padding on an explicit side; explicit 0 clears the side;
  unset keeps theme defaults/margins).
- **Frontend:** `paragraphFormat.ts` model/specs/grid validation/155-class
  table/canonicalizer/quick clamp; local `paragraphFormatExtension.ts`
  parsing/rendering `.sd-*` classes with set/reset/adjust-indent commands;
  `paragraphFormatDialog.tsx` Indentation/Spacing dialog with mixed values,
  edit-only updates, blank spacing = theme while explicit 0 retained,
  special indent defaults, Reset (formatting only), OK atomic, Cancel/
  Escape, inline validation, focus restore, no alignment duplication;
  `EditorSurface.tsx` adds `Paragraph formatting` group after `Text
  alignment` (decrease/increase indent ±0.5 rem clamp 0–6,
  `Line and paragraph spacing` menu with theme/presets/Add Space Before/
  Remove Space After/`Line Spacing Options…`, dialog button) and hides
  controls read-only; `ui.tsx` ref-capable `Input` + Modal focus callbacks;
  `styles.css` mirrors all 155 rules under `.tiptap`. Alignment, heading
  levels, code blocks, admonitions, lists/quotes/nested blocks, undo/redo,
  dirty/save, and read-only rendering preserved.
- **Vision:** `docs/vision.md` now records the aspirational continuous vs
  paginated/page-layout mode, A4/margins/headers-footers/page-breaks, and
  exact print/PDF from the same editorial composition; none is approved or
  implemented. Deferred: same-style spacing checkbox, Exactly/At least
  line modes, pagination controls.
- **Tests/gates:** backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_build.py tests/test_document_api.py -q -W error`:
  **283 passed, 6 skipped**; ruff/format and mypy strict clean; full local
  pytest **494 passed, 66 skipped, 2 failed** (only pre-existing local TLS
  redirect config failures from `/etc/scriptorium/config.env`
  `SC_TLS_REDIRECT_HOST=catalystforge`). Frontend format:check, lint,
  typecheck, Vitest **13 files / 136 tests**, production build, and high
  audit pass (same two dev-only moderate `minimatch` advisories; no new
  package). Staging browser verified the toolbar quick indent (0.5 rem
  computed margin), line/paragraph spacing menu, Indentation/Spacing
  dialog (`Before text` focus, Hanging defaulting `By` to 0.5, inline
  error disabling OK), combined generated RST directive, and published CSS
  parsing/loading (only pre-existing `/favicon.ico` 404 console noise);
  local DB-gated API tests skip and run in CI. `bash
  scripts/validate-docs.sh` passes.
- **Records:** decision `0050`, changelog
  `2026-12-24-paragraph-formatting.md`, session log, vision, docs index,
  architecture/api + overview + data-model, technology/conversion + sphinx
  + tiptap + frontend + compatibility-matrix, roadmap/phases,
  onboarding/codebase-map, structure/layout, security/threat-model,
  history, and brain (current state, handoff, tasks, open questions,
  module notes, decision index, project summary, glossary) updated.
- **CI and closeout:** implementation `25f86b5` pushed to `dev`; all
  three workflows green on `25f86b5` (lint-type-test `51640730535`,
  security `51640730622`, packaging `51640730521`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** no further editorial batch is currently approved; M5
  implementation remains paused under 0042 pending explicit owner
  resumption.

## Current tranche (2026-12-24): live code-block highlighting (0049)

Owner-approved editorial follow-up (ruled 2026-12-23) implemented while M5
remains paused under 0042. Server-side Pygments + frontend ProseMirror
decorations supersede only decision 0046's no-live-editor-coloring clause;
all other 0046 behavior and 0047 alignment remain preserved. No migration,
no frontend package change, no M5 implementation.

- **Dependency:** `Pygments==2.21.0` promoted to a direct exact dependency
  in `backend/pyproject.toml` (already pinned in all backend/build locks;
  no other package/version/lock resolution change).
- **Backend:** `app/highlighting.py` (`MAX_HIGHLIGHT_CODE_CHARS = 100_000`,
  `HighlightError`, `highlight_segments`) validates exact canonical 0046
  language ids, tokenizes with `stripnl=False`, `stripall=False`,
  `ensurenl=False`, maps classes via `HtmlFormatter(nowrap=True,
  style=ScriptoriumStyle)._get_css_classes`, verifies concatenated token
  text equals source, and returns `{text, class}` segments (empty class
  omitted/null). `POST /api/v1/highlight` in `routers/highlight.py` is
  bearer-authenticated via `get_current_user_id`, no DB, returns `{language,
  tokens}`; noncanonical/unknown language and oversize code → `422`;
  malformed body → `422`; missing auth → `401`. Registered in `main.py`.
- **Frontend:** `api.highlightCode(language, code)`; `editor/codeHighlight.ts`
  plugin registered in `ScriptoriumCodeBlock.addProseMirrorPlugins()`.
  120 ms debounce, 100k code-point cap (Unicode code points), per-block
  sessions/id preservation across unrelated doc changes, stale/out-of-order
  response ignoring, response language + exact text round-trip + safe CSS
  class validation (`^[A-Za-z0-9_-]+(?: [A-Za-z0-9_-]+)*$`, supports
  multi-class Pygments strings), plain-text fallback on failure/mismatch/
  oversize, no request for Code/empty/oversize, meta-only decoration
  transactions (`docChanged` absent; selection/copy/undo/redo/dirty/save and
  canonical plain-text JSON unaffected), load/typing/language-change/
  read-only behavior, cleanup on destroy. `styles.css` mirrors all 56
  published Pygments token selectors under `.tiptap .sd-cb` (including
  `.hll`, `.n-Deleted`, `.n-Inserted`); `typography.test.ts` pins exact
  palette/declaration parity and code background, replacing the old no-span
  assertion.
- **Published/static:** Sphinx build-time Pygments highlighting and
  `pygments.css` unchanged; `test_theme_build.py` asserts published HTML
  per-character token classes match `highlight_segments` after newline
  normalization (published newlines are unspanned; backend emits lexer
  tokens directly). Published artifacts have no API dependency.
- **Tests/gates:** backend targeted `pytest tests/test_highlighting.py
  tests/test_theme_build.py -q -W error`: **70 passed**; ruff check/format
  and mypy strict clean; full local pytest **427 passed, 65 skipped, 2
  failed** (only pre-existing TLS redirect config failures from local
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`).
  Frontend format:check, lint, typecheck, Vitest **12 files / 111 tests**,
  production build, high audit pass. Staging browser verified seeded code
  blocks issue `/api/v1/highlight` requests and render token spans whose
  computed colors match the real published Sphinx preview; only
  pre-existing `/favicon.ico` 404 noise. `bash scripts/validate-docs.sh`
  passes.
- **Records:** decision `0049`, changelog
  `2026-12-24-live-code-highlighting.md`, session log, technology/frontend
  + tiptap + sphinx + conversion + compatibility-matrix + python,
  architecture/api, security/threat-model, structure/layout,
  onboarding/codebase-map, roadmap/phases, vision, history, docs index and
  brain (glossary, module notes, decision index, project summary, current
  state, handoff, tasks, open questions) updated.
- **CI and closeout:** implementation `4baa28f` pushed to `dev`; all
  three workflows green on `4baa28f` (lint-type-test `51403269016`,
  security `51403269135`, packaging `51403269042`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** no further editorial batch is currently approved; M5
  implementation remains paused under 0042 pending explicit owner
  resumption.

## Current tranche (2026-12-22): text alignment (0047)

Owner-approved editorial batch implemented while M5 remains paused under
0042. No migration and no new dependency.

- **Canonical schema:** `textAlign` allowed only on `paragraph`/`heading`,
  values `left|center|right|justify`; `left`, `null`, absent omitted;
  invalid values (empty/uppercase/unknown/non-string) and `textAlign` on
  any other node (including `doc`/`listItem`) raise `ConversionError` →
  HTTP `422`. Exporters recursively validate the raw tree before
  rendering. Editor canonicalizer omits `null`/`undefined`/`left` but
  preserves empty/unknown values so invalid legacy data fails loudly.
- **Source round-trip:** RST emits `.. rst-class:: sd-align-center|
  sd-align-right|sd-align-justify` at correct indentation; MyST emits a
  fenced `` ```{rst-class} sd-align-* `` block (never `{class}`);
  `sd-align-left` is never emitted. Import maps paragraph/heading classes
  including section/document/subtitle heading containers to heading-only
  alignment, normalizes `sd-align-left` to default, fails loudly on
  conflicting/unknown paragraph/heading classes, and keeps unrelated node
  types' existing behavior. Disclosed heading-level importer fix restores
  child heading levels beneath a document title/subtitle
  (`test_import_heading_levels_under_document_title_and_subtitle`).
- **Editor:** local `TextAlignExtension` (parses `.sd-align-*` classes and
  inline `style.textAlign`, renders classes, set/unset commands) with no
  new package; four icon-only toolbar buttons (`Left align`, `Center
  align`, `Right align`, `Justify`) in a dedicated `role="group"`
  `aria-label="Text alignment"` after Paragraph/Admonition, labels/titles,
  `aria-pressed`, keyboard/focus restore, left clearing, heading level
  preserved, nested blockquote/list paragraphs.
- **Theme CSS:** published `scriptorium.css` `.sd-align-*` rules for `p`,
  `.line-block`, headings, and heading-child-only
  `section.sd-align-* > :is(h1..h6)`; editor `.tiptap .sd-align-*` parity
  pinned by `typography.test.ts`; section-level classes never align body
  content.
- **Verification:** backend targeted **216 passed, 5 skipped** (DB-gated
  API skip locally/run in CI); full local pytest 365 passed/65 skipped
  with only the two pre-existing TLS redirect config failures; ruff
  format/check + mypy strict (97 files) clean. Frontend format:check,
  lint, typecheck, **11 files / 99 tests**, production build, and
  `npm audit --audit-level=high` pass. Browser verification with mocked
  API + real converters covered toolbar order/labels/icon-only/aria,
  active states, center/right/justify/left clearing, heading level,
  Enter/Space keyboard + focus restore, document/blockquote/list
  paragraphs, Ctrl+S save, RST/MyST previews and imports, invalid
  `mystery-class` 422, save/reload persistence; published themed artifact
  computed styles confirmed scoped alignment. `bash
  scripts/validate-docs.sh` passes.
- **Records:** decision `0047`, changelog
  `2026-12-22-text-alignment.md`, session log, technology/conversion +
  sphinx + tiptap + frontend, architecture/api, security/threat-model,
  structure/layout, onboarding/codebase-map, roadmap/phases, vision,
  history, docs index and brain updated.
- **CI and closeout:** implementation `b47a107` plus test-only CI fixes
  `39c866e` and `abf8ef5` pushed to `dev`; all three workflows green on
  `abf8ef5` (lint-type-test `51095719004`, security `51095719122`,
  packaging `51095719273`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  remains paused under 0042.
- **Next:** no further editorial batch is currently approved; M5
  implementation remains paused under 0042 pending explicit owner
  resumption.

## Current tranche (2026-12-22): security dependency update (0048)

Owner-approved full security update prerequisite to decision 0047,
implemented while M5 remains paused under 0042. No migration and no new
direct package.

- **Frontend:** lockfile-only non-force `npm audit fix` updates `parse5`
  8.0.1 → 8.1.1 (high GHSA-wp8c-jm64-5g84 via `jsdom@30.1.3`) and its
  required transitive `entities` 8.1.0 → 9.0.0; `package.json` unchanged.
  `npm audit --audit-level=high` passes; two existing dev-only moderate
  `minimatch` advisories remain.
- **Backend/build engine set:** `docutils` 0.22.4 → 0.23.2 (fixes
  CVE-2026-144963 and CVE-2026-144966), `myst-parser` 5.1.0 → 5.2.1
  (metadata now allows `docutils>=0.20,<0.24`), `markdown-it-py`
  4.2.0 → 4.4.0, `mdit-py-plugins` 0.6.1 → 0.8.0; Sphinx stays 9.2.0.
  Updated `backend/pyproject.toml`, `packaging/build-requirements.in`,
  regenerated all three locks with `uv 0.14.0` (header commands), updated
  `build-venv.sh` proof, `test_packaging.py`, probe script and manual
  workflow to `docutils==0.23.2`. No suppressions.
- **Verification:** `pip-audit --strict` clean on dev/prod/build locks;
  `npm audit --audit-level=high` passes; manual `docutils==0.23.2` probe
  passes under `-W error`; full local backend pytest 365 passed/65 skipped
  with only the two pre-existing TLS redirect config failures; ruff
  format/check + mypy strict (97 files) clean; frontend gates pass; docs
  validator passes.
- **Records:** decision `0048`, changelog
  `2026-12-22-security-dependency-update.md`, session log, compatibility
  matrix, technology/sphinx + conversion + python, operations/install,
  environment-migration, project history, docs index and brain updated.
- **CI and closeout:** implementation commit `ee29627` pushed to `dev`;
  all three workflows green on `ee29627` (lint-type-test `51090304709`,
  security `51090304612`, packaging `51090304473`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** decision 0047 text alignment completed in the current tranche
  above; no further editorial batch is approved. M5 remains paused under
  0042.

## Current tranche (2026-12-21): code-block language selection (0046)

Owner-approved follow-up to the vision record, implemented while M5
remains paused under 0042. No database migration; no new package (only
the already-installed `@tiptap/extension-code-block@3.32.1` promoted to
a direct exact pin).

- **Allowlist/aliases:** 41 canonical language ids + **Code** (no
  language) with approved labels; 15 source aliases normalize on import
  (`py`, `js`, `ts`, `yml`, `sh`, `ps1`, `postgres`, `c++`, `cs`,
  `restructuredtext`, `md`, `tex`, `docker`, `make`, `proto`); canonical
  ids accepted case-insensitively on source import; `text`→Code;
  `default`/`none` rejected; legacy theme `myst` label preserved but not
  offered in the editor. `backend/app/conversion/languages.py` centralizes
  labels, aliases, `LanguageError`, and canonical/source/export helpers.
- **Validation:** `tiptap.py` validates exact canonical
  `codeBlock.attrs.language` in `canon_doc` (omits absent/null/empty;
  other invalid/non-string/alias/uppercase values raise `ConversionError`
  → `422`); `import_doc.py` `_code_language` accepts only
  `[]`/`['code']`/`['code', token]` and fails loudly on unknown tokens,
  extra classes, or non-`code` leading classes; `export_rst.py` /
  `export_myst.py` validate canonical export and fail loudly.
- **Editor:** `frontend/src/editor/codeLanguages.ts` holds metadata,
  aliases, filter/label helpers, source normalization, and
  canonicalizer; `codeBlockExtension.tsx` extends the direct exact pin
  with a custom NodeView mirroring `.sd-cb` chrome: non-editable header
  with code icon, language button (`Code block language: <label>`,
  matching `title`), Radix popover searchable combobox (`Search
  languages`, placeholder `Search languages…`, 42 options, checked
  current, Code clears), keyboard navigation/home/end/enter/escape,
  focus restoration, copy button success check (`.sd-copied`), static
  read-only badge, and fence input rules normalizing aliases while
  preserving unknown tokens. No live syntax coloring. `EditorSurface.tsx`
  disables StarterKit code block, registers the custom node, and composes
  `canonicalizeCodeBlocks(canonicalizeAdmonitions(...))`. `styles.css`
  mirrors published code chrome + popover styles; `typography.test.ts`
  pins parity and asserts no `.sd-syn-` in editor CSS.
- **Theme:** `scriptorium.js` `LANG_NAMES` maps all 41 canonical ids to
  approved labels plus legacy `myst`; missing/`default`/`none`/`text`/
  unknown fallbacks (0034) unchanged; published HTML keeps Pygments spans
  and outer `highlight-<lang>` + inner `highlight` wrapper contract.
- **Tests:** backend `test_roundtrip.py` (all 41 canonical RST/MyST
  round-trips, Pygments lexer validity, alias/case/text normalization,
  canonical invalid/alias/uppercase/default/none/non-string rejections,
  fail-loud unknown token/extra class imports, exporter rejection, omitted
  empty language), `test_document_api.py` (DB-gated valid python save + 422
  canonical/import errors), `test_theme_search_js.py` (generated 41-label
  assertions + legacy fallbacks), `test_theme_build.py` (published
  `highlight-python` wrapper/Pygments spans); frontend
  `codeLanguages.test.ts`, expanded `EditorSurface.test.tsx`, expanded
  `typography.test.ts`.
- **Gates:** backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_search_js.py tests/test_theme_build.py -q` **183
  passed**; ruff check/format (110 files), mypy strict (97 files) clean;
  full local pytest 331 passed/64 skipped with only the two pre-existing
  TLS redirect config failures. Frontend format:check, lint, typecheck,
  Vitest **10 files / 83 tests**, production build, high audit pass; docs
  validator passes. Browser verification on Vite dev server with mocked
  API calling real converters: chrome/header, 42-option combobox,
  `yml`→YAML filtering, keyboard/focus restore, Rust/Code selection and
  canonical `source_text` save, copy success check, read-only static
  badge, no syntax token spans, RST/MyST round-trips.
- **CI and closeout:** implementation commit `192ae17` pushed to `dev`;
  all three workflows green on `192ae17` (lint-type-test `50856701860`,
  security `50856701843`, packaging `50856701848`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** implement decision 0047 text alignment (paragraphs/headings
  incl. nested; four icon-only toolbar buttons; canonical `textAlign`
  with left omitted; RST/MyST `rst-class` round-trip; `sd-align-left`
  normalize; unknown/conflicting classes fail loudly 422; scoped theme
  CSS/parity tests).

## Previous tranche (2026-12-21): vision documentation (docs-only)

Owner asked to record the long-term product vision in project
documentation: a native Microsoft Word-like authoring experience with
Sphinx as the engine. M5 remains paused under 0042.

- **New `docs/vision.md`:** owner statement, product promise, mandatory
  `editor action → canonical TipTap JSON → validated RST/MyST → Sphinx -W
  → published HTML/CSS/JS` translation contract, current capability map
  through 0045, owner-approved next batches (code-block language
  selection, text alignment), aspirational future Word-native directions,
  non-goals (no raw HTML shortcuts/silent drops/unapproved dependencies),
  and guardrails (Rules 2/4/6/8).
- **Links/pointers:** `docs/README.md` map + status, `docs/roadmap/phases.md`,
  `docs/brain/PROJECT-SUMMARY.md`, and `project-details.md` §1 (pointer
  only; historical owner brief unchanged).
- **Docs-only:** brain updates (current state, this handoff, tasks,
  session log), `docs/history/PROJECT-HISTORY.md`, and
  `docs/changelog/2026-12-21-vision.md`. No code/dependency/schema/
  migration/workflow/M5 change.
- **Implementation/CI:** commit `5e01385` on `dev`; all three workflows
  green on `5e01385` (lint-type-test `50847045948`, security
  `50847045519`, packaging `50847045495`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.
- **Next approved batches (owner ruled in Plan mode 2026-12-21):**
  1. **0046 — code-block language selection:** curated 41-language
     allowlist + **Code** (no language), common source shorthands
     normalized to canonical aliases, `text` → Code/no language; published
     code-block chrome (icon header, language badge, copy button) mirrored
     in editor; **searchable combobox** with placeholder
     `Search languages…` filtering label/alias/shorthand; **manual
     selection only** (no Pygments guessing/suggestion/auto-detection
     endpoint); no live syntax coloring in editor; promote already-installed
     `@tiptap/extension-code-block@3.32.1` to a direct exact pin; central
     backend validation/422 + RST/MyST round-trip + editor/theme label/CSS
     parity tests. Decision record `0046`.
  2. **0047 — text alignment:** `textAlign` on `paragraph` and `heading`
     only (`left|center|right|justify`, left omitted canonical) including
     nested blocks; four icon-only toolbar buttons labelled/titled
     `Left align`, `Center align`, `Right align`, `Justify` with
     `aria-pressed`; RST `.. rst-class:: sd-align-*` and MyST
     `` ```{rst-class} `` (never `{class}`) round-trip; `sd-align-left`
     normalizes to default; unknown/conflicting classes on paragraphs/
     headings (incl. heading section/document/subtitle containers) fail
     loudly with `ConversionError`/422 while other node types keep existing
     import behavior; theme CSS scoped so section heading classes never
     align body content. Decision record `0047`.

## Current tranche (2026-12-20): editorial-panel feedback batch 3 (0045)

Owner feedback during editorial-panel review; M5 remains paused under
0042. No new dependency and no database migration.

- **Toolbar order:** `frontend/src/editor/EditorSurface.tsx` now puts the
  icon-only `"Heading level"` H1–H6 Radix dropdown first, the standalone
  icon-only `Paragraph` (Pilcrow) button with `aria-pressed` second, and
  the icon-only `"Admonition"` dropdown third; labels/titles, active `Hn`
  trigger, and focus restoration preserved.
- **Canonical schema:** `backend/app/conversion/tiptap.py` validates one
  `admonition` node `{type:"admonition", attrs:{kind,title?},
  content:[…]}` for all 11 kinds (`note`, `seealso`, `tip`, `hint`,
  `important`, `attention`, `caution`, `warning`, `danger`, `error`,
  generic `admonition`). Typed kinds carry only `kind` (omit/forbid
  `title`); generic requires trimmed single-line non-empty plain-text
  `attrs.title`; headings are rejected at any depth; empty admonitions
  are dropped; nested callouts/lists/quotes/code/images are allowed.
  Invalid canonical shapes raise `ConversionError` (`422` on save/import/
  restore). `ConversionError` moved to `conversion/tiptap.py` and is
  imported from there by `import_doc`, `documents`, `sourcegen`, and
  `conversion.__init__`.
- **Editor UI/title rules:** `frontend/src/editor/admonitions.ts` holds
  the ordered 11 kinds, Sphinx fixed titles (Attention, Caution, Danger,
  Error, Hint, Important, Note, See also, Tip, Warning), generic default
  `Admonition`, and canonical serializer; `admonitionExtension.ts` is the
  custom node + DOM NodeView. Dropdown labels: `Note`, `See also`, `Tip`,
  `Hint`, `Important`, `Attention`, `Caution`, `Warning`, `Danger`,
  `Error`, `Custom admonition`, plus `Remove admonition` when inside a
  callout. Inside callouts the menu reflects active kind and converts in
  place preserving body; remove unwraps body incl. nested/sole callouts;
  outside inserts at cursor. Generic callout renders an inline
  auto-focused/selected input labelled `Admonition title`; empty shows
  `Enter a title for the admonition.`; blur restores last valid title.
  Typed and read-only documents render static titles (no input/toolbar).
- **Theme parity:** `frontend/src/styles.css` mirrors the current
  published `theme/scriptorium/static/scriptorium.css` for generic + 10
  types: rule/tint/ink vars and Tabler mask icons, 3px left rule,
  `24px 0` margin, `12px 16px` padding, `0 2px 2px 0` radius, uniform
  `#14201a` body ink, UI-font 600/0.9em title, link `#1f6b53`/hover
  `#25795b`, paragraph spacing + last-child reset. Published CSS wins
  over stale 0028 danger table (current 0031 danger wine/plum/skull).
  `typography.test.ts` pins full parity.
- **Import/export:** RST+MyST handle all 11 kinds, nested callouts,
  lists, blockquotes, code, images, CJK/punctuation titles. MyST import
  enables `colon_fence` and registers `seealso` without starting Sphinx;
  explicit import renderer/parser pipeline rejects `{eval-rst}` and
  excludes the raw-replacement pass. MyST export uses backtick fences
  with dynamic widening + indentation; RST escapes generic titles, omits
  typed titles, and emits a dropped `..` marker before blockquotes where
  docutils would absorb the quote. Version-change directives
  (`versionadded/changed/deprecated/removed` + hyphen aliases) and
  `:collapsible:` fail loudly; `:class:`/`:name:` and inline-markup
  titles rejected.
- **Security:** import sets `file_insertion_enabled=False` and
  `raw_enabled=False`; `.. include::` / `.. raw::` and fenced forms fail
  loudly; docutils system messages at `level >= 2` (warning and above)
  fail import (previously only ≥3); directive overrides scoped to one
  parse and `directives._directives` restored.
- **Tests:** backend `test_roundtrip.py` (all 11 kinds, nested/list/
  quote/code/image/CJK, punctuation titles, colon fence, registry
  restore, version aliases/collapsible/eval-rst/include/raw/class/name/
  markup titles/headings, canonical invalid shapes), `test_theme_build.py`
  (all 11 callouts build), DB-gated `test_document_api.py` canonical/
  restore 422 regression; frontend `admonitions.test.ts` (7),
  expanded `EditorSurface.test.tsx` (toolbar order, 11-kind menu,
  insert/convert/remove incl. nested/sole unwrap, title validation,
  read-only), `typography.test.ts` (11-callout parity).
- **Docs:** decision 0045, changelog, conversion/tiptap/sphinx/frontend
  technology, architecture API, threat model, structure/onboarding/
  roadmap/history/docs index, brain; no NOTICE change.
- **Local gates:** backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_build.py -q` **99 passed**, ruff check/format + mypy
  strict clean; full local pytest has only the two pre-existing TLS
  redirect config failures (local `/etc/scriptorium/config.env`
  `SC_TLS_REDIRECT_HOST=catalystforge`), DB tests skipped locally.
  Frontend format:check/lint/typecheck/Vitest **9 files / 69 tests**/
  build/high audit pass (same 2 moderate minimatch advisories); docs
  validator passes. Browser verification on Vite dev server with mocked
  API calling real backend converters: toolbar order, menu, insert/
  convert/remove, title validation/blur restore, static read-only
  titles, RST/MyST round-trip, `422` include/eval-rst/versionadded.
- **CI and closeout:** implementation commit `278b76d` pushed to `dev`;
  all three workflows green on `278b76d` (lint-type-test `50714172535`,
  security `50714172613`, packaging `50714172529`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 remains paused under 0042.
- **Next:** await the owner's next editorial-panel feedback batch; keep
  M5 implementation paused until the owner explicitly resumes it.

## Previous tranche (2026-12-19): editorial-panel feedback batch 2 (0044)

Owner feedback during editorial-panel review; M5 remains paused under
0042. No backend API/schema/conversion/theme/package change; the only
backend edit is regression test
`test_node_patch_combined_reparent_and_position`.

- **Toolbar:** `frontend/src/editor/EditorSurface.tsx` now has a
  standalone icon-only `Paragraph` (Pilcrow) button with `aria-pressed`,
  immediately left of an icon-only `"Heading level"` Radix dropdown that
  lists H1–H6 only. In paragraphs the trigger shows generic `IconHeading`
  (`"Heading"`); in headings it shows the active `Hn` icon/title; focus
  restoration on close is preserved.
- **Tree organization:** `frontend/src/editor/TreePanel.tsx` +
  new pure helpers `frontend/src/editor/treeMove.ts` (tests in
  `treeMove.test.ts`) add drag-and-drop via exact pins
  `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`,
  `@dnd-kit/utilities@3.2.2` (MIT; lockfile updated, no NOTICE change).
  Any chapter/folio can contain children; dragged subtree/self are
  blocked. Pointer drag uses visible grip handles when `canEdit`,
  `DragOverlay`, auto-scroll, three drop zones per row (before/inside/
  after, enlarged hit areas while dragging), root-end drop area, and
  collapsed-target auto-expansion. Keyboard move mode: Space/Enter grab,
  Up/Down target, Left/Right placement, Enter/Space drop, Escape cancel,
  Tab cancel, focus return to moved handle, polite live-region
  announcements. Move contract: destination parent + 1-based position
  excluding dragged subtree, one `PATCH /grimoires/{id}/nodes/{nodeId}`
  with both `parent_id` and `position`, skip no-ops, optimistic cache
  update with rollback + error banner, invalidate `["tree", grimoireId]`
  on success, disable overlapping moves while pending; selected node
  unchanged. Delete confirmation copy is kind-aware and cannot delete
  non-empty/saved nodes.
- **Back control:** `frontend/src/pages/GrimoirePage.tsx` header shows an
  icon-only `.back-link` to `/a/{grimoire.athenaeum_id}` (`IconArrowLeft`,
  accessible name/title `"Back to athenaeum"`); the `"Library"` text is
  removed. The link targets `/a/{athenaeum_id}` and does not depend on
  browser history.
- **Vocabulary/copy:** Athenaeum (not library), Grimoire (not book),
  chapters group pages/folios (folio = single page) across editorial UI:
  shared loading/login, dashboard (`"Athenaeum desk"`), Athenaeum settings/
  public/backup, tree (`"Contents"`, kind-aware add/rename/delete, hints),
  editor loading/empty/error/discard, error back link (`"Back to
  athenaeums"`). `"Librarian"` wording and internal CSS/API/type
  identifiers unchanged.
- **Tests:** `frontend/src/editor/treeMove.test.ts` (helper unit tests,
  including source-sibling renumbering); expanded `TreePanel.test.tsx`
  (14 tests: vocabulary, handles, keyboard mode, no-op skip, subtree
  protection, auto-expand, optimistic rollback/error, Escape cancel);
  updated `EditorSurface.test.tsx`; added `GrimoirePage.test.tsx` (back
  link, dynamic loading copy/fallback); backend
  `backend/tests/test_tree_api.py` combined reparent+position test.
- **Docs:** decision 0044, changelog, frontend support matrix + module
  notes, structure/onboarding/roadmap/history/docs index/brain; no
  NOTICE change.
- **Local gates:** frontend format:check, lint, typecheck, **8 files / 53
  tests**, build, high-severity audit pass (same two documented moderate
  minimatch advisories via pinned ESLint 10.13.0 remain); backend ruff
  check/format + mypy strict clean, `pytest tests/test_tree_api.py -q`
  passed 5 tests (live review PG/Redis); `bash scripts/validate-docs.sh`
  passes. Staging browser verified vocabulary, back link, Paragraph/
  heading menu, pointer drag reorder/nest/root-end/auto-expand/overlay/
  focus return/PATCH payloads, and keyboard move mode drop/cancel/focus
  return. Scratch drag-lab athenaeums removed after verification.
- **CI and closeout:** implementation commit `b95c8fb` pushed to `dev`;
  all three workflows green on `b95c8fb` (lint-type-test `50443638111`,
  security `50443638824`, packaging `50443638184`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit.
- **Next:** await the owner's next editorial-panel feedback batch; keep
  M5 implementation paused until the owner explicitly resumes it.

## Previous tranche (2026-12-19): editorial-panel feedback batch 1 (0043)

Owner feedback during editorial-panel review; M5 remains paused under
0042. No backend, conversion, schema, package, dependency, or published
theme change.

- **Toolbar:** `frontend/src/editor/EditorSurface.tsx` uses distinct
  `IconCode` (inline code) and `IconCodeblock` (code blocks); removed the
  repetitive H1–H3 button group and native text-style `<select>`. Text style
  is now an icon-only Radix `DropdownMenu` with Pilcrow for Paragraph +
  H1–H6 icon radio items (accessible labels/titles/checked state, focus
  restored to editor on close). StarterKit heading levels are 1–6.
- **Typography:** byte-identical published-theme `inter-latin.woff2`,
  `inter-latin-italic.woff2`, and `OFL-Inter.txt` vendored in
  `frontend/public/fonts/`; local `@font-face` (100–900 normal/italic) and
  published sans/mono stacks in `frontend/src/styles.css`; `.tiptap`
  mirrors `.sd-article` content tokens (17px/1.65, weight-800 heading scale
  and spacing, paragraphs/lists, dark blockquote, inline-code chip, bordered
  dark pre with 30rem max height, links, rules). Shell/chrome and published
  theme unchanged; subset is latin with published-stack fallback.
- **Tests:** `frontend/src/editor/EditorSurface.test.tsx`,
  `frontend/src/editor/typography.test.ts`; `frontend/src/test/setup.ts`
  Range layout polyfills for ProseMirror focus restoration.
- **Docs:** decision 0043, changelog, NOTICE (frontend Inter/OFL), frontend
  support matrix + module notes, structure/onboarding/roadmap/history/docs
  index/brain.
- **Local gates:** frontend format:check, lint, typecheck, **6 files / 27
  tests**, build (fonts in `dist/fonts/`), high-severity audit pass (2
  documented moderate minimatch advisories unchanged); docs validator
  passes; staging browser verified icons, heading menu H1–H6, focus
  restore/undo, and local Inter loading (pre-existing `/favicon.ico` 404
  only).
- **CI and closeout:** implementation commit `e8773eb` pushed to `dev`; all
  three workflows green on `e8773eb` (lint-type-test `50435326790`, security
  `50435326783`, packaging `50435326787`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.
- **Next:** await the owner's next editorial-panel feedback batch; keep M5
  implementation paused until the owner explicitly resumes it.

## Previous tranche (2026-12-18): page-level path aliases 0041

Owner-approved decision 0041 amends 0036 B1 (page-level path aliases).

- **Backend:** new `app/serving/paths.py` (canonical docname/path rules
  with sourcegen parity), `app/page_aliases.py` (grimoire lock, docname
  snapshot, upsert-on-change recording, cross-Athenaeum drop, target
  current-docname resolution), `PageAlias` model + `0011pagealiases`,
  mutation hooks in `routers/nodes.py` and `routers/grimoires.py`, and
  `latest`/`stable` alias fallback in `routers/site.py`.
- **Serving contract:** authorize and resolve channel build first; real
  files/directories win; alias lookup only on miss; target's current
  docname must exist in the same resolved artifact; relative `308` under
  canonical public slug in the same channel with query preserved; public
  `no-cache` / private `private, no-store` + `Vary: Cookie` +
  `X-Robots-Tag`; chains flatten; numbered `/b/{n}/` untouched; deletes
  cascade; freed paths reusable/retargetable on replacement move;
  cross-Athenaeum moves drop old-site aliases and create none on target.
- **Backup/CLI:** Editorial + Full include optional additive
  `page_aliases`/`counts.page_aliases`; restore validates path syntax,
  duplicates, XOR target shape, target existence, and count parity, then
  remaps target ids; legacy archives without the field restore empty.
  CLI export/restore share the core; `verify` checks every alias path and
  target ownership.
- **Frontend:** only rename-dialog hint copy changed; new
  `TreePanel.test.tsx`.
- **Docs:** decision 0041, `roadmap/page-aliases-plan.md`, architecture/
  data-model/API/overview/threat/roadmap/history/onboarding/structure/
  docs index/changelog/brain, plus the approved drift fixes (overview
  6-unit list, frontend module notes refresh, missing 0039/0040 session
  logs).
- **Local gates (fresh schema, live PG18.6/Redis):** backend **253
  passed** (`pytest -W error`), ruff check/format + mypy strict clean;
  frontend typecheck/lint/format check/**20 tests**/build/audit pass;
  docs validator and `pip-audit --strict` pass.
- **CI and closeout:** implementation `4e1bf16` was pushed to `dev`;
  `lint-type-test` failed the backend `ruff format --check` on
  `alembic/versions/0011_page_aliases.py`, fixed in `0a4685f`. All three
  workflows are green on `0a4685f` (lint-type-test `50311900386`,
  security `50311900387`, packaging `50311900376`), and `main` is
  fast-forwarded to the final `dev` closeout commit so both branches are
  byte-identical.

## Security baseline (2026-12-18)

Owner approved minimal lock fixes with the frozen stack unchanged:
backend dev lock `filelock==4.6.2` + `opentelemetry-api==1.45.2`
(matches prod; uv 0.14.0 compile preserving all other pins), frontend
`dompurify==3.5.1`, `vite==8.4.4`, plus non-force `npm audit fix`
(`cross-spawn==7.1.2`, `@eslint/config-array==0.23.7`, nested
`minimatch==11.0.18`). Remaining 2 moderate `minimatch` findings via
pinned ESLint 10.13.0 are documented; `npm audit --audit-level=high`
passes. Verified locally with live PG18.6/Redis: backend **220 passed**
(`-W error`), ruff/format/mypy clean, `pip-audit --strict` clean;
frontend `npm ci`, typecheck, lint, format check, **19 tests**, build,
and audit pass. See `docs/changelog/2026-12-18-security-baseline.md`.

## CI housekeeping (2026-11-04)

Owner approved removing the unused `docker` ecosystem from
`.github/dependabot.yml` (added in `9d645e3`). No Dockerfile or
Kubernetes manifest exists, so scheduled Dependabot Updates runs failed
with `dependency_file_not_found`. The change is config-only; see
`docs/changelog/2026-11-04-dependabot-cleanup.md`. Pushed as `5d6e4da`;
CI ×3 green (lint `41756639817`, security `41756639699`, packaging
`41756639708`); `main` fast-forwarded to the final closeout commit.

## Earlier tranche (2026-11-04): server move/first-run + built-in TLS 0040

Owner rulings Q-SM-A…E and Q-SM-G…M were accepted as recommended;
revised Q-SM-F (F-A1…F-L1) and ownership ruling O1 were accepted. The
binding record is `docs/decisions/0040-server-move-first-run.md`.

- **First run:** `scriptorium-admin setup` is a read-only preflight;
  `migrate` is explicit and PG18-only; `user create/list` provides the
  first account with a TTY prompt or `--password-stdin`, 12–1024
  characters, Argon2id, and no open registration.
- **Move:** CLI `backup export`/`restore` share the 0039 core; restore
  requires an existing importer, refuses a non-empty target unless
  `--force`, and uses strict public names (a live name or another owner's
  tombstone fails before writes). The API owner restore keeps 0039
  auto-suffix. `verify` is a read-only post-move gate for DB/head,
  names/pointers, artifacts/manifests/jail, media hashes, config, and TLS.
- **Config parity:** `backend/app/config.py` is the one loader for
  `/etc/scriptorium/config.env`; no shell evaluation, malformed lines
  fail loud, and a real environment variable (including empty) wins.
  Existing env readers were migrated.
- **TLS:** `backend/app/tls/` implements native HTTPS termination,
  local CA/leaf generation, SAN detection/normalization, import
  validation, renewal, history/rollback/prune, HSTS, a hardened
  ECDHE+AEAD context, and the HTTP→HTTPS `308` redirect. The web unit
  uses `TlsUvicornWorker` on 443; the redirect unit serves port 80.
  Proxy headers are disabled; `X-Forwarded-For` remains untrusted.
- **Ownership/packaging:** `postinst` creates the group/user/dirs,
  seeds config once, applies `scriptorium:scriptorium` recursively,
  forces `ca.key` back to `root:root 0600`, and enables the renewal
  timer. Units are sandboxed with read-only `/opt` and `/etc`;
  privileged binds use `CAP_NET_BIND_SERVICE`.
- **Dependencies:** added `cryptography==50.0.2` and
  `uvicorn-worker==0.4.0`, regenerated both backend locks, and added a
  local mypy stub for `uvicorn_worker` (no `py.typed`).
- **Tests:** new `test_config.py`, `test_tls.py`, `test_tls_redirect.py`,
  `test_cli.py`, and TLS packaging assertions. Local gates: backend
  **169 passed, 51 skipped** (`-W error`; live PG18/Redis unavailable),
  ruff/format/mypy clean; packaging **12 passed**; frontend
  typecheck/lint/format/19 Vitest/build/audit pass; docs validator
  passes; `pip-audit --strict` clean. Live CLI/backup tests run in CI.
- **Docs:** decision 0040, approved plan, `operations/tls.md`,
  `operations/server-move.md`, rewritten `operations/install.md`,
  architecture/threat/compatibility/onboarding/structure/roadmap/docs
  index/changelog, and new `docs/history/` (project history +
  environment-migration handoff).
- **Fixed during the gate:** `test_config.py` used
  `get_setting("SECRET_KEY")`, which was bypassed by the dummy
  `SECRET_KEY` set at import time in `test_auth_api.py`; the test now
  exercises `load_config()` directly. The first CI run then found a
  second isolation defect: live CLI tests mutated `os.environ` directly
  and CI's ambient `DATABASE_URL` leaked into config tests. CLI tests now
  use `monkeypatch.setenv`, and config tests clear the specific ambient
  keys they assert.
- **Closeout:** implementation `f7f6d06` was pushed to `dev`; the first
  CI run was red on the isolation defect above, fixed in `09850d6`. All
  three workflows are green on `09850d6`, and `main` is fast-forwarded to
  the final `dev` closeout commit so both branches are byte-identical.
  The live CI run is the coverage for the CLI/backup tests that skip in
  this local environment.
- **Known limits:** local live PG18/Redis is unavailable here (Docker
  socket denied), so live tests are CI-only; TypeScript ESLint remains
  blocked by `typescript-eslint`'s TS <6.1 peer range (`tsc --noEmit`
  is the type gate); no ACME, reverse proxy, HSTS preload, or automatic
  renewal of imported certificates; page aliases, M5, distribution, and
  SEO remain later phases.

## Previous tranche (2026-11-01): backup/restore 0039

Owner rulings A1/B3/C1/D1/E1 implemented; docs/brain closeout complete.
The first CI run found a build defect in the live round-trip test; fixed
in `55276ff` and CI ×3 green. Tranche pushed as `31ac99d` + `55276ff`.

- **Backend:** `app/backup/` (`manifest`, `archive`, `snapshot`, `export`,
  `restore`, `execute`, `tokens`), `app/routers/backups.py`, shared
  `app/serving/names.py`, migration `0010backup` (`public_names.owner_id`,
  `backup_jobs`). Editorial export streams a ZIP/`.tar.gz` with
  `X-Backup-SHA256`/`X-Backup-Size`; Full export is a `202` job. Restore
  validates the manifest, rows, FKs, cycles, payload inventory, hashes,
  and sizes before any DB write; it creates a fresh Athenaeum, maps every
  row to fresh UUIDs, preserves build numbers/pointers, rewrites media
  URLs, nulls unmatched identities, reclaims free/same-user-tombstoned
  public names, and stages/cleans files on failure. Full downloads use a
  single-use 15-minute HMAC token; archives are deleted after send/expiry.
- **Worker:** `app/worker/celery.py` (`-A app.worker` discovery),
  `include=["app.worker.tasks"]`, and `@shared_task` names for build +
  backup export/restore. Fixed three latent production-only defects (app
  resolution, task registration, build dispatch in `celery` mode);
  dispatch failure marks the job/build failed and returns `503`.
- **Frontend:** `BackupPanel` on the Athenaeum page (Editorial/Full,
  ZIP/`.tar.gz`, streamed download, Full job polling + single-use download,
  restore upload/job/result/warnings, cache invalidation), shared
  `authorizedFetch`, `lib/download.ts`, client tests.
- **Packaging:** `SC_BACKUP_DISPATCH`, `SC_BACKUP_ROOT`, commented
  `SC_BACKUP_*` overrides; `postinst` creates `backups/`.
- **Gates:** backend `141 passed, 48 skipped` locally; archive suite 23
  passed; live-DB backup suite runs in CI against PG18/Redis; ruff/format/
  mypy clean. Frontend typecheck, lint, format check, 19 Vitest tests,
  production build, and high-severity audit pass.
- **CI-discovered media-build fix:** the live round-trip's first build
  failed because `runner._materialize` required a `_static/media/` prefix
  while content stores canonical `/_static/media/...` URLs. Staging now
  strips the leading slash (Sphinx resolves `/` against the source dir)
  and still rejects traversal/backslash paths; tests cover canonical
  staging and a full offline Sphinx build with media. Fixed in `55276ff`.
- **Docs:** decision 0039 implementation note, changelog
  `2026-11-01-backup-restore.md`, API/data-model/overview/operations/
  security/celery, brain.
- **Known limits:** local live PG18/Redis unavailable (Docker socket
  denied), so the new live tests only run in CI. TypeScript ESLint remains
  blocked by typescript-eslint's TS `<6.1` peer range; `tsc --noEmit` is
  the type gate.
- **Next:** owner rulings on Q-SM-A…M, then implement the server-move/
  first-run phase; then page aliases, M5, and the SEO plan.

## Previous tranche (2026-10-31): editor/content completion 0038

Implemented and **pushed (`476dfff`)**; CI ×3 green. The live-PG18 run
completed 159 tests with no skips, covering media/history and migration
`0009media`.

- **Backend:** `GET /auth/me`; history detail + restore endpoints
  (`document_restored` audit, new version appended, media re-validated);
  `media_assets` (migration `0009media`), raw-body upload with magic-byte
  sniffing + 10 MiB streaming cap + atomic write, member-scoped list and
  authenticated content read; document saves reject external/foreign image
  refs; builds copy referenced media into `_static/media`; RST/MyST image
  round-trip.
- **Frontend:** first real app — Vite/React shell, memory-only token +
  refresh-cookie bootstrap, login/dashboard/Athenaeum/editor pages, lazy
  route chunks, TipTap surface, tree CRUD, history restore, source
  preview, single-file import, conflict reload/overwrite, unsaved-change
  warning, canonical media URL ↔ blob mapping.
- **Gates:** backend `115 passed, 44 skipped` locally, ruff/format/mypy
  clean; CI backend `159 passed` with no skips. Frontend typecheck, lint,
  format check, 16 Vitest tests, build, and high-severity audit gate pass.
  CI frontend job now runs typecheck, test, and build.
- **Docs:** decision 0038, changelog, API/data-model/conversion/frontend/
  overview/security/roadmap, brain.
- **Known limits:** live PG18/Redis unavailable locally (Docker socket
  denied), so media/history/migration tests only run in CI. TypeScript
  ESLint remains blocked by typescript-eslint's TS `<6.1` peer range;
  `tsc --noEmit` is the type gate.
- **Next:** backup/restore was the next phase and is now implemented
  (0039, this tranche). Server move/first-run provisioning, page aliases,
  M5, and the SEO plan remain later.

## Previous tranche (2026-10-30): technical-stack upgrade 0037

Owner-approved upgrade is implemented and pushed; no product behavior,
schema, URL, or SEO change.

- **Python 3.14.10 bundled** via python-build-standalone release
  `20261026` (x86_64 + aarch64 SHA-256 pins). `fetch-python.sh` extracts
  the runtime; `build-app-venv.sh` builds the runtime-only app venv from
  `backend/requirements.prod.lock`; `build-venv.sh` builds the engine-only
  venv from `packaging/build-requirements.lock`; `relocate-venv.sh`
  rewrites shebangs/pyvenv.cfg to the installed paths. The target host
  never runs pip.
- **Redis 8.10.2 bundled** via `build-redis.sh` (source SHA-256 pinned,
  core `redis-server` + `redis-cli`). New `scriptorium-redis.service`
  (`Type=notify`, `scriptorium` user, localhost, AOF); web/worker units
  require it. `nfpm.yaml` packages both runtimes + app/build venvs and
  drops distro `python3.12`/`redis` dependencies. `postinst` seeds
  `/etc/scriptorium/redis.conf` and verifies every runtime.
- **Backend pins:** FastAPI 0.162.0, Starlette 1.10.0, Pydantic 2.14.1,
  Uvicorn 0.54.0, Gunicorn 26.2.0, SQLAlchemy 2.1.6, Alembic 1.20.1,
  asyncpg 0.32.0, Celery 5.6.3, redis-py 6.4.0, Sphinx 9.2.0, MyST 5.1.0;
  docutils remains 0.22.4. Ruff 0.17.3 findings were fixed (FastAPI
  dependencies converted to `Annotated[...]`; no blanket B008 ignore).
- **Frontend pins:** Node 26.13.0 LTS / npm 11.20.0, React 19.3.1,
  TypeScript 7.0.2, TipTap 3.32.1, React Router 8.5.1, TanStack Query
  5.105.0, RHF 7.91.0, Zod 4.6.7, Radix latest, Vite 8.3.5, Vitest
  5.0.5, ESLint 10.13.0, Prettier 3.9.10, Playwright 1.64.1, Testing
  Library 16.3.3, axe-core 4.14.0. Support matrix:
  `docs/technology/frontend.md`.
- **Gates:** backend `114 passed, 40 skipped`; ruff/format/mypy clean;
  `pip-audit` clean; frontend `npm ci` + lint + format check + audit
  clean (0 vulnerabilities). docutils-0.23 probe: 59 passed with Sphinx
  9.2.0; pin stays. Known scoped exception: typescript-eslint 8.72.1
  excludes TS 7, so ESLint covers JS/config only and `tsc --noEmit` is
  the type gate.
- **Package validation:** nfpm 2.48.0 built a 117 MB `.deb` from the
  bundled runtimes; extraction verified Python 3.14.10, app imports,
  build-engine imports, Redis 8.10.2, and `scriptorium-admin --help`.
  The runtime and both venvs ship without pip/bytecode.
- **Closeout:** pushed as `9d645e3`; lint-type-test, packaging, and
  security workflows all green.
- **Still pending:** M5 signed package pipeline (lintian/rpmlint,
  SBOM/provenance, clean-install matrix); SEO phase; distribution.

## Previous tranche (2026-10-28): URL durability 0036

Implemented the owner-approved A1/B1/C1/D1/E1/F1 URL-durability phase
and kept URL-scheme Option 1 (`/a/{public_slug}/`, `/latest/`,
`/stable/`, `/b/{n}/`; `/a/` retained; numbered builds public).

- Migration `0008urldurability` creates `public_names` (`slug` PK,
  nullable `athenaeum_id` FK `SET NULL`, `is_current`, timestamps,
  partial unique current index) and backfills every existing
  `athenaeums.public_slug` as current.
- Owner-only `PATCH /api/v1/athenaeums/{id}/public-slug` validates
  `[a-z0-9-]+`/160/reserved words (`422`), rejects another site's
  current/alias/tombstone (`409`), allows reversion to the site's own
  retired name, retires the old row as a permanent alias, updates the
  canonical column atomically, audits `athenaeum_public_slug_changed`,
  and never rebuilds artifacts.
- Create/delete hooks populate/retire registry rows; deletion leaves
  permanent tombstones. Names are never reused.
- `site.py` resolves current names and aliases, authorizes the current
  site first, then `308`s to the canonical name with suffix/query
  preserved and aliases flattened. Public alias `no-cache`; private
  alias `private, no-store`, `Vary: Cookie`, `X-Robots-Tag`.
- `GET /athenaeums/{id}/publication` now exposes
  `public_aliases: [{slug, retired_at}]`.
- Tests: live rename/private-auth/owner/member/outsider/public headers/
  root-channel-numbered-asset suffix/query/flatten/reversion/no-op/
  reserved/invalid/foreign/collision/tombstone/non-reuse/audit;
  migration backfill + round-trip. Local fresh PG16 suite
  **149 passed / 1 deselected** with Redis for auth and Redis-backed
  ratelimit tests (PG18 version test excluded locally); ruff/format/mypy/
  compileall clean. Headless Chrome followed an alias `308` to the
  canonical page and loaded its assets.
- Docs: decision 0036, 0035/0021/0026 amendments, architecture/API/
  data-model/security/overview/codebase-map, changelog, brain.
- Pushed as `be5af83`; all three CI workflows green.

## Was doing
M4-C3.5 **baseline committed and pushed**: the owner-approved preview #5
artifact is `b15446f` (`feat(m4-c3.5): complete theme feedback passes
0029-0032`, 35 files, +3968/−275). All three CI workflows are green
(lint-type-test, security, packaging). The owner then approved the
artifact and requested three fourth-feedback fixes plus Standing Rule 8:
panel placeholder only → "Search"; code-block language label (root cause:
the lexer class is on the outer `highlight-*` wrapper, but the script
matched the inner `highlight` block); pager Next must stay inside the
article column, not cross the On-This-Page rail. Rule 8 is approved as
written and committed as `cbe2b22`; the 0034 fixes are implemented.
Preview #6 was approved, but the owner found a one-frame expanded-panel
flash on pager navigation while collapsed. Root cause: the stored state
was applied at the end of `<body>`, after first paint. A tiny inline
`<head>` script now marks `<html>` with `sd-panel-pending-off` before the
shell exists; CSS paints the collapsed grid/sidebar/expand state, then
the body script swaps in `.sd-panel-off` and removes the marker. Preview
#7 is browser-verified, 0034 is pushed as `2680738`, and all three CI
workflows are green. M4-C4 packaging/probe/report is complete:
isolated build venv + 27-pin engine lock, config example
and queue/build keys, both units `Requires=redis`/`After=redis`,
postinst artifacts/config seed/build-venv check, manual docutils-0.23
probe (58 passed; pin stays 0.22.4), M4 report, and packaging
regressions (suite 87 passed / 36 skipped). Pushed as `1add6c8`; all
three CI workflows are green. M4 implementation is complete.

M4-C3.5 **0032 third feedback batch (now committed in `b15446f`):** the
search is one first-party mechanism on both surfaces — engine
`searchindex.js` as candidate pre-filter only,
on-demand sectioning of up to 10 cached folios, phrase-first ranking
(whole typed sentence +1000), all typed words highlighted (stopwords
included), last-token prefix, OR-union candidates, 8 groups × 6 rows,
progressive render; `search.html` is a first-party takeover (`?q=`,
no-JS notice, `searchtools.js` unloaded) sharing the `.sd-res-*` rows;
the dialog is centred with internal scroll and a Tabler x close; the
panel clear is clear-only; content headings are 800; inline code is
`#D8E7DD`; collapse sits beside the search field and expand is the
top-bar far-left control (chrome ink); the scrollspy includes the
page-title entry and activates the final heading at the bottom; the
island is `{"books": …}`. The theme-build test crawls every internal
link (missing/directory/escape fails). **Staging finding fixed:**
`export_rst`/`export_myst` gained `base_level=0`; sourcegen passes 1
because it prepends the page title, so authored h2 bodies are legal
while standalone exports stay fail-loud. Suite **80 passed / 36
skipped** (`-W error`), ruff + `mypy --strict` clean; preview #5
rebuilt and served on `0.0.0.0:8321`; headless Chrome verified search,
dialog geometry, clear, toggles, and scrollspy.

M4-C3.5 **0031 second feedback batch complete (staged on the unpushed
0029 + 0030 work)**: all ten owner rulings applied — fluid reading
width (the `--sd-col-wide` cap deleted everywhere), RTD-style search
dialog on every page (panel field + `Ctrl+K`; engine index via shim;
hits grouped by folio with matched heading + highlighted snippet rows
and a grimoire chip on each row's bottom; ↑/↓/Enter/Esc bar; engine
`search.html` untouched as fallback — superseded by 0032), icy-green
inline-code +
download chips (AA tip family; download glyph CSS-mask), weight-700
headings, wine/plum danger + skull (error keeps vermilion), panel
rows → first content-bearing folio with `:hidden:` staged toctrees +
`"container": True`, sticky collapsible panel (persisted, top-bar
toggle, two `layout-sidebar` glyphs), scrollspy rewrite
(last-heading-above-offset; IntersectionObserver removed), copy→check
icon swap. **CI finding fixed in passing:** engine 9.1's
`pathto(docname, 1)` is RESOURCE mode — sidebar links were
suffix-less; now `pathto(docname)` (document form), pinned by tests.
At that point the suite was **78 passed / 36 skipped** (`-W error`),
ruff + `mypy --strict` clean. Records:
`docs/decisions/0031-theme-second-feedback.md` +
DECISIONS-INDEX + 0029 amendment pointer + sphinx.md contract block +
changelog `2026-10-23-m4-theme-second-feedback.md` + OPEN-QUESTIONS
Q-EDITOR-1 (editor language-suggestion combobox — recommendation
parked, not approved). Fixture rebuild: inspection library + a fourth
staging rung + console block, rebuilt and SERVING on `0.0.0.0:8321`
(14 pages; `lang 200`, deeper page reachable). Earlier (0029):
link-icon anchors at every heading level (¶ hidden; Tabler kept), search-hit decoration (grimoire
chip + heading chain — trimmed of the page-title dup per 0031,
same-origin; themed highlight is engine-native), code-block header
bars (language badge + persistent copy — fixed the copy bug: the
button was wired onto a detached wrapper and never inserted), ruled
green Previous/Next pager (hover lift + active press, AA pair
preserved), footer bar removed (Index centered under the sidebar
search form; per-page credit "© Copyright
by <librarian>. Last updated on <date>." / "Compiled by Scriptorium."
via `html_last_updated_fmt` + `site_credit` from `users.display`),
wide-left reading layout + sticky On-This-Page rail (`{{ toc }}` +
scrollspy, hides <1200px). Records 0029/0030 + 0028 pointer amended;
sphinx.md + changelogs + brain synced. The entire C3.5 stack (0029–
0034) was committed/pushed as `b15446f` … `2680738` after owner
approval; M4-C4 is pushed as `1add6c8` with CI green ×3.

## Next steps (in order)
1. **Editorial-panel review:** all owner-approved editorial batches
   through 0056 plus security update 0048 are implemented and closed
   out; no batch beyond 0056 is currently approved. M5 remains paused
   until the owner explicitly resumes it.
2. **M5 (when resumed):** signed package pipeline (lintian/rpmlint,
   SBOM/provenance, clean-install matrix) and fold the first-run/TLS
   runbooks into the admin guide per 0042 + `docs/roadmap/m5-packaging-plan.md`.
3. **Dedicated SEO phase:** owner requested a structured, detailed plan
   in its own phase; every SEO feature/attribute must be user-controllable
   per Athenaeum in the editorial panel. Do not implement before the
   plan and owner rulings.
4. **Distribution phase:** present Q-DIST-A…D (credentials, delivery
   semantics, target roster, React shell) and wait; do not implement
   before owner approval.
5. **Junk-sweep before every gate:** re-read written files; grep the
   standing junk markers before committing.

## Gotchas (carried)
- **List CSS (0054/0055/0056):** every `li` in both families is a
  two-column grid (`max-content minmax(0, 1fr)`, gap
  `--sd-list-marker-gap`), so ordered `li` keeps explicit
  `counter-increment: list-item` (display grid suppresses automatic
  counters). Keep list roots `padding-left: 0`, nested
  `li > :is(ul, ol)` indent `32px`/`var(--sd-s6)`, the in-flow
  left-aligned `::before` column 1 / row 1 marker cell, direct children
  column 2 `min-width: 0`, bullet mask first-line `margin-top` and
  underline `left: 0`, and the shared `li > p` 4px plus
  `li:last-child > :last-child` margin reset in `.tiptap`/`.sd-article`
  lockstep. Bullet masks are first-party data-URI SVG variables shared
  with gallery previews; the existing CSP `img-src 'self' data:` covers
  them.
- **Editor tree DnD/keyboard (0044):** dnd-kit pins are exactly
  `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`,
  `@dnd-kit/utilities@3.2.2` (MIT). Any chapter/folio can contain
  children; block the dragged node and descendants as drop targets.
  Pointer drag uses grip handles (only when `canEdit`), `DragOverlay`,
  three drop zones per row, root-end drop area, and expanded 40px rows
  while `.tree-panel.is-dragging`. Keyboard mode is custom (dnd-kit's
  keyboard sensor is not registered): Space/Enter grabs, Up/Down selects
  visible targets, Left/Right selects before/inside/after, Enter/Space
  drops, Escape/Tab cancels, focus returns to the handle, live region
  announces target/placement. Moves must compute destination siblings
  excluding the dragged subtree, send one `PATCH` with `parent_id` and
  1-based `position`, skip no-ops, update cache optimistically with
  rollback/error banner, and invalidate `["tree", grimoireId]`; overlapping
  moves are disabled while pending.
- **Editorial vocabulary (0044):** UI says Athenaeum (not library),
  Grimoire (not book), chapter/folio; `"Librarian"` wording and internal
  CSS/API/type identifiers (e.g. `library-*`, `book`) stay unchanged.
  Tree heading `"Contents"`; back control is icon-only `.back-link`
  (`aria-label`/`title` `"Back to athenaeum"`) to `/a/{athenaeum_id}`.
  Copy is kind-aware in tree dialogs/delete confirmation/editor loading.
- **Editor typography/toolbar (0043/0044/0045):** inline code is
  `IconCode`, code block is `IconCodeblock`; toolbar order is icon-only
  `"Heading level"` Radix dropdown (H1–H6 only), standalone `Paragraph`
  (Pilcrow) button with `aria-pressed`, then icon-only `Admonition`
  dropdown; keep StarterKit heading levels 1–6. Fonts in
  `frontend/public/fonts/` must stay byte-identical to the published
  theme copies (no CDN); `.tiptap` mirrors `.sd-article` content tokens,
  not the published shell. Tests need jsdom Range layout polyfills for
  ProseMirror focus restoration.
- **Admonitions/callouts (0045):** published `scriptorium.css` is
  authoritative for the 11-kind palette/structure (including current
  danger wine/plum/skull over 0028's stale table); `typography.test.ts`
  parses both stylesheets. Typed kinds must omit title; generic title is
  trimmed single-line non-empty plain text; headings inside callouts are
  rejected; empty callouts drop; nested callouts allowed. Conversion
  error type lives in `app.conversion.tiptap` and all callers import it
  from there. Import disables file insertion/raw, rejects `{eval-rst}`,
  fails on docutils `level >= 2`, and scopes directive registry
  overrides. Version-change/collapsible admonitions are excluded.
- **Paragraph formatting (0050, refined by 0051; toolbar/menu
  corrections 0052; UI feedback corrections 0053):** eight attrs only on
  `paragraph`/`heading` with exact grids/ranges (`0.25` rem for
  indent/space/lineHeightAtLeast/lineHeightExact; `0.05` for `lineHeight`);
  `lineHeight`, `lineHeightAtLeast`, and `lineHeightExact` are mutually
  exclusive (conflicts fail loudly); null/absent omitted, zero
  indentation/text-indent omitted, explicit zero spacing and
  `lineHeight: 1` retained; wrong node types or invalid values raise
  `ConversionError`/`422` (editor preserves invalid values for server
  rejection). RST/MyST use one combined deterministic `rst-class`
  directive (alignment → indentStart → indentEnd → textIndent →
  spaceBefore → spaceAfter → lineHeight → lineHeightAtLeast →
  lineHeightExact) and never inline `style`; section heading classes
  apply heading-only. All 187 static classes (`p` decimal, `h` negative
  text indent) must stay in parity across backend `FORMAT_CLASS_TABLE`,
  published `scriptorium.css`, frontend `PARAGRAPH_FORMAT_CLASS_TABLE`,
  editor `styles.css`, and `typography.test.ts`. Explicit spacing
  deliberately zeroes the base margin and uses block padding (so adjacent
  explicit values add and explicit 0 clears the side); unset sides keep
  theme margins/defaults (1.65 body / 1.25 headings). Indentation uses
  logical inline margins; `textIndent` on line blocks targets
  `.line-block > .line:first-child`. `Exactly` renders rem line-height;
  `At least` uses documented `max(<value>rem, 1.2em)`. Toolbar order is
  Decrease paragraph indent → Increase paragraph indent → Special indent
  dropdown (official `IconMenuDeep` at 18px,
  `.tabler-icon-menu-deep`; `None`/`First Line`/`Hanging`; flips sign
  preserving per-block valid magnitude, default 0.5rem; active styling
  matches other active controls and uniform selection state) → Line and
  paragraph spacing dropdown; no standalone dialog button (dialog via
  `Line Spacing Options…`). All four toolbar dropdowns (`Heading level`,
  `Admonition`, `Special indent`, `Line and paragraph spacing`) are
  non-modal (no body scroll lock/`pointer-events: none`; page wheel/
  touchpad scrolling works while open; outside click closes retaining
  clicked-target focus; Escape/item selection/trigger close restore editor
  focus); Special Indent menu surface matches the spacing menu (0052).
  Paragraph dialog (0053) uses `DialogField` explicit label/control ids
  and fixed `.paragraph-dialog-message` slots (one line desktop, two
  lines ≤720px) with `aria-describedby`, approved persistent hints
  switching on error to exact existing validation messages as
  `role="alert"` without moving fields, ~720px width/two columns desktop/
  one narrow, and symmetric `1rem` section-divider spacing. Contents
  panel (0053) uses fixed `.tree-head` + scrollable `.tree-body`, collapse
  control in header, floating expand overlay in `.editor-viewport` before
  `.editor-scroll` (loading/empty/document-error states included), grid
  transition `0.22s ease` with delayed visibility, focus handoff, and
  editor-scoped `localStorage` key `scriptorium-editor-panel-open`
  (`"open"`/`"closed"`, fail-open); ≤760px keeps stacked panel expanded
  with toggles hidden; History drawer unchanged. Dynamic
  Add/Remove Space Before/After labels show Remove only when every
  selected block has explicit positive spacing on that side; Add sets
  1rem, Remove sets explicit 0. Dialog: blank spacing = theme/explicit 0
  retained, mixed shows `Mixed`, only edited fields apply, First line/
  Hanging + blank `By` → 0.5 rem, Special does not change `Before text`,
  Word-style line modes enable `At` for At least/Exactly/Multiple
  (defaults 1.5rem/1.5rem/1) and preserve `At` across At least↔Exactly,
  conflicting line attrs show Mixed and resolve on mode choice, Reset
  leaves alignment alone, OK atomic, Cancel/Escape discard, inline
  validation disables OK, focus restores. Formatting controls hide
  read-only while static classes still render. No same-style checkbox,
  pagination, print/PDF; defaults are living owner-governed values
  (0051) preserving existing metrics when attrs are absent.
- **Live code-block highlighting (0049):** authenticated no-DB `POST
  /api/v1/highlight` tokenizes with direct exact pinned Pygments 2.21.0 +
  `ScriptoriumStyle` and returns inert JSON `{text, class}` segments only
  (canonical 41-language allowlist, 100,000-character cap, `422` rejects,
  no HTML/detection). The editor plugin (`codeHighlight.ts`) debounces
  120 ms, ignores stale/out-of-order responses, validates response
  language/text/CSS class tokens, falls back to plain text on
  failure/mismatch/oversize, makes no request for Code/empty/oversize, and
  dispatches meta-only decoration transactions so canonical plain-text
  TipTap JSON, selection/copy/undo-redo/dirty/save stay unaffected; timers
  and sessions are cancelled on block change/removal/destroy. All 56
  published Pygments token selectors mirror under `.tiptap .sd-cb` with
  palette/declaration parity tests. Published artifacts stay fully static;
  Pygments 2.21.0 is a direct exact backend dependency (already in locks).
- **Text alignment (0047, refined by 0051):** canonical `textAlign` only
  on `paragraph`/`heading` (`left|center|right|justify`, `left` omitted;
  `left` clears the attr); exporters recursively validate the raw tree.
  RST/MyST use `rst-class` alignment directives (`sd-align-*`) only —
  MyST fenced `{rst-class}`, never `{class}`; left is never emitted;
  import normalizes `sd-align-left` to default, fails loudly on
  conflicting/unknown paragraph/heading classes, and maps
  section/document/subtitle heading container classes to the heading
  child only. Alignment actions apply to all selected nested blocks in
  one undoable transaction via `selectedBlocks.ts`; toolbar active state
  is uniform-only and none active for mixed selections. Published CSS
  uses heading-child-only `section.sd-align-* > :is(h1..h6)`; editor CSS
  mirrors `.tiptap .sd-align-*`. TipTap `focus()` restores focus on the
  next animation frame, so tests must await editor focus before keyboard
  shortcuts.
- **Page aliases (0041):** alias paths are docnames with at least two
  slug segments (`[a-z0-9-]+`); only a leaf `index` becomes `index-p`
  while ancestor `index` stays raw, and the grimoire master is
  `{book}/index`. `latest`/`stable` real files/directories always beat
  aliases; numbered `/b/{n}/` never consult aliases. Alias upsert on
  `(athenaeum_id, path)` retargets freed paths when a replacement page
  moves; deletion cascades (no page tombstones); cross-Athenaeum moves
  drop old-site aliases and create none on the target. Backup
  `page_aliases` is optional-additive (both data and count present or
  both absent; old archives restore empty). There is no manual alias
  API/UI. Do not add alias handling to numbered serving or relax the
  same-artifact target existence check.
- **Shared config loader (0040):** `app/config.py` does no shell
  evaluation. A present-but-empty environment variable wins over the
  file (so `SECRET_KEY=` fails loud). Malformed `KEY=VALUE` lines raise
  `ConfigError`; do not add `source`/expansion semantics. Tests must
  call `load_config()` when asserting parse failures, because test
  modules set a dummy `SECRET_KEY` at import time.
- **TLS CA key:** the local CA private key is `root:root 0600` and the
  service cannot read it. `tls generate` needs root only for the default
  `/etc/scriptorium/tls`; tests use a non-default `SC_TLS_ROOT`
  unprivileged. `postinst` applies `scriptorium:scriptorium` then forces
  `ca.key` back to root.
- **TLS worker:** `TlsUvicornWorker` requires Gunicorn `--certfile` and
  `--keyfile` and refuses to run without them. It installs the hardened
  `ssl_context_factory` after the base Uvicorn config is created; keep
  proxy headers disabled (`--no-proxy-headers`). Do not add a plaintext
  app listener.
- **Redirect safety:** the port-80 app honors `Host` only when it
  matches an active certificate SAN; otherwise `SC_TLS_REDIRECT_HOST`, a
  certificate SAN, or `400`. Never reflect an arbitrary Host.
- **Strict move names:** CLI restore (`strict_names=True`) fails on a
  live name or another owner's tombstone; free/same-user-tombstoned
  names are claimable. `--force` bypasses only the empty-target guard.
  The API restore keeps 0039 auto-suffix — do not conflate the paths.
- **TLS versions:** version IDs include UTC microseconds + 8 hex chars;
  history ordering is deterministic. Prune protects the active version
  even if it is older than the newest `--keep`.
- **CLI privilege:** `scriptorium-admin` refuses any account other than
  root or `scriptorium`. `setup`/`verify` are read-only; `migrate` is
  explicit; `postinst` never migrates or issues certificates.
- **Live CLI tests:** `test_cli.py` live cases skip without
  `DATABASE_URL`; they run in CI against PG18/Redis. Do not claim a local
  skip is coverage.
- **Mypy/uvicorn-worker:** the package has no `py.typed`; the local stub
  in `backend/typings/` plus `mypy_path = "typings"` is the approved
  mechanism. Do not add a broad missing-imports ignore.
- **Sphinx 9.2 theme:** `theme.conf` MUST carry `inherit = none`
  explicitly (absence → `ThemeError`); with a parentless theme the
  builder only reaches YOUR staged theme statics — engine basic-theme
  statics are unreachable, so `.jinja` static templates must be
  vendored to be rendered (silent 404s otherwise, `-W` can't see
  runtime asset misses). `html_context` must be a DICT
  (list → config-validation warning → error under `-W`).
  `searchindex.js` lands at output ROOT (not `_static`) — reference it
  project-relative (`pathto('searchindex.js', 1)`).
- **Test interpreter = build python** in the offline-but-real runner
  test (same venv): vendored-byte assertions compare against the same
  engine distribution the build used; in production `SC_BUILD_PYTHON`
  points at the isolated build venv and vendoring follows it
  (`_sphinx_static_dir` subprocess probe).
- Migrate head `0011pagealiases`; verify migration SQL against older
  definitions before push (C1 lesson). `ck_nodes_kind` is dropped before
  the kind UPDATE runs (values outside the CHECK are otherwise illegal).
  Downgrade re-adds `user_id` as a trailing column — harmless, but
  backed by backfill SQL; roundtrip is CI-tested.
- conftest migrates to head ONCE (DATABASE_URL set); one loop per test —
  always end test coroutines with `await app_teardown()`.
- `Membership` rows cascade with grimoires: after delete, member requests
  become 404 again (covered by tests).
- Explicit-NULL pattern: use `model_fields_set` when a PATCH field must
  distinguish omission vs null (grimoire category_id; athenaeum move uses
  presence + null→422 instead).
- starlette.testclient warns → httpx.ASGITransport; ratelimit tests flush
  the CI Redis DB (conftest REDIS_TEST_URL).
- Categories/grimoire category checks are athenaeum-scoped now: a category
  of another (even own) athenaeum → 404.
- Keep per-step work small; write files one at a time (past derailments).
- **Jinja island gotcha (0029):** `{{ x or {}|tojson }}` binds OR first —
  the dict leaks as a Python repr (single quotes), not JSON; set the
  value first (`{% set sd_map = … %}`). The engine's Jinja also renders
  the island with alphabetically sorted keys — assert order-independently.
  The 0032 contract is `{"books": {slug: {label, title}}}`; the script
  normalizes the legacy raw map.
- **Staging heading context (0032):** `export_rst`/`export_myst` default
  `base_level=0` for standalone exports; `sourcegen._page_body` passes
  `base_level=1` because it prepends the page title at h1. Do not relax
  the standalone default — a body h3 directly under the generated title
  must still fail loud.
- **Search (0032):** `searchindex.js` is only the candidate pre-filter;
  `language_data.js` must load once (it declares `const stopwords`);
  `searchtools.js` is vendored but no page loads it. Full search needs
  JavaScript; `file://` degrades snippets to links.
- **Headless Chrome scroll tests:** with `scroll-behavior: smooth`
  (no-preference) `scrollTo` does not update under virtual time; use
  `--force-prefers-reduced-motion`, and dispatch a synthetic `scroll`
  event because programmatic scroll does not emit one in this harness.
  The spy itself measures directly on scroll (no rAF).
- **Link integrity (0032):** the theme-build test resolves every
  artifact-local `href`/`src` to a FILE; a directory target is a failure
  (the old dev-server directory-listing symptom). `pathto(docname, 1)`
  is resource mode in 9.1 — use `pathto(docname)` for document links.
- 0006: `ck_builds_site` (exactly one of grimoire_id / athenaeum_id);
  `Build` has a two-era key pattern — new code writes Athenaeum-keyed
  rows; `uq_builds_athenaeum_number` needs explicit max(build_number)+1
  per Athenaeum at trigger time (C3 will need `SELECT … FOR UPDATE`-style
  care, or serialize per library).
- Serving: a build is publishable/servable only if `status='ok'` AND its
  artifact has a valid `manifest.json`; the manifest is the CSP hash
  source. The theme must never reintroduce inline `style=`/event
  handlers/`<style>` blocks (build fails). `artifact_dir` checks both the
  artifact path and resolved `html/` against `SC_ARTIFACT_ROOT`; keep
  that jail when adding export/serving paths. Numbered URLs require
  `published_at`; unpublish clears pointers only. Private serving uses
  the `/a` access cookie; API routes keep bearer. Public numbered builds
  are immutable-cached (privacy caveat in 0035).
- **URL durability (0036):** `public_names` is the single global
  namespace; canonical, alias, and tombstone rows all occupy it, so never
  check only `athenaeums.public_slug`. Create/rename/delete take the
  transaction-scoped `SDNS` advisory lock; the slug PK/partial unique
  index is still the hard guard. Aliases authorize the **current**
  Athenaeum before `308`; tombstones (`athenaeum_id NULL`) are `404`.
  Reversion to the site's own retired alias is allowed; another site's
  alias/tombstone is `409`. No rebuild on rename: old artifacts keep
  build-time `site_id`/`data-sd-athenaeum`/manifest. Page-level path
  aliases are implemented (0041) for `latest`/`stable` only: real files
  win, auth runs first, target must exist in the same resolved artifact,
  and relative `308` redirects preserve query; numbered builds keep old
  paths. Manual alias UI/API and page tombstones do not exist. SEO
  canonical/robots/sitemap/structured/social policy is a separate later
  phase.
- **Backup/restore (0039):** archives are untrusted; validate the whole
  manifest/inventory/hashes before any DB write. `public_names.owner_id`
  is the only way to distinguish a user's own tombstone from another
  user's — never reclaim a name without checking it. Restore maps every
  row to fresh UUIDs and rewrites media URLs in TipTap/source/history;
  artifact HTML stays untouched (`site_id` remains the old public slug).
  Build numbers/pointers are preserved; queued/running builds are omitted
  in Full restore. Full downloads are single-use (`UPDATE … WHERE
  downloaded_at IS NULL … RETURNING`) and expire in 15 minutes; files are
  unlinked after send/expiry. Editorial restore is synchronous `201`;
  Full restore is a `202` job. `SC_BACKUP_DISPATCH=celery` in production;
  `inline` in dev/CI. Celery must resolve `-A app.worker` via
  `app/worker/celery.py` and register tasks via `include`.
