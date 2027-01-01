# OPEN-QUESTIONS

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

| ID | Question | Blocks | Asked |
|---|---|---|---|
| Q-TABLE-C | Phase 1 native table concrete implementation contract: exact sizing grids/bounds (column percentage step/minimum, table-width presets, row minimum-height rem grid/bounds), caption length bound, metadata keys/grammar, static `sd-*` class tokens, table alignment domain. Mechanisms/principles/caps already approved by 0057; exact values and names need owner approval before Phase 1 coding. | Phase 1 tables | 2027-01-01 |
| Q-TABLE-B | Phase 2 advanced table formatting specification: table style catalog and style options, banding interaction, border presets/edge controls, cell margin/padding grids and scope, canonical/source encoding, static classes, and UI. Approved requirement (theme-token driven; no free colour choice); exact specification needs owner approval before Phase 2 coding. | Phase 2 tables | 2027-01-01 |
| Q-TABLE-A | Phase 3 spans/merge/split MyST adaptation and canonical/source design: research MyST span representation vs RST grid tables; options include RST-only spans, Scriptorium-specific MyST encoding/directive, or valid-but-non-portable metadata. RST must have merge/split if MyST is not viable; mandatory phase, design opens after Phase 1 green. | Phase 3 tables | 2027-01-01 |
| Q-001 | `.github/` at `scriptorium/.github/` invisible to Actions — CLOSED as moot: re-root (Q-002A) puts workflows at repo root again. No shim needed. | — | closed 2026-10-16 |
| Q-002 | Login rate limiting: RESOLVED — owner approved Option B 2026-10-20 (in-app Redis fixed window, fail-closed; decision 0019). Implement before M4. | — | closed 2026-10-20 |
| Q-M3-16a–e | Duplication sub-decisions: RESOLVED by owner 2026-10-21 — caller-supplied slug w/ optional auto-suffix; owner-only roster; head-as-v1 (no history clone); any owned target library; copy-of-copy allowed. Decision 0025. | — | closed 2026-10-21 |
| Q-C3.5-A | **Curated default theme base — RESOLVED by owner ruling 2026-10-21 (decision 0027):** the theme is Scriptorium's own, built from the ground up (no builtin/third-party inheritance); the Sphinx engine is fully inherited/utilized incl. vendored engine JS. **Design baseline landed 2026-10-22 (decision 0028):** the external design consult answered D1–D17; the owner approved the full token/icon/palette/copy-script sheet — C3.5 code is fully specified (no design decisions outstanding). | — | closed 2026-10-21 (record complete 2026-10-22) |
| Q-EDITOR-1 | **RESOLVED and implemented by owner 2026-12-21 (decision 0046):** curated 41-language allowlist + `Code` (no language) with approved labels, common source shorthands normalized to canonical aliases (`text`→Code/no language); editor uses a searchable combobox (`Search languages…`) filtering label/alias/shorthand with **manual selection only** (no Pygments guessing/suggestion/auto-detection endpoint); published code chrome mirrored in editor without live syntax coloring (superseded by 0049 live highlighting); strict canonical/import/export validation with fail-loud `422`. Previously: code-block language suggestion set in the editor (theme shows labels; editor needed picker). | — | closed 2026-12-21 (0046 implemented) |
| Q-SERVE-A | **RESOLVED by owner (A2, decision 0035):** owner-selected published builds with `latest`/`stable` pointers over immutable numbered builds; unpublish clears pointers only. | — | closed 2026-10-24 |
| Q-SERVE-B | **RESOLVED by owner (B3, decision 0035):** per-Athenaeum public toggle, private by default; owner/member reads allowed, outsiders uniform `404`. | — | closed 2026-10-24 |
| Q-SERVE-C | **RESOLVED by owner (C1, decision 0035):** FastAPI serves artifacts directly; no nginx alias required for v1. | — | closed 2026-10-24 |
| Q-SERVE-D | **RESOLVED by owner (D1, decision 0035):** global `public_slug` + `/a/{slug}/`, `/latest/`, `/stable/`, `/b/{n}/`. **Amended by 0036 (2026-10-28):** the owner may rename the public name; old names are permanent aliases; deletion tombstones; URL shape Option 1 retained. | — | closed 2026-10-24; amended 2026-10-28 |
| Q-SERVE-E | **RESOLVED by owner (E2, decision 0035):** manifest-derived strict CSP, external-only styles, bounded namespaced custom CSS; manifest ships with exported artifacts. | — | closed 2026-10-24 |
| Q-DIST-A | Credential vault design for push targets — encryption at rest, minimal scope, rotation. | distribution phase | 2026-10-21 |
| Q-DIST-B | Delivery semantics — retries/backoff, per-target status log, "re-push latest" button rules. | distribution phase | 2026-10-21 |
| Q-DIST-C | Target roster priority + mode (repo backup vs Pages hosting) — GitHub → GitLab → SFTP → FTP? | distribution phase | 2026-10-21 |
| Q-DIST-D | React shell format spec — `content.json`/`site.json` schema, routing/404 fallback, CSP posture. | distribution phase | 2026-10-21 |
| Q-BK-A | **RESOLVED by owner (A1, decision 0039):** Editorial carries content, media, names, and every ever-published successful build with its served artifact, so numbered `/b/{n}` URLs survive in both modes; Full adds failed builds, logs, and artifacts for every successful build. | — | closed 2026-11-01 |
| Q-BK-B | **RESOLVED by owner (B3, decision 0039):** both ZIP and `.tar.gz`, selectable per export; restore auto-detects the container; one shared manifest. | — | closed 2026-11-01 |
| Q-BK-C | **RESOLVED by owner (C1, decision 0039):** on-demand, no server-side retention; Editorial streams synchronously; Full runs as a Celery job with an expiring single-use signed download. | — | closed 2026-11-01 |
| Q-BK-D | **RESOLVED by owner (D1, decision 0039):** the importer owns the restored site; unmatched identities are nulled; users, memberships, refresh tokens, and audit rows are never exported. | — | closed 2026-11-01 |
| Q-BK-E | **RESOLVED by owner (E1, decision 0039):** restore always creates a fresh Athenaeum owned by the importer; reclaim a public name only when free or tombstoned by the same user; conflicts get the standard auto-suffix; other owners' names/tombstones are never touched. | — | closed 2026-11-01 |
| Q-SM-A | **RESOLVED by owner (A1, decision 0040):** CLI `scriptorium-admin user create --email --display`, password via TTY prompt or `--password-stdin`; no open registration, no env secrets. | — | closed 2026-11-03 |
| Q-SM-B | **RESOLVED by owner (B1, decision 0040):** `user create` + `user list`; 12–1024 characters, no composition; memberships re-granted via the existing API. | — | closed 2026-11-03 |
| Q-SM-C | **RESOLVED by owner (C1, decision 0040):** content-only per Athenaeum; users/memberships/refresh tokens/audit are never exported; the importer owns the restored site; global tombstones for deleted Athenaeums are not carried; raw `pg_dump` + filesystem copy is the documented ops-only full-fidelity fallback. | — | closed 2026-11-03 |
| Q-SM-D | **RESOLVED by owner (D2, decision 0040):** CLI `backup export` + `restore` alongside the API, sharing the 0039 core; headless, no proxy upload limit, no Redis/Celery dependency for the CLI export. | — | closed 2026-11-03 |
| Q-SM-E | **RESOLVED by owner (E1, decision 0040):** read-only `setup` preflight (config, `SECRET_KEY`, PG18, Alembic head, roots, build Python, TLS) + next steps; never mutates state. | — | closed 2026-11-03 |
| Q-SM-F | **RESOLVED by owner (revised F-A1…F-L1, decision 0040):** app-native TLS in Gunicorn/Uvicorn on 443 plus HTTP→HTTPS `308` on 80; no reverse proxy; no plaintext app listener; local ECDSA P-384 CA + P-256 leaf; hardened TLS 1.2/1.3; daily renewal/5 versions; PEM import with validation/rollback; HSTS off by default; add `cryptography`/`uvicorn-worker`; ownership/sandbox; full TLS CLI; SAN auto-detect/overrides; built-in TLS only in V1. | — | closed 2026-11-03 |
| Q-SM-G | **RESOLVED by owner (G1, decision 0040):** maintenance-window cutover; stop old web/worker, export, restore, verify, DNS switch; keep old host for rollback. | — | closed 2026-11-03 |
| Q-SM-H | **RESOLVED by owner (H1, decision 0040):** generate a new `SECRET_KEY` on the new host; sessions re-authenticate; no secret transfer. | — | closed 2026-11-03 |
| Q-SM-I | **RESOLVED by owner (I1, decision 0040):** CLI move restore strict-fails on a live-name/other-owner-tombstone conflict; the API owner restore keeps 0039 auto-suffix; `--force` only bypasses the empty-target guard. | — | closed 2026-11-03 |
| Q-SM-J | **RESOLVED by owner (J2, decision 0040):** read-only `scriptorium-admin verify` (DB head, names/pointers, artifact manifests/jail, media hashes, TLS) plus the manual checklist. | — | closed 2026-11-03 |
| Q-SM-K | **RESOLVED by owner (K1, decision 0040):** CLI move restore refuses if any Athenaeum exists unless `--force`; `--force` never relaxes name strictness. | — | closed 2026-11-03 |
| Q-SM-L | **RESOLVED by owner (L1, decision 0040):** implement first-run/move now on current packages; M5 later adds signing/provenance/clean-install and folds the runbook into the admin guide. | — | closed 2026-11-03 |
| Q-SM-M | **RESOLVED by owner (M1, decision 0040):** shared loader for `/etc/scriptorium/config.env`, env wins, no shell evaluation; CLI sees the same roots/secret as systemd. | — | closed 2026-11-03 |
| Q-M5-A | **RESOLVED by owner (A1, decision 0042):** offline Ed25519 GPG primary + dedicated signing subkey in a protected GitHub `release` Environment secret (required reviewer, tag-only rule); primary offline for rotation. | — | closed 2026-12-18 |
| Q-M5-B | **RESOLVED by owner (B1, decision 0042):** `VERSION` single source synced to pyproject/package.json; owner-pushed annotated `vX.Y.Z` tag, tag==VERSION check + environment approval; first `v0.1.0`; manual re-run. | — | closed 2026-12-18 |
| Q-M5-C | **RESOLVED by owner (C1, decision 0042):** CycloneDX 1.6 JSON SBOM per package from cyclonedx-py 9.0.2 + cyclonedx-npm 7.0.1 + syft 1.58.0, merged with cyclonedx-cli 0.33.1. | — | closed 2026-12-18 |
| Q-M5-D | **RESOLVED by owner (D1, decision 0042):** bundle unmodified Redis 8.10.2 under RSALv2 with license/NOTICE; blocking license allowlist (MIT, BSD-2/3, Apache-2.0, ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain) + explicit Redis exception; unlisted license blocks release pending owner ruling. | — | closed 2026-12-18 |
| Q-M5-E | **RESOLVED by owner (E1, decision 0042):** GitHub OIDC attestations via `actions/attest-build-provenance` v4.2.2 + `actions/attest-sbom` v4.1.0; verify with `gh attestation verify --repo M-s-Tech4TIME/scriptorium`; no cosign in M5. | — | closed 2026-12-18 |
| Q-M5-F | **RESOLVED by owner (F1, decision 0042):** lintian 2.122.0+deb13u1 + rpmlint 2.10.0; fail on errors **and** warnings; info/pedantic logged; justified expiring allowlist enforced by CI/test. | — | closed 2026-12-18 |
| Q-M5-G | **RESOLVED by owner (G1, decision 0042; amends 0002):** four-distro gate — Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45; self-built systemd containers from official images; PG18 from PGDG; dropped EOL openSUSE Leap 15.6 and Fedora 41/43. | — | closed 2026-12-18 |
| Q-M5-H | **RESOLVED by owner (H1, decision 0042):** GitHub Releases only in M5 (deb, rpm, signed checksums, SBOMs, attestations, docs); static signed APT/YUM repo deferred per 0001 sequence. | — | closed 2026-12-18 |
| Q-M5-I | **RESOLVED by owner (I1, decision 0042):** amd64 only; arm64 documented unsupported/deferred. | — | closed 2026-12-18 |
| Q-M5-J | **RESOLVED by owner (J1, decision 0042):** `docs/admin/*.md` chapters packaged to `/usr/share/doc/scriptorium/admin/`; absorb/replace `docs/operations/*`; no new docs tooling. | — | closed 2026-12-18 |
| Q-M5-K | **RESOLVED by owner (K1, decision 0042):** detached GPG signature over `SHA256SUMS` + `rpmsign --addsign` RPM headers; `.deb` verified via signed checksums + attestation until apt repo signing; no `debsigs`. | — | closed 2026-12-18 |
| Q-M5-L | **RESOLVED by owner (L1, decision 0042):** pins nfpm 2.49.2, syft 1.58.0, cyclonedx-py 9.0.2, cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0, lintian 2.122.0+deb13u1, attest v4.2.2/v4.1.0, upload/download-artifact v7.0.2/v8.0.2; all actions SHA-pinned; validate before commit. | — | closed 2026-12-18 |
| Q-M5-M | **RESOLVED by owner (M1, decision 0042):** full build + SBOM + lint + clean-install ×4 matrix on every push/PR with caching. | — | closed 2026-12-18 |

