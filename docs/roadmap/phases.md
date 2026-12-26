# Roadmap — phases + gates (Q23)

Last updated: 2026-12-26 / Ref: paragraph formatting toolbar corrections (0052); M5 paused

- **M0 Foundation:** docs/brain/AGENTS, pins/locks, CI skeleton, nfpm skeleton, dev compose. Gate: all green.
- **M1 Core data + auth:** migrations, RBAC, audit. Gate: IDOR tests.
- **M2 Editor↔source:** TipTap v1 + RST/MyST export + round-trip suite. Gate: zero-warning suite. **Editor/content completion (2026-10-31):** React editor app (auth, dashboard, Athenaeum/build panel, tree, TipTap surface, history restore, single-file RST/MyST import), media images/GIF upload + authenticated preview + build copying, and `GET /auth/me`; frontend typecheck/build/lint/format/Vitest gates added to CI. **Editorial-panel review feedback batch 1 (0043, 2026-12-19):** distinct inline-code/code-block icons; icon-only Radix heading menu (Paragraph + H1–H6) with heading levels expanded to 1–6; Inter vendored in `frontend/public/fonts/` and `.tiptap` typography mirrored to the published `.sd-article` content surface; M5 remains paused. **Editorial-panel review feedback batch 2 (0044, 2026-12-19):** standalone Paragraph button beside the icon-only H1–H6 heading menu; dnd-kit drag/drop plus explicit keyboard move mode for organizing chapters/folios (with optimistic PATCH and rollback); icon-only back link to the athenaeum; editorial vocabulary (Athenaeum/Grimoire/chapter/folio); dnd-kit pins added; M5 remains paused. **Editorial-panel review feedback batch 3 (0045, 2026-12-20):** toolbar order now Heading level → Paragraph → Admonition; 11 published callout kinds with one canonical `admonition` node, RST/MyST import/export and nested/list/quote/code/image/CJK round-trips; editor callout UI (insert/convert/remove, generic title validation, read-only titles) and published-theme CSS parity; import hardening (disabled file insertion/raw, `{eval-rst}` rejection, warning-level failure, scoped directives); M5 remains paused. **Code-block language selection (0046, 2026-12-21):** curated 41-language allowlist + Code and approved source aliases (`text`→Code), strict canonical/import/export validation/422, searchable manual-only editor combobox in mirrored published code-block chrome, copy button, published theme label parity, direct exact pin of existing `@tiptap/extension-code-block@3.32.1` (its no-live-coloring clause later superseded by 0049), followed by 0047 text alignment; M5 remains paused. **Text alignment (0047, 2026-12-22):** paragraph and heading alignment (including nested blocks) via four icon-only toolbar buttons (`Left align`, `Center align`, `Right align`, `Justify`, `aria-pressed`); canonical `textAlign` (`left|center|right|justify`, `left` omitted) validated with fail-loud `422`; RST `.. rst-class:: sd-align-*` and MyST fenced `{rst-class}` round-trip; `sd-align-left` normalizes to default; conflicting/unknown paragraph/heading classes fail loudly; published/editor CSS scopes section heading classes to the heading child only; no new dependency/migration; importer heading-level fix beneath document title/subtitle disclosed; M5 remains paused. **Live code-block highlighting (0049, 2026-12-24):** owner-approved server-side pinned Pygments 2.21.0 (`ScriptoriumStyle`) + frontend ProseMirror decorations supersede only 0046's no-live-coloring clause; authenticated no-DB JSON-only `POST /api/v1/highlight` (`{text, class}` segments, exact canonical 41-language allowlist, 100,000-char cap, 422 rejects), 120 ms debounce, stale-response ignore, plain-text fallback, no request for Code/empty/oversize, load/typing/language-change/read-only highlighting, meta-only decoration updates preserving canonical plain-text JSON/selection/copy/undo-redo/dirty/save, all 56 published Pygments token selectors mirrored under `.tiptap .sd-cb`, direct exact Pygments backend pin, published artifacts static with no API dependency; no migration/new frontend package; M5 remains paused. **Paragraph formatting (0050, 2026-12-24):** six canonical relative paragraph/heading attrs (`indentStart`, `indentEnd`, `textIndent`, `spaceBefore`, `spaceAfter`, `lineHeight`) on bounded grids/ranges with fail-loud `ConversionError`/`422` validation, 155 static `rst-class` utility classes, one deterministic combined RST/MyST directive, scoped published/editor CSS parity (logical margins, `text-indent`, unitless line-height, additive explicit spacing workaround), and Word-like toolbar/menu/dialog controls (quick indent, line/paragraph spacing menu, Indentation/Spacing dialog with mixed/edit-only/reset/validation/focus/read-only); no migration/new dependency/Sphinx extension/CSP change; `vision.md` adds aspirational continuous-vs-paginated/page-layout/A4/margins/headers-footers/page-breaks/print/PDF direction without implementation; M5 remains paused. **Paragraph formatting refinements (0051, 2026-12-25):** dynamic Add/Remove spacing toggles; toolbar order Decrease indent → Special indent quick dropdown (`None`/`First Line`/`Hanging`) → Increase indent → Line and paragraph spacing dropdown; standalone dialog button removed (dialog via `Line Spacing Options…`); Word-style line-spacing modes (`Theme default`/`Single`/`1.5 lines`/`Double`/`At least`/`Exactly`/`Multiple`) with `At`; mutually exclusive `lineHeightAtLeast`/`lineHeightExact` rem attrs (0.25–4 rem, 0.25 steps; 155 → 187 static classes) with `Exactly` rem CSS and documented `At least` `max(<value>rem, 1.2em)` approximation; multi-block nested alignment in one undoable transaction with uniform-only active state; living owner-governed defaults principle recorded in 0051 and `vision.md` while preserving body 17px/1.65, heading 1.25/margins, existing paragraph/list/quote margins, zero default indent/text-indent, left/None/theme-default line spacing; no migration/new dependency/Sphinx extension/inline style/CSP change; M5 remains paused. **Paragraph formatting toolbar corrections (0052, 2026-12-26):** custom Tabler-style first-line-indent Special indent glyph; toolbar order Decrease indent → Increase indent → Special indent → Line and paragraph spacing; Special indent trigger active styling matches other active controls and actual uniform selection state, menu surface matches spacing menu; all four toolbar dropdowns are non-modal (scroll stays available, outside click closes and retains clicked-target focus, Escape/item/trigger close restores editor focus); CSS parity regression tests added; UI-only, no schema/backend/migration/package/CSS/CSP change; M5 remains paused.
- **M3 Structure/TOC UX:** tree CRUD/reorder/nest + toctree/conf.py gen. Gate: UX acceptance.
- **M4 Build+serve+theme:** Celery → sandboxed Sphinx → artifacts + own
  Scriptorium theme. **C1–C4 complete/pushed 2026-10-24 (`1add6c8`, CI ×3):** build design/sandbox,
  build API, theme passes 0029–0034, packaging build venv + docutils probe.
  **Serving phase complete (0035, 2026-10-25):** owner-published
  latest/stable pointers over immutable numbered builds, private-default
  per-Athenaeum visibility, FastAPI `/a/...` serving, manifest-derived
  strict CSP, and bounded custom CSS. **URL-durability phase complete
  (0036, 2026-10-28):** owner-renamable public names, permanent aliases/
  tombstones, `308` redirects, no rebuild; Option 1 URL shape retained.
  **Backup/restore complete (0039, 2026-11-01):** Editorial/Full
  ZIP/`.tar.gz` export and validated restore preserving numbered URLs.
  **Server move/first-run + built-in TLS complete (0040, 2026-11-04):**
  read-only `setup`, explicit `migrate`, `user create/list`, CLI
  `backup export`/`restore` (strict names), read-only `verify`, native
  HTTPS termination with a local CA and full certificate lifecycle,
  HTTP→HTTPS `308`, ownership/sandbox contract, and operator runbooks.
  **Page-level path aliases complete (0041, 2026-12-18):** migration
  `0011pagealiases`; automatic transactional history for node/grimoire
  path edits; relative `308` fallback in `latest`/`stable` with real-file
  priority, target artifact check, auth-before-redirect, and 0036
  headers; numbered builds untouched; backup/restore/CLI verify support;
  rename-dialog hint copy only. Dedicated SEO phase (per-Athenaeum
  editorial controls) and distribution remain later; M5 decisions are
  recorded below/0042, implementation paused pending owner review of the
  editorial panel; sequencing of later phases not yet ruled.
