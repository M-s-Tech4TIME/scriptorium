# PROJECT-SUMMARY (brain map, not a copy)

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

- **What:** Scriptorium — self-hosted docs platform. Browser WYSIWYG (TipTap) → valid
  Sphinx source (RST default, MyST opt-in) → sandboxed background build → served HTML.
- **Vision:** `docs/vision.md` records the owner's Microsoft Word-native
  authoring vision with Sphinx as the engine, the "Word is the floor, not
  the ceiling" product principle, the editor → canonical TipTap JSON →
  RST/MyST → Sphinx `-W` → published-site translation contract,
  capabilities through 0056, the living owner-governed defaults principle
  (existing default metrics preserved; new controls opt-in), and all
  owner-approved editorial batches through 0056 implemented while M5
  remains paused. Decision 0057 (2027-01-01) approves the native tables
  program (architecture/docs only; not implemented).
- **Native tables program (0057, 2027-01-01, approved — docs-only record
  committed `8c8302b`, all three workflows green; implementation not
  started):** full record `docs/decisions/0057-native-tables.md` + plan
  `docs/roadmap/native-tables-plan.md`; amends 0017's table exclusion.
  Owner approved R1–R8 Option A and R9 owner override Middle (baseline ≠
  middle; default cell vertical alignment Middle; D14 `baseline`→`middle`
  when implemented). Phases: (1) core rectangular rich tables in RST/MyST
  with canonical table/row/cell/header model (caps 20 cols/200 rows/
  4,000 cells; defaults omitted; table-level integer percentage
  `colWidths`; `tableWidth`/`align`/`headerRows`/`stubColumns`; row
  `minHeight`; cell `verticalAlign`; horizontal alignment via existing
  `textAlign` on text blocks; rich blocks paragraphs/lists/quotes/code/
  images/admonitions, no headings/nested tables/spans in Phase 1; empty
  sentinel paragraph; plain single-line caption), deterministic
  `list-table` export/exact import/fail-loud unsupported constructs,
  reserved invisible cell metadata comments `.. sd-cell:` / `% sd-cell:`
  (row metadata on first cell, consumed/hoisted by extension, malformed/
  unknown fail), static responsive sizing classes (integer percentage
  grid/min width, table-width presets, bounded rem min heights, auto
  widths; pointer snap/keyboard exact values; no inline styles or
  per-artifact CSS; whole-table drag width only), rectangular cell-shift
  semantics (Shift left/up blank-fill, Delete row/column shrinks, Clear
  contents separate, Delete clears selected cells, Backspace opens Delete
  Cells dialog), official TipTap table/table-row/table-cell/table-header
  packages exact 3.32.1 MIT plus local wrap/NodeView/resizing
  (`@tiptap/pm` already has prosemirror-tables 1.8.5), one consolidated
  `scriptorium_theme` Sphinx extension/HTML5 translator preserving
  `role="list"` with semantic accessible HTML (`caption`/`thead`/`tbody`/
  `th scope`), static classes, suppressed docutils inline styles, labelled
  focusable overflow wrapper, static no-JS output, contextual Table
  toolbar/insert picker/context menu/hover insert+resize handles/
  properties+delete dialogs/full keyboard parity; (2) required
  theme-token advanced formatting — named table-style library/options,
  banding, borders, cell margins/padding, no free colour (exact spec
  Q-TABLE-B); (3) mandatory committed spans/merge/split — spans =
  colspan/rowspan mechanism, merge/split = user ops; RST grid tables
  support `morecols`/`morerows`, MyST has no portable span syntax and
  needs research/ruling Q-TABLE-A (RST must have them if MyST not viable;
  design opens after Phase 1 green; cannot silently drop); (4)
  colour-aware presentation (shading/text/border colour/palette) deferred
  until Scriptorium has a deliberate editorial colour system. No table
  code/schema/conversion/dependency/CSS/extension/CSP change yet; Phase 1
  exact sizing grids/bounds/caption limit/metadata keys/class tokens are
  Q-TABLE-C awaiting owner approval. M5 remains paused under 0042.
- **Craft ethos:** `docs/ethos.md` records the owner's companion craft
  ethos beside the vision — unique, niche usability/accessibility/feature
  enrichment achieved as real bridges, with no shortcuts: perfectly,
  natively, efficiently, and robustly. It is not a standing rule,
  principle, or gate; it creates no approvals and is kept as a living
  compass for owner-approved work. It also records the "Word is the
  floor, not the ceiling" product disposition (0057).