Notes: Q-SERVE/Q-DIST wording was drafted by the assistant from the
owner's rulings (placement + concepts ratified 2026-10-21, see decision
0026 phase-boundary section) — the owner may edit wording before any
resolution. Q-DIST-A…D remain open and parked for the distribution phase.

**Native tables program (decision 0057, approved 2027-01-01 — docs-only;
implementation not started):** the binding record is
`docs/decisions/0057-native-tables.md`; the research/feature matrix and
phased plan are `docs/roadmap/native-tables-plan.md`. Phase 1 is a
rectangular rich-table foundation in both RST and MyST; default cell
vertical alignment is Middle; D14 `baseline` becomes `middle` when
implemented. **Q-TABLE-C** blocks Phase 1 coding only: exact sizing
grids/bounds, caption bound, metadata grammar/keys, static class names,
and table alignment domain are not yet owner-approved (approved
principles/caps: 20 columns, 200 rows, 4,000 cells; static responsive
classes; reserved `sd-cell` comments; no inline styles). **Q-TABLE-B**
blocks Phase 2 advanced formatting only (required, not deferred): named
table-style library/options, banding, borders, and cell margins/padding,
theme-token driven with no free colour choice; exact catalog/presets/
grids/source/UI need approval. Colour-aware table presentation (shading,
text/border colours, palette) is Phase 4, blocked until Scriptorium has
a deliberate editorial colour system (not yet planned). **Q-TABLE-A**
blocks Phase 3 only: spans/merge/split are mandatory and committed, with
RST grid tables proven viable and required as floor if MyST cannot
viably represent spans; MyST adaptation research and owner ruling open
immediately after Phase 1 is green. No table code/schema/conversion/
dependency/CSS/extension/CSP change has been made; M5 remains paused
under 0042.