- **M5 Package+harden — decisions approved (0042, 2026-12-18), NOT
  implemented, paused for owner editorial-panel review:** signed
  `.deb`/`.rpm` GitHub Releases (Ed25519 offline primary + protected
  `release` Environment signing subkey; GPG-signed `SHA256SUMS` +
  `rpmsign` RPM headers; no static apt/yum repo yet), `VERSION`/annotated
  `vX.Y.Z` tag gate (first `v0.1.0`), CycloneDX 1.6 SBOMs + blocking
  license allowlist (Redis RSALv2 exception), GitHub OIDC
  attestations, lintian/rpmlint error+warning gates with expiring
  allowlists, self-built systemd-container clean-install ×4 matrix
  (Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL 9 proxy, Fedora 45;
  amends 0002; PGDG PG18; amd64 only), and packaged `docs/admin/*.md`
  admin guide absorbing `docs/operations/*`. Details:
  `docs/decisions/0042-m5-signed-packages.md` +
  `docs/roadmap/m5-packaging-plan.md`. Gate remains clean
  install/upgrade/uninstall ×4 distros + lint/SBOM/provenance/signature
  verification.
- **Phase A:** versions/git-tags + picker (no v1 rewrite). **Phase B:** Yjs collab over JSON canonical.
- **Vision:** `docs/vision.md` records the living Microsoft Word-native authoring vision with Sphinx as the engine, its translation contract, current capabilities through 0052 (including aspirational page-layout/print/PDF direction not implemented), and no further approved editorial batch (M5 implementation remains paused; decisions 0043–0052 implemented).
- Open design Q (Phase A UX over time) stays owner-decided; v1 stays Git-ready.