- **Stack (frozen, Rule 5; 0037/0040):** Python 3.14.10 bundled (PBS 20261026),
  FastAPI 0.162.0, SQLA 2.1.6, Alembic 1.20.1, asyncpg 0.32.0, Celery 5.6.3 +
  redis-py 6.4.0 + bundled Redis 8.10.2, PG 18.6 exclusive, Node 26.13.0 LTS,
  React 19.3.1, TS 7.0.2, TipTap 3.32.1, Vite 8.4.4, Vitest 5.0.5,
  Sphinx 9.2.0, Pygments 2.21.0 (direct exact pin; 0049), docutils 0.23.2,
  MyST 5.2.1 (markdown-it-py 4.4.0 / mdit-py-plugins 0.8.0; 0048 security
  update), nfpm 2.x
  (M5-approved 2.49.2 not yet applied), `cryptography` 50.0.2,
  `uvicorn-worker` 0.4.0.
- **Arch in brief:** monorepo `frontend/ backend/ packaging/`; six systemd
  units (`web`, `worker`, `redis`, `redirect`, TLS renewal service + timer;
  user `scriptorium`); FHS
  `/opt`+`/etc/scriptorium`+`/var/lib|log|cache`; TipTap-JSON canonical
  (`tiptap@1`); DB tree `nodes` drives `toctree`; builds = limited-subprocess
  Sphinx 9.2.0 sandbox, `-W` (0026); built-in TLS on 443 + HTTP→HTTPS 308
  on 80 (0040).