**Server move/first-run (Q-SM-A…M): RESOLVED by owner 2026-11-03 and
implemented 2026-11-04 (decision 0040).** The approved plan is
`docs/roadmap/server-move-plan.md`; operator runbooks are
`docs/operations/server-move.md` and `docs/operations/tls.md`. No
implementation remains blocked by these questions.

M4-C2/C3 edge cases — RESOLVED by owner 2026-10-21 (**A/A/A**, recorded
in 0026 §Edge rulings): empty Athenaeum → 422 refusal; empty grimoire →
skipped + log note; one build at a time per Athenaeum, trigger while
queued/running → 409.

**Curated default theme base — RESOLVED (owner 2026-10-21, decision
0027):** Scriptorium's own from-scratch theme with full engine
inheritance (incl. vendored engine JS, pinned DOM contracts). The
design baseline (tokens, icons, palette, copy script) landed 2026-10-22
via decision 0028 and the owner's sheet approval; C3.5 code follows.
See 0027 + 0028.

**Serving questions Q-SERVE-A…E are RESOLVED (owner A2/B3/C1/D1/E2,
decision 0035) and implemented. URL durability was approved separately
(A1/B1/C1/D1/E1/F1, decision 0036) and implemented. Distribution
questions Q-DIST-A…D remain OPEN and parked in their table rows above.**

**SEO phase (owner-requested 2026-10-28, not an open question yet):** the
owner wants a dedicated, fully detailed SEO plan later; every SEO
feature/attribute must be user-controllable per Athenaeum in the editorial
panel. Canonical host/channel, robots/sitemap, structured data, and social
metadata are undecided. Do not implement before the plan and owner
rulings. Sequencing relative to distribution is not ruled; recommended
URL durability → SEO → distribution.

**Standing Rule 8 (approved 2026-10-24):** the owner approved the
Regression Integrity rule as written; it is not an open question. The
next theme batch (0034) is the first change executed under it.

**0032 search scope (not an open question):** the owner approved
client-side on-demand sectioning with ~10 candidate folios and
progressive render; a build-time section index is the documented scale
upgrade, deferred. `searchtools.js` stays in the vendored asset set
(0027) although no page loads it — removing it would reopen 0027 and is
not part of this tranche.

**Design-baseline sub-items (all RESOLVED 2026-10-22, decision 0028, no
open remainder):** single fixed scheme (D3 supersedes D2), no logo file
v1 (`--sd-wordmark` hook reserved), icon breadth across the artifact
surface, category labels all-caps bold verdigris (D15 owner-revision),
Tabler inline-sprite icons (CDN loader eliminated), custom Pygments
style, first-party copy script, zero asset-injecting extensions v1,
uniform `--sd-page-ink` callout body ink. A future second color scheme
(`[data-theme]`) is its own later ruling, not an open question here.