- **Conventions:** Conventional Commits, trunk `main` + `feat/*`, 5 CI gates, Rule 6 zero-skip.
- **Depth:** `docs/architecture/`, `docs/decisions/`, `docs/technology/compatibility-matrix.md`.
- **M2 (conversion) key facts:** docutils 0.23.2 inline markup never nests —
  RST export = one mark per run + fail-loud matrix; MyST carries the editor
  set via HTML paths. Admonitions (0045): 11 published kinds share one
  `admonition` node; typed kinds omit title, generic requires plain-text
  title; headings rejected/empty dropped/nesting allowed; RST+MyST
  round-trip; import disables file insertion/raw, rejects `{eval-rst}`,
  and fails on warning-level (`>=2`) messages. Code-block languages (0046):
  curated 41-language allowlist + Code with approved labels and 15 source
  aliases (`text`→Code); canonical JSON accepts exact ids only (absent/
  null/empty omitted; invalid/non-string/alias/uppercase/default/none fail
  loudly with `ConversionError`/`422`); RST/MyST import rejects unknown
  tokens/extra classes; exporters re-validate; published Pygments
  highlighting and theme labels stay in parity (legacy `myst` label kept);
  no detection endpoint. Live highlighting (0049) uses the same pinned
  Pygments 2.21.0/`ScriptoriumStyle` token classes through an authenticated
  JSON endpoint and frontend decorations; published artifacts stay static.
  Text alignment (0047): `textAlign` on
  paragraph/heading only (`left|center|right|justify`, `left` omitted);
  invalid values/other node types fail loudly with `ConversionError`/422;
  exporters recursively validate; RST `.. rst-class:: sd-align-*` and
  MyST fenced `{rst-class}` round-trip; `sd-align-left` normalizes;
  conflicting/unknown paragraph/heading classes fail loudly; heading
  classes on section/document/subtitle containers attach heading-only;
  published/editor CSS scopes section heading classes to heading child;
  importer section-depth fix restores heading levels beneath document
  title/subtitle; 0051 applies alignment across all selected nested
  blocks in one undoable transaction with uniform-only active state.
  Paragraph formatting (0050, refined by 0051): eight canonical relative
  attrs on `paragraph`/`heading` only (`indentStart`/`indentEnd` 0–6 rem,
  `textIndent` ±0.25–4 rem, `spaceBefore`/`spaceAfter` 0–4 rem,
  `lineHeight` 1–3, plus mutually exclusive `lineHeightAtLeast`/
  `lineHeightExact` 0.25–4 rem) on bounded grids; null/absent normalizes,
  zero indentation/text-indent omits, explicit zero spacing/`lineHeight: 1`
  retain; conflicts/invalid/off-grid/wrong-node values fail loudly with
  `ConversionError`/422; 187 static `rst-class` utilities combined
  deterministically with alignment in RST/MyST; unknown/conflicting/
  malformed classes fail loudly; section heading classes heading-only;
  line-block first-line `text-indent`; published/editor CSS parity with
  logical inline margins, unitless line-height, `Exactly` rem line-height,
  documented `At least` `max(<value>rem, 1.2em)` approximation, and
  additive explicit spacing (zero base margin + block padding; explicit 0
  clears side; unset keeps theme defaults). UI: dynamic Add/Remove spacing
  toggles, Special Indent quick menu, toolbar order Decrease paragraph
  indent → Increase paragraph indent → Special indent → Line and
  paragraph spacing (no standalone dialog button; dialog via `Line
  Spacing Options…`), Word-style line-spacing dialog modes with `At`,
  living owner-governed defaults preserving existing metrics (0051),
  toolbar/menu corrections (0052: Special Indent active styling matching
  other active controls and uniform selection state, menu surface parity
  with spacing menu, non-modal toolbar dropdowns with page scrolling and
  outside-click clicked-target focus retention), and editorial UI feedback
  corrections (0053: official Tabler `IconMenuDeep` Special Indent
  trigger, fixed `.tree-head`/scrollable `.tree-body` Contents panel with
  persisted collapse/expand, focus handoff and floating expand overlay
  available in loading/empty/document-error states while ≤760px keeps the
  stacked panel expanded with hidden toggles, Paragraph dialog ~720px
  two-column desktop/single narrow with explicit field ids, fixed
  hint/error slots switching to exact validation `role="alert"` messages
  without layout shift, and symmetric divider spacing). List styles
  (0054): canonical optional `listStyle` on `bulletList`/`orderedList`
  only (absent = automatic overall-depth cycling; explicit defaults
  stored fixed), 15 bullet + 15 ordered family/delimiter tokens with
  `sd-list-*` source/theme classes; RST native ordered markers for all
  15 formats with representability fallbacks (decimal `start>=0`;
  alpha/roman `start>=1`; alpha 1–26 excluding start 9; roman 1–4999
  excluding ambiguous starts `{5,10,50,100,500,1000}`), RST native
  `•`/`+` bullets and class+`-` for the other 13, MyST native `+`/
  decimal-paren and fenced `{rst-class}` for other explicit styles,
  class directives authoritative with fail-loud conflicts/unknown/wrong
  type while unrelated non-`sd-list-*` classes stay ignored per 0047,
  start preservation including `0`; trusted first-party
  `scriptorium_lists` Sphinx extension (staged as `scriptorium_lists.py`)
  derives published classes, overall-depth `sd-depth-1..3`, uniform
  first-paragraph marker-formatting classes, and `role="list"` with
  shared `.tiptap`/`.sd-article` CSS parity; editor split buttons with
  accessible Word-style gallery (`Recent` in
  `scriptorium-editor-recent-list-styles`, library grids, `None`),
  multi-level exact application, `None` unwrap caret preservation,
  overall-depth auto markers (bullets disc→circle→square; ordered
  decimal→lower-alpha→lower-roman), and marker bold/italic/underline
  mirroring. List rendering refinements (0055): all 15 bullet styles use
  first-party SVG data-URI masks shared with gallery previews, with
  uniform optical sizing/first-line centering and vector marker-format
  mirroring; collapse-equivalent list spacing preserved; split buttons
  unified as a 30px bordered shell with a visible 1px divider and active
  fill. List marker layout (0056): both unordered and ordered lists share
  one per-item two-column grid with top-level markers flush at the editable
  text margin (no list-root inset), each item's own `max-content` marker
  cell followed by a fixed `0.45em` gap and its own text column, ordered
  markers left-aligned and growing rightward (explicit `counter-increment:
  list-item`; `reversed` unsupported/out of scope), in-flow `0.72em` bullet
  mask boxes with first-line centering and underline `left: 0`, nested
  lists of either type indenting `32px` from the parent item's text column,
  and shared trailing/4px paragraph rhythm. 0056 narrowly supersedes only
  0055's marker-layout/gutter alignment rules and 32px list-root inset
  clause; CSS/UI-only, no schema/conversion/database/migration/dependency/
  Sphinx-extension/inline style/CSP change.
  See `docs/technology/conversion.md` +
  0017/0045/0046/0047/0050/0051/0052/0053/0054/0055/0056.