**Page-level path aliases (0041): RESOLVED and implemented 2026-12-18.**
The owner-approved contract amends 0036 B1 only; see
`docs/decisions/0041-page-path-aliases.md` and
`docs/roadmap/page-aliases-plan.md`. No alias question remains open;
manual alias management, page tombstones, and SEO policy remain out of
scope/later phases.

**M5 packaging/hardening (Q-M5-A…M, asked and resolved 2026-12-18):
RESOLVED by owner as recommended (A1/B1/C1/D1/E1/F1/G1/H1/I1/J1/K1/L1/M1,
decision 0042).** The binding record is
`docs/decisions/0042-m5-signed-packages.md`; the approved implementation
plan is `docs/roadmap/m5-packaging-plan.md`. Decision 0042 amends 0002's
distro baseline (Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL 9
proxy, Fedora 45). Implementation is **not started** — paused at the
owner's request to review the already-built editorial panel first. No M5
code, package metadata, workflow, or dependency pin has changed.
Deferred/separate: static signed APT/YUM repository, arm64, openSUSE
Leap 16.x/Ubuntu 26.04/RHEL 10, cosign, `debsigs`, Sphinx HTML admin
guide, Redis replacement.

**Editorial-panel review (2026-12-19/20):** feedback batch 1 is
implemented as decision 0043 (distinct code icons, icon-only Paragraph +
H1–H6 heading menu, frontend-local Inter + published `.tiptap` typography
parity). Feedback batch 2 is implemented as decision 0044 (standalone
Paragraph button beside the icon-only H1–H6 menu; dnd-kit drag/drop +
explicit keyboard organization of chapters/folios; icon-only `Back to
athenaeum` link; Athenaeum/Grimoire/chapter/folio editorial vocabulary
and approved copy; dnd-kit pins). Feedback batch 3 is implemented as
decision 0045 (Heading level → Paragraph → Admonition toolbar order;
11-kind callout editing, canonical `admonition` schema, RST/MyST
round-trip, published-theme CSS parity, and source-import hardening with
no new dependency/migration). Owner ruled the next two batches on
2026-12-21 in Plan mode: decision 0046 (code-block language selection:
curated 41-language allowlist + Code, alias normalization, searchable
combobox with manual selection only, published code chrome + copy in the
editor (no-live-coloring clause later superseded by 0049), direct exact
pin of the existing TipTap code-block extension, strict backend
validation and round-trip/theme label parity) is **implemented**;
decision 0047
(paragraph/heading text alignment incl. nested blocks, four icon-only
toolbar buttons, native `rst-class` RST/MyST round-trip, fail-loud
unsupported paragraph/heading classes, scoped theme CSS) is
**implemented**. `docs/vision.md` records the owner's living
Microsoft Word-native authoring vision with Sphinx as the engine. No new
question is open; no editorial batch beyond 0056 is currently approved;
M5 implementation remains paused under 0042 until the owner resumes it.

**Unified list marker layout (2027-01-01): RESOLVED and implemented as
decision 0056.** Owner approved the unified marker model for both ordered
and unordered lists: Option B top-level markers flush at the editable text
margin, Option 1 nested lists indent `32px` from the parent item's content
column, and a fixed `0.45em` marker-to-text gap. Both families share one
per-item two-column grid and attributes; ordered markers are left-aligned
and grow rightward pushing only their item's text; in-flow bullet masks use
matching `0.72em` boxes with first-line centering and vector mirroring
(underline `left: 0`); shared trailing/4px paragraph rhythm preserves
spacing. Narrowly supersedes only 0055's marker-layout/gutter alignment
rules and 32px list-root inset clause, preserving all other 0054/0055
contracts. CSS-only: no schema, conversion, database, migration,
dependency, Sphinx extension, inline style, or CSP change; `reversed`
ordered lists unsupported/out of scope. No open question; M5 remains paused
under 0042.

**Paragraph formatting (2026-12-24): RESOLVED and implemented as decision
0050.** The owner approved text/paragraph indentation, paragraph spacing,
and line spacing with CSS-native relative attrs on `paragraph`/`heading`
only, 155 bounded static `rst-class` classes, deterministic combined
RST/MyST export/import with fail-loud validation, published/editor CSS
parity (including additive explicit-spacing padding workaround), and
Word-like toolbar/menu/dialog controls. Aspirational continuous vs
paginated/page-layout/A4/margins/headers-footers/page-breaks/print/PDF
direction is recorded in `docs/vision.md` only. Deferred at 0050:
same-style spacing checkbox, Exactly/At least line-spacing modes,
pagination controls, and all page-layout/print/PDF implementation.
Paragraph formatting refinements (0051, below) later approved and
implemented Exactly/At least plus the toolbar/menu/dialog changes; the
same-style checkbox and page-layout/print/PDF remain unapproved. No open
question; M5 remains paused under 0042.

**List rendering refinements (2026-12-31): RESOLVED and implemented as
decision 0055 (marker-layout/gutter clauses later superseded by 0056).**
Owner approved the list rendering refinements and ruled that ordered
markers must remain inside the editorial area and push text right for the
entire ordered-list feature (left overflow and padding widening rejected).
First-party SVG masks for all 15 bullet styles shared with gallery
previews; uniform optical sizing/first-line centering; vector
bold/italic/underline marker mirroring; collapse-equivalent list spacing;
unified 30px bordered split-button shell with visible divider and active
fill. Narrowly supersedes only 0054's bullet glyph rendering, marker
geometry/layout, and split-button styling clauses, preserving all other
0054 contracts. No schema, conversion, database, migration, dependency,
inline style, or CSP change (existing `img-src 'self' data:` covers SVG
data-URI masks); `reversed` ordered lists unsupported/out of scope. No
open question; M5 remains paused under 0042.

**Ordered and unordered list style library (2026-12-29): RESOLVED and
implemented as decision 0054.** Owner approved the consolidated full-stack
plan and ruled that automatic marker cycling follows overall list depth
(counting any list ancestor including mixed bullet/ordered nesting). The
approved contract covers canonical optional `listStyle` on
`bulletList`/`orderedList` only (absent = automatic; explicit defaults
stored), 15 bullet and 15 ordered family/delimiter tokens with
`sd-list-*` classes, native RST/MyST import/export with representability
fallbacks, authoritative class validation, the trusted first-party
`scriptorium_lists` Sphinx extension (derived classes/depth/marker
formatting/`role="list"`), split-button editor controls with accessible
Word-style gallery (`Recent`, library grids, `None`), multi-level
exact-style application, `None` unwrap caret preservation, marker
bold/italic/underline mirroring, and shared `.tiptap`/`.sd-article` CSS
parity. No open question; no database migration, new dependency, inline
style, CSP change, or unrelated behavior change; M5 remains paused under
0042. (Rendering refinements to these clauses are recorded separately as
decision 0055.)

**Editorial UI feedback corrections (2026-12-27): RESOLVED and
implemented as decision 0053.** Owner approved the editorial UI feedback
batch: official Tabler `IconMenuDeep` Special Indent trigger replacing the
local glyph; Contents panel fixed header + scrollable body and
published-sidebar-style collapse/expand with persisted editor-scoped
`localStorage` state, focus handoff, floating expand overlay (loading/
empty/document-error included), and narrow stacked panel unchanged with
hidden toggles; Paragraph dialog ~720px two-column desktop/single-column
narrow with fixed per-field hint/error slots (approved persistent hints,
exact existing validation messages as `role="alert"` on error), and
symmetric section-divider spacing. Narrowly supersedes only 0052's custom
Special Indent glyph clause and refines 0050/0051 dialog presentation.
No open question; frontend-only/UI-only, no schema/backend/conversion/
migration/dependency/published-theme/Sphinx extension/inline style/CSP
change; M5 remains paused under 0042.