- **M4 status (as of this sync):** M3 C1–C6 complete, green ×3
  (0021–0025 landed). **M4-C1 + C2 + C3 + C3.5 complete:** 0026
  per-Athenaeum numbered builds, `sourcegen.py` deterministic staging,
  sandbox runner/Celery/`builds` endpoints. The theme is Scriptorium's
  own, from scratch (0027–0034; engine inherited incl. vendored JS,
  first-party search, Inter, feedback batches 0029–0034). **M4-C4
  complete/pushed (`1add6c8`, CI ×3):** isolated
  `/opt/scriptorium/build-venv` from a 27-pin engine-only lock, config
  example/queue/build keys, both units `Requires=scriptorium-redis`/
  `After=scriptorium-redis`, postinst artifacts/config seed/build-venv
  check, manual docutils-0.23 probe (59 passed; pin stays 0.22.4), M4
  report. **Serving phase 0035
  implemented (2026-10-25):** migration head `0007serving`;
  owner-published `latest`/`stable` pointers over immutable numbered
  builds; private-default per-Athenaeum visibility with owner/member
  access; FastAPI `/a/{public_slug}/...`; manifest-derived strict CSP;
  bounded namespaced external custom CSS; `/a` access cookie. Pushed as
  `6169696`; local gates/browser checks green and CI ×3 green.
  **URL-durability phase 0036 implemented (2026-10-28):** migration head
  `0008urldurability`; `public_names` single namespace; owner-only
  public-name rename; permanent `308` aliases after auth; permanent
  tombstones on delete; no rebuild; Option 1 URL shape retained. Pushed as
  `be5af83`; CI ×3 green. **Stack-upgrade phase 0037 implemented
  (2026-10-30):** bundled Python 3.14.10, Node 26.13.0 LTS, Redis 8.10.2
  bundled with `scriptorium-redis.service`, Sphinx 9.2.0, current backend/
  frontend pins, app/build venv relocation, CI/audit gates, support matrix.
  **Editor/content completion 0038 pushed (`476dfff`, 2026-10-31):** V1
  React app, TipTap editor, tree/history/import, image/GIF media
  (`media_assets`, migration 0009), build media copying, `GET /auth/me`;
  frontend typecheck/test/build gates added to CI. CI ×3 green; backend
  ran 159 tests with no skips (live PG18 media/history/migration).
  **Backup/restore phase 0039 implemented (2026-11-01):** migration head
  `0010backup` (`public_names.owner_id`, `backup_jobs`); owner-only
  Editorial/Full export (ZIP or `.tar.gz`), streamed Editorial vs Celery
  Full jobs with a 15-minute single-use signed download; validation-before-
  write restore creates a fresh Athenaeum, preserves build numbers and
  `/b/{n}/` URLs, reclaims free/same-user-tombstoned public names,
  auto-suffixes conflicts, nulls unmatched identities, and rewrites media
  URLs; frontend backup panel; Celery discovery/registration/dispatch
  repair. A CI-discovered media-build fix stages canonical
  `/_static/media/...` URLs by stripping the leading slash. Pushed
  `31ac99d` + `55276ff`; CI ×3 green. **Server move/first-run + built-in
  TLS 0040 implemented (2026-11-04):** shared no-shell-evaluation config
  loader, CLI `setup`/`migrate`/`user create|list`/`backup export`/
  `restore`/`verify`/`tls …`, strict-name move restore (API keeps
  auto-suffix), native HTTPS termination with a local ECDSA P-384 CA +
  P-256 leaves, hardened TLS 1.2/1.3, HTTP→HTTPS 308, daily renewal/
  history/rollback/prune/import/HSTS, ownership `scriptorium:scriptorium`
  with `ca.key` root-only, sandboxed read-only code/config, new redirect
  and renewal units, `cryptography 50.0.2` + `uvicorn-worker 0.4.0`, and
  `docs/history/` (project history + environment-migration handoff).
  Implementation `f7f6d06`; the first CI run found a test-isolation
  defect, fixed in `09850d6`; CI ×3 green and `main` fast-forwarded to
  the final `dev` closeout commit. **Page-level path aliases 0041
  implemented (2026-12-18):** migration head `0011pagealiases`
  (`page_aliases`); automatic transactional history for node/grimoire
  path edits; `latest`/`stable` relative `308` fallback after auth and
  real-file miss with same-artifact target existence and 0036 headers;
  chains flatten; numbered builds immutable; delete cascades and freed
  paths are reusable; cross-Athenaeum moves drop old-site aliases and
  create none on the target; Editorial/Full backup optional
  `page_aliases` + remapped restore + CLI verify; rename-dialog hint
  copy only. Implementation `4e1bf16` + CI-discovered ruff-format fix
  `0a4685f`; CI ×3 green on `0a4685f`; `main` fast-forwarded to the
  final `dev` closeout. **M5 packaging/hardening decisions recorded
  0042 (2026-12-18), implementation paused pending owner review of the
  built editorial panel:** Q-M5-A…M approved as recommended — offline
  Ed25519 GPG primary + protected `release` Environment signing subkey;
  `VERSION` + annotated `vX.Y.Z` tags with tag==VERSION + env approval
  (first `v0.1.0`); CycloneDX 1.6 SBOMs via cyclonedx-py 9.0.2 +
  cyclonedx-npm 7.0.1 + syft 1.58.0 merged by cyclonedx-cli 0.33.1;
  Redis 8.10.2 RSALv2 election + license/NOTICE + blocking license
  allowlist; GitHub OIDC attestations (attest-build-provenance v4.2.2 +
  attest-sbom v4.1.0); lintian 2.122.0+deb13u1/rpmlint 2.10.0 fail on
  errors+warnings with expiring allowlists; 0002 baseline amended to
  Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45
  with self-built systemd containers + PGDG PG18; GitHub Releases only
  (static repo deferred); amd64 only; `docs/admin/*.md` packaged guide
  absorbing `docs/operations/*`; GPG-signed `SHA256SUMS` + `rpmsign` RPM
  headers (no `debsigs`); pins nfpm 2.49.2, syft 1.58.0, cyclonedx-py
  9.0.2, cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0,
  lintian 2.122.0+deb13u1, attest v4.2.2/v4.1.0, artifact actions
  v7.0.2/v8.0.2 + full-SHA action pinning; full matrix every push/PR with
  caching. Docs-only record; no code/workflow/pin changed. Full detail:
  `docs/decisions/0042-m5-signed-packages.md` +
  `docs/roadmap/m5-packaging-plan.md`. M5, distribution, and the
  dedicated SEO phase remain later; distribution awaits Q-DIST-A…D; SEO
  per-Athenaeum controls remain a dedicated future phase. Owner-side
  prerequisites before first signed release: protected `release`
  Environment, offline primary + signing subkey secrets, public
  key/fingerprint, `v*` tag protection, local `gh` auth. Recorded in
  docs-only commit `557d889`; all three workflows green on `557d889`
  (lint-type-test `50332503518`, security `50332503382`, packaging
  `50332503484`); `main` fast-forwarded to final `dev` closeout commit.
  While M5 remains paused for owner editorial-panel review, feedback
  batch 1 (0043, 2026-12-19) is implemented: distinct inline-code/code-block
  icons; icon-only Radix heading menu (Paragraph + H1–H6) with heading
  levels 1–6; byte-identical Inter normal/italic woff2 + OFL vendored in
  `frontend/public/fonts/`; `.tiptap` typography mirrored to the published
  `.sd-article` content surface. Frontend gates pass (6 files / 27 tests).
  Pushed as `e8773eb`; all three workflows green on `e8773eb` (lint-type-test
  `50435326790`, security `50435326783`, packaging `50435326787`); `main`
  fast-forwarded to the final `dev` closeout commit. Feedback batch 2
  (0044, 2026-12-19) is implemented: standalone Paragraph button beside
  icon-only H1–H6 menu; dnd-kit drag/drop + explicit keyboard move mode
  for chapters/folios with optimistic single-PATCH moves; icon-only back
  link to the parent athenaeum; editorial vocabulary (Athenaeum/Grimoire/
  chapter/folio) and approved copy; exact `@dnd-kit/core@6.3.1`,
  `@dnd-kit/sortable@10.0.0`, `@dnd-kit/utilities@3.2.2` (MIT) pins.
  Frontend gates pass (8 files / 53 tests). Pushed as `b95c8fb`; all
  three workflows green on `b95c8fb` (lint-type-test `50443638111`,
  security `50443638824`, packaging `50443638184`); `main` fast-forwarded
  to the final `dev` closeout commit. Feedback batch 3 (0045, 2026-12-20)
  is implemented: Heading→Paragraph→Admonition toolbar order; 11 published
  callout kinds with one canonical `admonition` node, editor
  insert/convert/remove + generic title validation + read-only static
  titles, published-theme CSS parity, RST/MyST round-trips incl.
  nested/list/quote/code/image/CJK, and import hardening (disabled file
  insertion/raw, `{eval-rst}` rejection, warning-level failure, scoped
  directives); backend targeted tests 99 passed, frontend gates 9 files /
  69 tests. Implementation commit `278b76d`; all three workflows green on
  `278b76d` (lint-type-test `50714172535`, security `50714172613`,
  packaging `50714172529`); `main` fast-forwarded to the final `dev`
  closeout commit. Code-block language selection (0046, 2026-12-21) is
  implemented: curated 41-language allowlist + Code and 15 source aliases
  (`text`→Code), strict canonical/import/export validation with fail-loud
  `422`, searchable manual-only editor combobox (`Search languages…`,
  42 options) in mirrored published `.sd-cb` chrome with copy button
  (no-live-coloring clause later superseded by 0049), published theme
  label parity, and direct exact pin of the already-installed
  `@tiptap/extension-code-block@3.32.1`;
  backend targeted tests 183 passed, frontend gates 10 files / 83 tests.
  Pushed as `192ae17`; all three workflows green on `192ae17`
  (lint-type-test `50856701860`, security `50856701843`, packaging
  `50856701848`); `main` fast-forwarded to the final `dev` closeout
  commit. Security dependency update (0048, 2026-12-22) is implemented
  before 0047: parse5 lock-only 8.0.1→8.1.1 (entities 9.0.0) and engine
  set docutils 0.23.2 / myst-parser 5.2.1 / markdown-it-py 4.4.0 /
  mdit-py-plugins 0.8.0 across app/prod/build locks, with build-venv/
  probe/test updates; audits clean with no suppressions; manual probe
  green. Implementation commit `ee29627`; all three workflows green on
  `ee29627` (lint-type-test `51090304709`, security `51090304612`,
  packaging `51090304473`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. Text
  alignment (0047, 2026-12-22) is implemented: paragraph/heading alignment
  including nested blocks through four icon-only toolbar buttons with
  `aria-pressed`; canonical `textAlign` with `left` omitted and fail-loud
  `ConversionError`/422; RST/MyST `rst-class` round-trips; `sd-align-left`
  normalizes, conflicting/unknown paragraph/heading classes fail loudly;
  scoped published/editor CSS; local TipTap extension, no migration/new
  dependency; disclosed importer heading-level fix. Backend targeted 216
  passed/5 skipped, frontend 11 files/99 tests. Implementation `b47a107`
  plus test-only CI fixes `39c866e` (wait for TipTap focus restore) and
  `abf8ef5` (valid H1 in API fixture); all three workflows green on
  `abf8ef5` (lint-type-test `51095719004`, security `51095719122`,
  packaging `51095719273`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. Live
  code-block highlighting (0049, 2026-12-24) is implemented, superseding
  only 0046's no-live-coloring clause: authenticated `POST
  /api/v1/highlight` uses direct exact Pygments 2.21.0 + `ScriptoriumStyle`
  to return inert JSON `{text, class}` token segments (canonical 41-language
  allowlist, 100k cap, 422 rejects, no DB/detection) and the editor
  ProseMirror decoration plugin debounces 120 ms, ignores stale responses,
  falls back to plain text, keeps canonical JSON/selection/undo/dirty/save
  untouched via meta-only transactions, and mirrors all 56 published token
  classes under `.tiptap .sd-cb`; published artifacts remain static with
  no API dependency. Backend targeted 70 passed (`-W error`), full local
  427 passed/65 skipped with only the two pre-existing TLS failures;
  frontend gates 12 files/111 tests; staging browser verified live
  highlighting colors match the published Sphinx preview. Implementation
  `4baa28f`; all three workflows green on `4baa28f` (lint-type-test
  `51403269016`, security `51403269135`, packaging `51403269042`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. No migration and no new frontend package; M5
  implementation remains paused under 0042. Paragraph formatting (0050,
  2026-12-24) is implemented: CSS-native relative indentation/paragraph
  spacing/line-height attrs on paragraphs/headings only, bounded grids/
  ranges with fail-loud `422`, 155 static `rst-class` utilities, combined
  deterministic RST/MyST directives, scoped published/editor CSS parity
  with additive explicit-spacing padding workaround, and Word-like
  toolbar/menu/dialog controls (quick indent ±0.5 clamp 0–6, line/spacing
  presets/menu, Indentation/Spacing dialog with mixed/edit-only/Reset/OK/
  Cancel/Escape/inline validation/focus/read-only). Backend targeted 283
  passed/6 skipped (`-W error`), full local 494 passed/66 skipped with
  only pre-existing TLS failures; frontend gates 13 files/136 tests.
  Vision adds aspirational continuous-vs-paginated/page-layout/A4/margins/
  headers-footers/page-breaks/print/PDF direction (not implemented;
  deferred same-style checkbox/Exactly-At-least/pagination too). No
  migration/new dependency/Sphinx extension/inline style/CSP change;
  implementation `25f86b5`; all three workflows green on `25f86b5`
  (lint-type-test `51640730535`, security `51640730622`, packaging
  `51640730521`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. Paragraph formatting
  refinements (0051, 2026-12-25) are implemented: dynamic Add/Remove
  spacing toggles, toolbar order Decrease → Special indent quick menu →
  Increase → Line and paragraph spacing menu with standalone dialog button
  removed (dialog via `Line Spacing Options…`), Word-style line-spacing
  modes with `At`, mutually exclusive `lineHeightAtLeast`/`lineHeightExact`
  (187 static classes), `Exactly`/`At least` CSS, multi-block nested
  alignment with uniform-only active state, and living owner-governed
  defaults preserving existing metrics. Backend targeted 350 passed/6
  skipped (`-W error`), frontend 13 files/150 tests; docs validator and
  staging browser verification pass; implementation `9e2afa9`; all three
  workflows green on `9e2afa9` (lint-type-test `51742524169`, security
  `51742524173`, packaging `51742524199`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.
  Paragraph formatting toolbar corrections (0052, 2026-12-26) are
  implemented: custom Tabler-style first-line-indent Special Indent
  glyph, toolbar order Decrease paragraph indent → Increase paragraph
  indent → Special indent → Line and paragraph spacing, Special Indent
  active styling matching other active controls and uniform selection
  state, Special Indent menu surface matching spacing menu, and all four
  toolbar dropdowns non-modal (page wheel/touchpad scrolling works while
  open; outside click closes retaining clicked-target focus; Escape/item/
  trigger close restores editor focus). Frontend gates 13 files/152 tests
  pass; docs validator and staging browser verification pass (source
  styles.css unchanged; stale dev-server CSS explained observed mismatch);
  UI-only, no schema/backend/migration/dependency/stylesheet/published-
  theme/Sphinx extension/inline style/CSP change. Implementation
  sequence `f1c2193` (feature) + `db802f6`/`4c56fb3` (test-only async
  toolbar-menu close race fixes) + `de14766` (test-only code-block
  language popover wait fix after post-promotion `main` CI run
  `51885547699` frontend job `160414758118` exposed the same
  close-auto-focus race; no product behavior change) on `dev`; all
  three workflows green on `de14766` (lint-type-test `51886254008`,
  security `51886253976`, packaging `51886254011`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev`
  closeout commit. M5 paused under 0042. Editorial UI feedback corrections
  (0053, 2026-12-27) are implemented: official Tabler `IconMenuDeep`
  Special Indent trigger, fixed Contents panel header/scroll body and
  persisted collapse/expand with focus handoff/floating overlay, and
  Paragraph dialog two-column/fixed-hint-slot/exact-alert/symmetric-
  divider refinements. Frontend gates 13 files/167 tests pass; docs
  validator and staging browser verification pass; frontend-only/UI-only,
  no schema/backend/migration/dependency/published-theme/Sphinx extension/
  inline style/CSP change. Implementation `308cf7c`; all three workflows
  green (lint-type-test `52124113801`, security `52124113789`, packaging
  `52124113779`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. Ordered and unordered list
  style library (0054, 2026-12-29) is implemented: canonical optional
  `listStyle` on `bulletList`/`orderedList` only (absent = automatic
  overall-depth cycling; explicit defaults stored fixed), 15 bullet + 15
  ordered family/delimiter tokens with `sd-list-*` classes, native
  RST/MyST import/export with documented representability fallbacks and
  start preservation, authoritative class validation, trusted first-party
  `scriptorium_lists` Sphinx extension, editor split-button/gallery/Recent
  UX with multi-level exact application and `None` unwrap caret
  preservation, overall-depth auto markers, marker bold/italic/underline
  mirroring, and shared `.tiptap`/`.sd-article` CSS parity. Local gates:
  backend mypy/ruff/format clean, pytest `-W error` **747 passed, 66
  skipped** with only two pre-existing environment TLS hostname failures;
  frontend format/lint/typecheck, Vitest **16 files / 202 tests**, build,
  and high audit pass; docs validator and `git diff --check` pass; browser
  verification unavailable in this environment (disclosed). No database
  migration, new dependency, inline style, or CSP change; implementation
  `aa8fef5` on `dev`, all three workflows green on `aa8fef5`
  (lint-type-test `52546899744`, security `52546899602`, packaging
  `52546899596`), brain closeout committed (`07aa4f9`) and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. List
  rendering refinements (0055, 2026-12-31) are implemented: first-party
  SVG masks for all 15 bullet styles shared with gallery previews,
  uniform sizing/centering and vector marker-format mirroring,
  collapse-equivalent list spacing, and a unified 30px bordered
  split-button shell with divider and active fill; narrowly supersedes
  only 0054's bullet glyph rendering, marker geometry/layout, and
  split-button styling. Uniform list marker layout (0056, 2027-01-01) is
  implemented: both list families share one per-item grid with top-level
  markers flush at the editable text margin, per-item marker cells and
  fixed `0.45em` gap, left-aligned growing ordered markers with explicit
  `counter-increment: list-item`, in-flow bullet masks with underline
  `left: 0`, nested 32px indentation from the parent text column, and
  shared rhythm/trailing spacing; narrowly supersedes only 0055's
  marker-layout/gutter alignment rules. Both are CSS/UI-only with no
  schema/conversion/database/migration/dependency/Sphinx-extension/inline
  style/CSP change. Local gates for 0056: backend ruff/format/mypy clean,
  pytest `-W error` **747 passed, 66 skipped** with only two pre-existing
  environment TLS hostname failures, targeted theme test passes; frontend
  format/lint/typecheck/Vitest **16 files / 203 tests**/build/high audit
  pass; docs validator and `git diff --check` pass; headless Firefox
  fixture/geckodriver geometry checks pass (staging-app browser pass
  constrained and disclosed). 0056 implementation `82e283e` on `dev`; all
  three workflows green on `82e283e` (lint-type-test `53025624224`,
  security `53025624101`, packaging `53025624233`); brain closeout
  committed and `main` fast-forwarded (ff-only) to the final `dev` closeout
  commit. Native tables program documentation (0057, docs-only) `8c8302b`
  on `dev`; all three workflows green on `8c8302b` (lint-type-test
  `53095454807`, security `53095454802`, packaging `53095454744`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final
  `dev` closeout commit. 0055 implementation `c8f38af` on `dev` was green
  in all three workflows (lint-type-test `53001867557`, security
  `53001867432`, packaging `53001867437`) with brain closeout and `main`
  fast-forwarded (ff-only).
  M5 remains paused under 0042. Owner ruled the
  artifact
  to be a portable static website + design mandates (security parity;
  structure locked, skin open). Terminology: "grimoire" everywhere
  (0018). Auth surface = login/refresh/logout + `/auth/me`; serving adds the
  browser access cookie. Live API tests drive the app via
  `httpx.ASGITransport` (starlette.testclient import warns → Rule 6).
- **Config keys:** `SECRET_KEY` (JWT; empty fails loud), `DATABASE_URL`,
  `SCRIPTORIUM_COOKIE_SECURE` (prod sets Secure), `REDIS_URL` (limiter,
  fail-closed when missing), `CELERY_BROKER_URL` (worker), and the
  `SC_BUILD_*` / `SC_SPHINX_*` build paths/limits, `SC_MEDIA_ROOT`
  (media storage), `SC_BACKUP_DISPATCH` / `SC_BACKUP_ROOT` (backups) and
  optional `SC_BACKUP_*` size/entry/TTL overrides; optional
  `SCRIPTORIUM_RATELIMIT_LOGIN_MAX` / `_WINDOW_S` (0019); TLS keys
  `SC_TLS_BIND` (default `0.0.0.0:443`), `SC_HTTP_HOST`/`SC_HTTP_PORT`
  (default `0.0.0.0:80`), `SC_TLS_ROOT`, optional `SC_TLS_CERT`/
  `SC_TLS_KEY`, `SC_TLS_REDIRECT_HOST`, `SC_TLS_HSTS_MAX_AGE` (0040).
  One no-shell-evaluation loader reads `/etc/scriptorium/config.env`
  (env wins; empty env still wins). Packaged example at
  `packaging/config.env.example` (0600 seed).