**Paragraph formatting toolbar corrections (2026-12-26): RESOLVED and
implemented as decision 0052 (editorial-panel corrections 1–5).**
Approves the custom Tabler-style first-line-indent Special Indent trigger
glyph, toolbar order Decrease paragraph indent → Increase paragraph
indent → Special indent → Line and paragraph spacing, Special Indent
active styling matching other active controls and actual uniform
selection state, Special Indent menu surface matching the spacing menu,
and non-modal editor toolbar dropdowns (page wheel/touchpad scroll stays
available while open; outside clicks close retaining clicked-target
focus; Escape/item selection/trigger close restore editor focus). Narrowly
supersedes only 0051's toolbar-order clause while preserving all other
0051/0050/0047 contracts and default metrics. No open question; UI-only,
no schema/backend/conversion/migration/dependency/stylesheet/published-
theme/Sphinx extension/inline style/CSP change; M5 remains paused under
0042.

**Paragraph formatting refinements (2026-12-25): RESOLVED and implemented
as decision 0051 (editorial feedback 1–5).** Approves dynamic Add/Remove
spacing toggles, toolbar order Decrease → Special indent quick menu →
Increase → Line and paragraph spacing menu with standalone dialog button
removed (dialog via `Line Spacing Options…`), Word-style line-spacing
modes with `At`, mutually exclusive `lineHeightAtLeast`/`lineHeightExact`
(0.25–4 rem, 0.25 steps; 155 → 187 static classes), `Exactly` rem CSS and
`At least` `max(<value>rem, 1.2em)` approximation, multi-block nested
alignment in one undoable transaction with uniform-only active state, and
the living owner-governed defaults principle (preserving existing
default metrics; new controls opt-in; default changes require
owner-approved decision/docs/tests/changelog). Supersedes only 0050's
deferred Exactly/At least and toolbar/menu/dialog clauses while preserving
all other 0047/0050 contracts. No open question; no migration/new
dependency/Sphinx extension/inline style/CSP change; M5 remains paused
under 0042.

**Live code-block highlighting (2026-12-23/24): RESOLVED and implemented
as decision 0049.** The owner approved server-side pinned Pygments 2.21.0 +
`ScriptoriumStyle` tokenization behind authenticated `POST
/api/v1/highlight` returning inert JSON token segments, frontend
ProseMirror decorations, 120 ms debounce, 100,000-character cap,
stale-response ignoring, plain-text fallback, JSON-only/422 behavior, and
a direct exact Pygments pin, superseding only 0046's no-live-editor-coloring
clause. Published artifacts remain static with build-time Pygments and no
API dependency; no DB/migration/detection/new frontend package. No open
question; M5 remains paused under 0042.

**Security dependency update (2026-12-22): RESOLVED by owner as the full
security update option (decision 0048).** Owner approved parse5 lock-only
8.0.1→8.1.1 and the compatible engine update docutils 0.22.4→0.23.2,
myst-parser 5.1.0→5.2.1, markdown-it-py 4.2.0→4.4.0, mdit-py-plugins
0.6.1→0.8.0 across app/prod/build locks, full local gates and docutils
probe, with audit gates remaining blocking and no suppressions. No open
question; 0047 text alignment is implemented; M5 remains paused under
0042.

**Backup/restore (Q-BK-A…E, asked 2026-10-31): RESOLVED by owner
2026-11-01 (A1/B3/C1/D1/E1, decision 0039) and implemented.** Editorial
and Full both preserve numbered `/b/{n}/` URLs; ZIP and `.tar.gz` are both
supported; Full is async with no retention; the importer owns the restored
site with unmatched identities nulled; restore creates a fresh Athenaeum
and reclaims only free or same-user-tombstoned names. The server-move/
first-run + built-in TLS phase (Q-SM-A…M, decision 0040) and page-level
path aliases (0041) are implemented; M5 is decided/approved but paused
before implementation; distribution and the dedicated SEO phase remain
later phases.
