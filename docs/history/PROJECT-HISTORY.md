# Project history — Scriptorium from bootstrap to 2026-12-31

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

This is the long-form, project-wide record. It complements, and never
replaces, the numbered decisions, changelogs, and the brain. When this
page and a decision disagree, the decision wins; when this page and the
code disagree, the code plus its tests win and this page is corrected.

## 1. What Scriptorium is

Scriptorium is a self-hosted documentation platform. An owner writes in a
browser WYSIWYG editor (TipTap), the server stores canonical TipTap JSON,
converts it to valid Sphinx source (RST by default, MyST opt-in), builds a
portable static site in an isolated Sphinx environment, and serves the
result at durable public URLs.

The product hierarchy is:

```text
user → Athenaeums (libraries) → categories (sections) → grimoires (books)
     → chapters/folios (tree nodes) → documents (TipTap JSON + history)
```

An Athenaeum is the publication and sharing unit. Each successful build
is an immutable numbered artifact; owners publish it to `latest` and/or
`stable`, and every ever-published build keeps its numbered URL.

V1 is deliberately bounded: images/GIF only (no video/audio/attachments),
no distribution, no SEO implementation until a dedicated plan and owner
rulings, and no reverse proxy in the built-in TLS contract. Page-level
path aliases are implemented (0041) for `latest`/`stable` only, without
manual alias management or page tombstones. M5 packaging/hardening
decisions Q-M5-A…M are approved and recorded in decision 0042 (amending
0002's distro baseline to Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL
9 proxy, Fedora 45), but M5 implementation is paused pending owner review
of the already-built editorial panel; no M5 code, workflow, package
metadata, or dependency pin has changed. During that review, editorial
feedback batch 1 (0043) is implemented: distinct inline-code/code-block
icons, an icon-only Radix heading menu for Paragraph + H1–H6 with heading
levels expanded to 1–6, locally vendored Inter faces, and editor `.tiptap`
typography mirrored to the published `.sd-article` surface. Feedback batch
2 (0044) is also implemented: a standalone Paragraph button beside the
icon-only H1–H6 heading menu; drag-and-drop and explicit keyboard
organization for chapters/folios via `@dnd-kit/core@6.3.1`,
`@dnd-kit/sortable@10.0.0`, and `@dnd-kit/utilities@3.2.2` (MIT); an
icon-only back link to the parent athenaeum; and editorial vocabulary
(Athenaeum/Grimoire/chapter/folio) across editorial UI copy. Feedback
batch 3 (0045) is also implemented: toolbar order is Heading level →
Paragraph → Admonition; all 11 published callout kinds use one canonical
`admonition` node with RST/MyST round-trips, nested/list/quote/code/image/
CJK coverage, editor insert/convert/remove plus generic title validation
and static read-only titles, and published-theme CSS parity; source
import disables file insertion/raw directives, rejects `{eval-rst}`, and
fails on warning-level messages. Code-block language selection (0046) is
also implemented: a curated 41-language allowlist + Code with approved
friendly labels and 15 source aliases (`text`→Code), strict canonical/
import/export validation with fail-loud `422`, a searchable manual-only
language combobox in published-style `.sd-cb` editor chrome with copy
button (no-live-coloring clause later superseded by 0049), published-theme
label parity, and the already-installed
`@tiptap/extension-code-block@3.32.1` promoted to a direct exact pin.
Prerequisite security dependency update (0048) is also
implemented: docutils/MyST engine set updated to docutils 0.23.2,
myst-parser 5.2.1, markdown-it-py 4.4.0, mdit-py-plugins 0.8.0 across
app/prod/build locks, frontend dev/test lock parse5 8.0.1→8.1.1 with
entities 9.0.0, build-venv/probe/tests updated, audit gates blocking
with no suppressions. Text alignment (0047) is also implemented:
paragraph/heading alignment including nested blocks via four icon-only
toolbar buttons, canonical `textAlign` with `left` omitted and fail-loud
validation, RST `.. rst-class:: sd-align-*` / MyST fenced `{rst-class}`
round-trips, fail-loud conflicting/unknown paragraph/heading classes,
and scoped published/editor CSS. Live code-block highlighting (0049) is
also implemented: server-side pinned Pygments 2.21.0 + `ScriptoriumStyle`
behind authenticated no-DB `POST /api/v1/highlight` returning inert JSON
`{text, class}` token segments (exact canonical 41-language allowlist,
100,000-character cap, `422` rejects, no detection/HTML), with the frontend
ProseMirror decoration plugin (120 ms debounce, stale-response ignore,
plain-text fallback, response language/text/class validation, load/typing/
language-change/read-only highlighting, meta-only transactions preserving
canonical plain-text JSON/selection/copy/undo-redo/dirty/save) and all 56
published Pygments token selectors mirrored under `.tiptap .sd-cb`;
published artifacts remain static with build-time Pygments and no API
dependency. Paragraph formatting (0050) is also implemented:
CSS-native relative indentation, paragraph spacing, and line spacing on
paragraphs/headings only (`indentStart`, `indentEnd`, `textIndent`,
`spaceBefore`, `spaceAfter`, `lineHeight`) with fail-loud `422`
validation, 155 static `rst-class` utility classes, deterministic combined
RST/MyST directives, scoped published/editor CSS parity with an additive
explicit-spacing workaround, and Word-like toolbar/menu/dialog controls
(quick indent, line/paragraph spacing menu, Indentation/Spacing dialog
with mixed/edit-only/reset/validation/focus behavior). The vision adds
the aspirational continuous-vs-paginated/page-layout/A4/margins/headers-
footers/page-breaks/print/PDF direction without approving or implementing
it. No migration, new dependency, Sphinx extension, inline style, or CSP
change. No M5 implementation has started. Paragraph formatting
refinements (0051) are also implemented: dynamic Add/Remove spacing
toggles, revised toolbar order with a Special Indent quick menu and no
standalone dialog button (dialog via `Line Spacing Options…`), Word-style
line-spacing modes (`Theme default`, `Single`, `1.5 lines`, `Double`,
`At least`, `Exactly`, `Multiple`) with `At`, mutually exclusive
`lineHeightAtLeast`/`lineHeightExact` rem attrs (0.25–4 rem; 155 → 187
static classes), `Exactly` rem CSS and documented `At least`
`max(<value>rem, 1.2em)` approximation, multi-block nested alignment in
one undoable transaction with uniform-only active state, and the
living owner-governed defaults principle preserving body 17px/1.65,
heading 1.25/existing margins, existing paragraph/list/quote margins,
zero default indentation/text-indent, left alignment, Special Indent
None, and theme-default line spacing. Decision 0051 supersedes only
0050's deferred Exactly/At least clauses and toolbar/menu/dialog clauses;
all other 0047/0050 contracts remain preserved. No migration, new
dependency, Sphinx extension, inline style, or CSP change. Paragraph
formatting toolbar corrections (0052) are also implemented: custom
Tabler-style first-line-indent Special Indent glyph, toolbar order
Decrease → Increase → Special indent → Line and paragraph spacing,
Special Indent trigger active styling matching other active controls and
uniform selection state, Special Indent menu surface parity with the
spacing menu, and non-modal toolbar dropdowns so editorial-page
wheel/touchpad scrolling works while open with outside clicks closing
and retaining clicked-target focus (Escape/item selection/trigger close
restore editor focus). Decision 0052 narrowly supersedes only 0051's
toolbar-order clause and is UI-only; no schema, backend, migration,
dependency, stylesheet, Sphinx extension, inline style, or CSP change.
Editorial UI feedback corrections (0053) are also implemented: the Special
Indent trigger uses the official Tabler `IconMenuDeep` icon (replacing the
local custom glyph), the Contents panel has a fixed `.tree-head` with
scrollable `.tree-body` and published-sidebar-style collapse/expand
persisted in editor-scoped `localStorage` with focus handoff and a floating
expand overlay available in loading/empty/document-error states (stacked
panel preserved with hidden toggles at ≤760px), and the Paragraph
formatting dialog is widened to ~720px with two-column desktop/single-column
narrow layout, fixed per-field hint/error slots switching to exact
validation alerts without layout shift, and symmetric section-divider
spacing. Decision 0053 narrowly supersedes only 0052's custom Special Indent
glyph clause and is frontend-only/UI-only; no schema, backend, conversion,
migration, dependency, published-theme, Sphinx extension, inline style, or
CSP change. The owner's companion craft ethos is recorded in
`docs/ethos.md` (2026-12-28, docs-only): Scriptorium values unique, niche
usability, accessibility, and feature enrichment most when it closes a real
gap or bridges two things that should have been connected, and takes no
shortcuts — those bridges are built perfectly, natively, efficiently, and
robustly. It sits beside the vision and is explicitly not a Standing Rule,
numbered principle, or gate. Ordered and unordered list styling (0054) is
implemented: canonical optional `listStyle` on `bulletList`/`orderedList`
only (absent means automatic overall-depth cycling; explicit defaults
stored), 15 bullet and 15 ordered family/delimiter styles with
`sd-list-*` source/theme classes, native RST/MyST import/export for all 15
ordered formats and starts with documented class + numeric fallbacks,
authoritative classes with fail-loud conflicts/unknown/wrong-type
validation (unrelated non-`sd-list-*` classes ignored per 0047), the
trusted first-party `scriptorium_lists` Sphinx extension deriving
published classes/depth/marker-formatting classes and `role="list"`,
split-button editor controls with an accessible Word-style gallery
(`Recent`, library grid, and `None`), multi-level exact-style application,
`None` unwrapping preserving selection/caret, overall-depth automatic
cycling (bullets disc → circle → square; ordered decimal → lower-alpha →
lower-roman), marker bold/italic/underline mirroring for uniformly marked
first paragraphs, browser-local Recent storage
(`scriptorium-editor-recent-list-styles`), and shared `.tiptap`/
`.sd-article` CSS parity. No database migration, new dependency, inline
style, or CSP change; combined-inline-mark fail-loud export behavior
(0017) remains unchanged. List rendering refinements (0055) are
implemented, narrowly superseding only 0054's bullet glyph rendering,
marker geometry/layout, and split-button styling: all 15 bullet styles
render from first-party 16×16 SVG data-URI masks shared by editor,
published markers, and masked gallery previews with uniform optical
sizing/centering and vector bold/italic/underline mirroring; spacing
remains collapse-equivalent; split buttons share a unified 30px bordered
shell with a visible divider and active fill. List marker layout (0056)
is implemented, narrowly superseding only 0055's marker-layout/gutter
alignment rules: both unordered and ordered lists share one per-item
two-column grid with top-level markers flush at the editable text margin,
each item's own `max-content` marker cell followed by a fixed `0.45em` gap
and text column, left-aligned ordered markers that grow rightward with
explicit `counter-increment: list-item` (`reversed` unsupported/out of
scope), in-flow bullet mask boxes with first-line centering and underline
`left: 0`, nested lists of either type indenting `32px` from the parent
item's text column, and shared trailing/4px paragraph rhythm. CSS/UI-only:
no schema, conversion, database, migration, dependency, Sphinx extension,
inline style, or CSP change; M5 remains paused under 0042. Native tables
(0057, 2027-01-01, docs-only — implementation not started) are approved
as a committed full-stack program inspired by Microsoft Word under the
recorded principle "Word is the floor, not the ceiling": Phase 1 core
rectangular rich tables in RST and MyST with a canonical
table/row/cell/header model (default vertical alignment Middle, existing
paragraph `textAlign` for horizontal alignment, static responsive sizing
classes, reserved invisible `sd-cell` metadata comments, deterministic
`list-table` conversion, consolidated `scriptorium_theme` Sphinx
translator with semantic accessible CSP-safe HTML/CSS, official TipTap
`3.32.1` table packages plus local NodeView/resizing and Word-like
controls/accessibility); Phase 2 required theme-token advanced formatting
(style library/options, banding, borders, cell margins/padding; no free
colour choice); Phase 3 mandatory committed spans/merge/split with MyST
research/ruling and RST grid-table fallback; Phase 4 colour-aware
presentation after an editorial colour system. The existing 0017 table
exclusion is amended only for this approved program; no table code,
schema, conversion, dependency, CSS, Sphinx extension, inline style, or
CSP change exists yet, and Q-TABLE-C/A/B govern implementation gates.
M5 remains paused under 0042.

## 2. Source-of-truth hierarchy

1. `docs/decisions/0001-*.md` … `0057-*.md` — binding owner rulings.
2. `docs/brain/DECISIONS-INDEX.md` — one-line index and status.
3. `docs/changelog/*.md` — what each tranche changed.
4. `docs/brain/CURRENT-STATE.md` + `HANDOFF.md` — live resume state.
5. `docs/technology/` + `docs/architecture/` — current technical contracts.
6. `docs/operations/` — install, TLS, server-move runbooks.
7. `docs/vision.md` + `docs/ethos.md` — living product vision and craft
   ethos (a compass, not binding rules).
8. This history — narrative and migration context.

## 3. Timeline

| Date | Tranche | Decision(s) | Representative commits | Outcome |
|---|---|---|---|---|
| 2026-10-16 | M0 foundation | 0001–0011 | `9d82519`, `d21dbc8` | Monorepo, AGENTS/docs/brain, pins/locks, CI skeleton, nfpm skeleton, dev compose |
| 2026-10-16 | Repo bootstrap / re-root | 0012–0016 | `03f9466`, `deb5eb1`, `394405f` | Repo rooted at `scriptorium/`, proprietary NOTICE, public-for-CI, ff-only `main`/`dev`, authorship, Rule 7 |
| 2026-10-16 | M1 schema + auth | 0008/0009 | `5ba2fdd`, `2539391` | Migrations, Argon2id, JWT, RBAC, IDOR tests, audit |
| 2026-10-19/20 | M2 conversion + refresh store | 0017 | `ba153e9`, `d5fb5cc`, `be1a220` | TipTap↔RST/MyST round-trip, refresh-token families with reuse burn |
| 2026-10-20 | M3 auth API + rate limit | 0018/0019 | `d9640c8`, `f0092f6` | Login/refresh/logout, Redis fixed-window login limiting (fail-closed) |
| 2026-10-20/21 | M3 hierarchy + slugs | 0018/0020/0021/0022 | `4b57c82`, `9fe1280`, `ab688dc` | Athenaeums, categories, grimoires, members, renamable slugs, folio/chapter vocabulary |
| 2026-10-21 | M3 tree/documents/duplication | 0023/0024/0025 | `3fbe4f8`, `5d8d08f`, `5b5dee1` | Tree CRUD/reorder, document versioning/history/import, deep grimoire copy |
| 2026-10-21/24 | M4 build design → C4 | 0026 | `2aed3ef`, `3a15b52`, `c6c407d`, `1add6c8` | Per-Athenaeum numbered builds, deterministic sourcegen, sandboxed Sphinx/Celery, isolated build venv |
| 2026-10-22/24 | Theme | 0027–0034 | `52a2124`, `556bbce`, `b15446f`, `2680738` | Own from-scratch theme, design baseline, four feedback passes, Standing Rule 8 |
| 2026-10-25 | Serving | 0035 | `6169696` | Immutable numbered artifacts, `latest`/`stable`, private default, manifest CSP, custom CSS |
| 2026-10-28 | URL durability | 0036 | `be5af83` | Owner-renamable public names, permanent aliases/tombstones, `308` after auth |
| 2026-10-30 | Stack upgrade | 0037 | `9d645e3` | Python 3.14.10 bundled, Node 26.13.0 LTS, Sphinx 9.2.0, Redis 8.10.2, current pins |
| 2026-10-31 | Editor/content completion | 0038 | `476dfff` | V1 React app, TipTap surface, tree/history/import, image/GIF media, build media copy |
| 2026-11-01 | Backup/restore | 0039 | `31ac99d`, `55276ff` | Editorial/Full ZIP/`.tar.gz`, validated restore, numbered URL preservation, Full jobs |
| 2026-11-03 | Server-move plan | Q-SM-A…M | `6e53875` | Plan + questions only; no implementation before rulings |
| 2026-11-04 | Server move/first-run + built-in TLS | 0040 | `f7f6d06`, `09850d6` | CLI first-run/move/verify, shared config, native HTTPS + redirect, local CA lifecycle, ownership/sandbox, runbooks |
| 2026-12-18 | Page-level path aliases | 0041 | `4e1bf16` + `0a4685f` | Migration `0011pagealiases`, automatic alias history, `latest`/`stable` relative `308` fallback, backup/restore/verify support |
| 2026-12-18 | M5 packaging/hardening decisions | 0042 | `557d889` | Q-M5-A…M rulings + plan recorded; 0002 distro baseline refreshed; implementation paused pending owner editorial-panel review |
| 2026-12-19 | Editorial panel feedback batch 1 | 0043 | `e8773eb` | Distinct code/code-block icons, icon-only H1–H6 heading menu, heading levels 1–6, frontend-vendored Inter + published `.tiptap` typography parity; M5 remains paused |
| 2026-12-19 | Editorial panel feedback batch 2 | 0044 | `b95c8fb` | Standalone Paragraph button beside icon-only H1–H6 menu, dnd-kit drag/drop + keyboard tree organization, icon-only athenaeum back link, editorial vocabulary; dnd-kit pins; M5 remains paused |
| 2026-12-20 | Editorial panel feedback batch 3 | 0045 | `278b76d` | Heading→Paragraph→Admonition toolbar; 11-kind callout editing + RST/MyST round-trip + theme CSS parity; import hardening (disabled file insertion/raw, warning-level failure); no new dependency/migration; M5 remains paused |
| 2026-12-21 | Code-block language selection | 0046 | `192ae17` | Curated 41-language allowlist + Code; source alias/case normalization + `text`→Code; strict canonical/import/export validation/422; searchable manual combobox in mirrored published code chrome with copy, no editor syntax coloring; theme label parity; direct pin of existing `@tiptap/extension-code-block@3.32.1`; no migration; M5 remains paused |
| 2026-12-22 | Text alignment | 0047 | `b47a107`, `39c866e`, `abf8ef5` | Paragraph/heading alignment incl. nested blocks via four icon-only toolbar buttons (`Left align`, `Center align`, `Right align`, `Justify`) with `aria-pressed`; canonical `textAlign` `left|center|right|justify` with `left` omitted and fail-loud 422; RST/MyST `rst-class` round-trip; `sd-align-left` normalizes, conflicting/unknown paragraph/heading classes fail loudly; scoped published/editor CSS; local TipTap extension, no migration/new dependency; importer heading-level fix disclosed; M5 remains paused |
| 2026-12-22 | Security dependency update | 0048 | `ee29627` | Owner-approved full update: parse5 8.0.1→8.1.1 + entities 9.0.0 lock-only; docutils 0.22.4→0.23.2, myst-parser 5.1.0→5.2.1, markdown-it-py 4.2.0→4.4.0, mdit-py-plugins 0.6.1→0.8.0 across app/prod/build locks; build-venv/probe/test updated; audits blocking with no suppressions; no migration; M5 remains paused |
| 2026-12-24 | Live code-block highlighting | 0049 | `4baa28f` | Owner-approved server-side pinned Pygments 2.21.0 + `ScriptoriumStyle` behind authenticated no-DB `POST /api/v1/highlight` returning inert JSON `{text, class}` segments (canonical 41 languages, 100k cap, 422 rejects, no detection) and frontend ProseMirror decorations with 120 ms debounce/stale-response ignore/plain-text fallback/meta-only transactions; direct exact Pygments backend pin; 56 published token selectors mirrored under `.tiptap .sd-cb`; published artifacts stay static with no API dependency; supersedes only 0046's no-live-coloring clause; no migration/new frontend package; M5 remains paused |
| 2026-12-24 | Paragraph formatting | 0050 | `25f86b5` | Owner-approved CSS-native relative paragraph/heading indentation, spacing, and line-height attrs on bounded grids/ranges with fail-loud `ConversionError`/`422`; 155 static `rst-class` utility classes; deterministic combined RST/MyST directives; scoped published/editor CSS parity with additive explicit-spacing padding workaround; Word-like toolbar/menu/dialog controls (quick indent, line/paragraph spacing menu, Indentation/Spacing dialog with mixed/edit-only/reset/validation/focus/read-only); aspirational page-layout/print/PDF vision only; no migration/new dependency/Sphinx extension/CSP change; M5 remains paused |
| 2026-12-25 | Paragraph formatting refinements | 0051 | `9e2afa9` | Owner-approved dynamic Add/Remove spacing toggles; toolbar order Decrease → Special indent quick menu → Increase → Line and paragraph spacing menu with standalone dialog button removed (dialog via `Line Spacing Options…`); Word-style line-spacing modes with `At` defaults/enable/clearing; mutually exclusive `lineHeightAtLeast`/`lineHeightExact` rem attrs (0.25–4 rem, 0.25 steps; 155 → 187 static classes), `Exactly` rem CSS and `At least` `max(<value>rem, 1.2em)` approximation; multi-block nested alignment in one undoable transaction with uniform-only active state; living owner-governed defaults recorded in 0051/vision while preserving existing defaults/metrics; supersedes only 0050's deferred Exactly/At least and toolbar/menu/dialog clauses; no migration/new dependency/Sphinx extension/inline style/CSP change; M5 remains paused |
| 2026-12-26 | Paragraph formatting toolbar corrections | 0052 | `f1c2193` + `db802f6`, `4c56fb3`, `de14766` | Owner-approved corrections: custom Tabler-style first-line-indent Special Indent glyph; toolbar order Decrease → Increase → Special indent → Line and paragraph spacing; Special Indent active styling matching other active controls and actual uniform selection state; Special Indent menu surface matching spacing menu; all four toolbar dropdowns non-modal with page scrolling available while open, outside click close retaining clicked-target focus, and Escape/item/trigger close restoring editor focus; CSS parity regression tests; test-only async menu-close race fixes after CI exposed the timing race and a test-only code-block language popover wait fix after post-promotion main CI exposed the same close-auto-focus race; UI-only, no schema/backend/migration/package/stylesheet/Sphinx extension/inline style/CSP change; M5 remains paused |
| 2026-12-27 | Editorial UI feedback corrections | 0053 | `308cf7c` | Owner-approved corrections: official Tabler `IconMenuDeep` replaces local Special Indent glyph; Contents panel fixed `.tree-head` + scrollable `.tree-body`; published-sidebar-style collapse/expand with persisted editor-scoped `localStorage` state, focus handoff, floating expand overlay in loading/empty/document-error states, and stacked panel preserved with hidden toggles at ≤760px; Paragraph dialog ~720px two-column desktop/single-column narrow, fixed per-field hint/error slots with exact validation alerts, symmetric divider spacing; frontend-only/UI-only, no schema/backend/migration/package/published-theme/Sphinx extension/inline style/CSP change; M5 remains paused |
| 2026-12-29 | Ordered and unordered list style library | 0054 | `aa8fef5` | Owner-approved full-stack plan + overall-depth auto-cycling ruling: canonical `listStyle` on `bulletList`/`orderedList` only (absent = automatic, explicit defaults stored), 15 bullet + 15 ordered family/delimiter tokens with `sd-list-*` classes, native RST/MyST import/export with starts and documented fallbacks, authoritative classes with fail-loud conflicts/unknown/wrong-type validation, trusted first-party `scriptorium_lists` Sphinx extension (derived classes/depth/marker formatting/`role="list"`), split-button editor controls with accessible gallery/Recent/`None`, `None` unwrap preserving selection/caret, overall-depth auto cycling, marker bold/italic/underline mirroring, shared CSS parity; no migration/new dependency/inline style/CSP change; M5 remains paused |
| 2026-12-31 | List rendering refinements | 0055 | `c8f38af` | Owner-approved rendering refinements narrowly superseding only 0054's bullet glyph rendering, marker geometry/layout, and split-button styling: first-party SVG bullet masks for all 15 styles shared by editor/published markers and masked gallery previews with uniform sizing/centering and vector marker formatting; ordered markers in an in-flow grid/subgrid column inside the editorial area, sized to the widest marker and pushing text right (explicit `counter-increment: list-item`; `reversed` unsupported/out of scope); collapse-equivalent spacing; unified 30px bordered split-button shell with visible divider and active fill; CSS/UI-only, no schema/conversion/migration/dependency/inline style/CSP change; M5 remains paused |
| 2027-01-01 | Unified list marker layout | 0056 | `82e283e` | Owner-approved unified marker layout narrowly superseding only 0055's marker-layout/gutter alignment rules: both list families share one per-item two-column grid with top-level markers flush at the editable text margin (no list-root inset), each item's own `max-content` marker cell and fixed `0.45em` gap, left-aligned ordered markers growing rightward with explicit `counter-increment: list-item` (`reversed` unsupported/out of scope), in-flow bullet mask `0.72em` box with first-line centering and underline `left: 0`, nested lists of either type indenting `32px` from the parent item's text column, shared trailing/4px paragraph rhythm; CSS-only, no schema/conversion/migration/dependency/Sphinx-extension/inline style/CSP change; M5 remains paused under 0042 |
| 2027-01-01 | Native tables program (approved, docs-only) | 0057 | `8c8302b` | Owner approved the full native tables program after Word/RST/MyST/Sphinx/editor research: R1–R8 Option A, R9 owner override Middle; "Word is the floor, not the ceiling" principle; amends 0017 table exclusion; Phase 1 core rectangular rich tables in RST/MyST (static responsive sizing classes, reserved `sd-cell` metadata comments, consolidated `scriptorium_theme` Sphinx translator, semantic accessible CSP-safe static HTML/CSS, D14 `baseline`→`middle` when implemented, TipTap 3.32.1 table packages + local NodeView/resizing, Word-like Word UI/keyboard/accessibility); Phase 2 required theme-token advanced formatting (style library, banding, borders, cell margins/padding, no free colour); Phase 3 mandatory committed spans/merge/split with MyST research/ruling (RST grid-table fallback required); Phase 4 colour-aware presentation pending editorial colour system. No code/schema/conversion/dependency/CSS/extension/CSP change; Q-TABLE-C/A/B open; M5 paused |

Every tranche above was committed with docs/brain updates and, from
Rule 7 onward, verified green in all three CI workflows before the next
tranche stacked on it.

## 4. Decision ledger (0001–0057)

| ID | Binding content |
|---|---|
| 0001 | Section 8 packaging/distribution: monorepo, nfpm, systemd, FHS paths, explicit migrate, bundled runtimes, GPG, GitHub Releases first |
| 0002 | Distro baselines: Ubuntu 24.04, Debian 12, RHEL 9, Fedora, Leap 15.6 (**amended by 0042**: Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL 9 proxy, Fedora 45) |
| 0003 | Rule 5 version set; docutils 0.23 gated by a manual probe |
| 0004 | PostgreSQL 18.x exclusive, LTS/proven principle |
| 0005 | FastAPI + Celery/Redis + filesystem/DB storage |
| 0006 | TypeScript 7.0.2 owner override |
| 0007 | Docs/brain/AGENTS foundation, Markdown-only |
| 0008 | Standards/gates: mypy, Conventional Commits, trunk, 5 CI gates |
| 0009 | Standing Rule 6: zero skipped warnings |
| 0010 | Architecture/data model/threat model: JSON canonical, generic tree |
| 0011 | Roadmap M0–M5 + Phase A/B |
| 0012 | Work under `scriptorium/` subdirectory |
| 0013 | ff-only release promotion; `main` and `dev` identical |
| 0014 | Proprietary license/NOTICE; public-for-CI; Tech4TIME attribution |
| 0015 | Standing Rule 7: CI-green after every push |
| 0016 | Authorship convention |
| 0017 | M2 design: refresh family store, starter kit, MyST markers |
| 0018 | M3 design: grimoire rename, per-user categories, auth/document/tree semantics |
| 0019 | Login rate limiting: in-app Redis fixed window, fail-closed, XFF untrusted |
| 0020 | Athenaeum native hierarchy; grimoire-level sharing; delete refusal |
| 0021 | Slugs renamable at every layer; uniform 409/422 |
| 0022 | Folio/chapter vocabulary; single membership; duplication ≠ membership |
| 0023 | Tree endpoints: delete refusal, owner-only, cycle guard, displacement reorder |
| 0024 | Folio documents: expected-version 409, version/history append, import 422 |
| 0025 | Grimoire duplication: caller slug, owner roster, head-as-v1, any owned target |
| 0026 | M4 build design: per-Athenaeum sites, manual trigger, subprocess sandbox, keep-all numbered builds; portable artifact + design mandates |
| 0027 | Own from-scratch theme, no parent theme, full engine inheritance/vendored JS |
| 0028 | Theme design baseline: tokens, Tabler sprite, callout palette, Pygments, copy script, zero extensions |
| 0029 | Theme preview feedback: anchors, search decoration, code chrome, pager, footer/credit, toc rail |
| 0030 | Vendored Inter typography; OFL; fallback stack |
| 0031 | Theme second feedback: fluid width, search dialog, chips, sticky panel, scrollspy |
| 0032 | Theme third feedback: unified first-party search, full-page takeover, link crawl, h2 staging fix |
| 0033 | Standing Rule 8: Regression Integrity / no collateral breakage |
| 0034 | Theme fourth feedback: panel placeholder, code label, pager containment, pre-paint panel state |
| 0035 | Serving: latest/stable pointers, private default, FastAPI artifacts, manifest CSP, custom CSS |
| 0036 | URL durability: renamable public name, aliases, tombstones, `308` after auth, no rebuild |
| 0037 | Stack upgrade: Python 3.14.10, Node 26.13.0, PG18.6, Redis 8.10.2, Sphinx 9.2.0, current pins |
| 0038 | Editor/content completion: React app, image/GIF media, history restore, single-file import |
| 0039 | Backup/restore: Editorial/Full, ZIP/`.tar.gz`, validated restore, importer-owned, numbered URLs preserved |
| 0040 | Server move/first-run + built-in TLS: CLI lifecycle, strict names, local CA, native HTTPS, HTTP 308, ownership O1 |
| 0041 | Page-level path aliases (amends 0036 B1): automatic transactional alias history for node/grimoire path edits, `latest`/`stable` relative `308` fallback with real-file priority/auth/artifact target checks, immutable numbered builds, backup/restore/verify support, rename hint only |
| 0042 | M5 signed package pipeline/hardening + admin guide (Q-M5-A…M): offline Ed25519 GPG primary + protected `release` Environment signing subkey; `VERSION`/annotated `vX.Y.Z` tags (first `v0.1.0`, tag==VERSION + env approval); CycloneDX 1.6 SBOMs via cyclonedx-py/npm + syft + cyclonedx-cli; Redis RSALv2 + blocking license allowlist; GitHub OIDC SLSA attestations; lintian/rpmlint error+warning gates + expiring allowlists; amends 0002 distro gate to Ubuntu 24.04 LTS/Debian 13/Rocky Linux 9/RHEL 9 proxy/Fedora 45 with self-built systemd containers + PGDG PG18; GitHub Releases only; amd64 only; packaged `docs/admin/*.md` guide; GPG `SHA256SUMS` + `rpmsign` RPM headers; pinned latest tools + full-SHA actions; full matrix every push/PR with caching. Accepted 2026-12-18; implementation not started (paused pending owner editorial-panel review) |
| 0043 | Editorial panel feedback batch 1: inline code vs code block use distinct but related Tabler icons; repetitive H1–H3 toolbar buttons/native select removed, heading style is icon-only Radix dropdown (Paragraph/Pilcrow + H1–H6) and levels extend to H1–H6; Inter vendored in frontend, `.tiptap` typography mirrors published `.sd-article` content tokens (fonts/weights/sizes/spacing/blockquote/code/pre/link/rule); M5 remains paused under 0042 |
| 0044 | Editorial panel feedback batch 2: standalone `Paragraph` button beside icon-only `Heading level` H1–H6 menu; dnd-kit drag/drop + explicit keyboard move mode for chapters/folios (subtree protection, three drop zones, root-end, auto-expand, optimistic PATCH with rollback); icon-only `Back to athenaeum` link; Athenaeum/Grimoire/chapter/folio editorial vocabulary and approved copy; dnd-kit pins `6.3.1`/`10.0.0`/`3.2.2`; M5 remains paused under 0042 |
| 0045 | Editorial panel feedback batch 3: toolbar order Heading level → Paragraph → Admonition; one canonical `admonition` node for 11 published kinds (typed title omitted, generic plain-text title required, headings rejected, empty dropped, nesting allowed); editor insert/convert/remove + generic title validation/read-only titles; published-theme callout CSS parity; RST/MyST round-trip incl. nested/list/quote/code/image/CJK; import disables file insertion/raw, rejects `{eval-rst}`, fails warning-level messages, scopes directives; version-change/collapsible admonitions excluded; no new dependency/migration; M5 remains paused under 0042 |
| 0046 | Code-block language selection: curated 41-language allowlist + Code with approved labels; source aliases (`py`, `js`, `yml`, …) and `text`→Code normalize on import, `default`/`none` rejected, legacy theme `myst` label kept; canonical `codeBlock.attrs.language` exact allowlist only (absent/null/empty omitted, invalid → `ConversionError`/422); RST/MyST import rejects unknown tokens/extra classes and exporters validate canonical ids; searchable manual-only editor combobox (`Search languages…`, 42 options, Code clears, keyboard/focus/read-only) in published-style `.sd-cb` chrome with copy button and no live editor syntax coloring; theme label parity for all 41; direct exact pin of already-installed `@tiptap/extension-code-block@3.32.1`; no migration; M5 remains paused under 0042 |
| 0047 | Text alignment (paragraphs/headings incl. nested blocks): four icon-only toolbar buttons `Left align`/`Center align`/`Right align`/`Justify` with `aria-pressed`; local TipTap extension (no new dependency); canonical `textAlign?: "left"|"center"|"right"|"justify"` on paragraph/heading only, `left`/null/absent omitted, invalid values or other node types fail loudly (`ConversionError`→422); RST `.. rst-class:: sd-align-*` and MyST fenced `{rst-class}` export/import; `sd-align-left` normalizes to default; conflicting/unknown paragraph/heading classes fail loudly while unrelated node types keep prior behavior; heading classes understood on section/document/subtitle containers attach to heading only; published `.sd-align-*` CSS scoped so section heading classes never align body, editor `.tiptap` parity; disclosed importer heading-level fix beneath document title/subtitle; no migration; M5 remains paused under 0042 |
| 0048 | Security dependency update (owner-approved full option): parse5 8.0.1→8.1.1 + entities 9.0.0 lock-only in frontend dev/test; docutils 0.22.4→0.23.2 (CVE-2026-144963/144966), myst-parser 5.1.0→5.2.1, markdown-it-py 4.2.0→4.4.0, mdit-py-plugins 0.6.1→0.8.0 across app/prod/build locks; Sphinx 9.2.0 unchanged; build-venv/probe/test updated; audit gates stay blocking with no suppressions; no migration; M5 remains paused under 0042 |
| 0049 | Live code-block syntax highlighting: server-side pinned Pygments 2.21.0 + `ScriptoriumStyle` behind authenticated no-DB `POST /api/v1/highlight` returning inert JSON `{text, class}` segments (exact canonical 41-language allowlist, 100,000-character cap, 422 rejects, no HTML/detection); Pygments promoted to direct exact backend pin; frontend ProseMirror decorations (120 ms debounce, stale/out-of-order ignore, plain-text fallback, response language/text/class validation, no request for Code/empty/oversize, load/typing/language-change/read-only highlighting, meta-only transactions preserving canonical plain-text JSON/selection/copy/undo-redo/dirty/save, cleanup on destroy); all 56 published Pygments token selectors mirrored under `.tiptap .sd-cb`; published artifacts stay static with build-time Pygments and no API dependency; supersedes only 0046's no-live-editor-coloring clause; no migration/new frontend package; M5 remains paused under 0042 |
| 0050 | Paragraph formatting (text indentation, paragraph spacing, line spacing): CSS-native relative attrs `indentStart`/`indentEnd` 0–6 rem, `textIndent` ±0.25–4 rem (0.25 steps; 0 omitted), `spaceBefore`/`spaceAfter` 0–4 rem (explicit 0 retained), `lineHeight` 1–3 (0.05 steps; explicit 1 retained) on `paragraph`/`heading` only incl. nested blocks; null/absent normalizes unset, invalid/off-grid/wrong-node values fail loudly (`ConversionError`→422) while editor preserves invalid values for rejection; 155 bounded static `rst-class` classes with `p`/`h` encoding and one deterministic combined directive (alignment → indentStart → indentEnd → textIndent → spaceBefore → spaceAfter → lineHeight), order-independent import, fail-loud unknown/conflicting/malformed classes, section heading classes heading-only, line-block first-line text-indent; published/editor CSS parity with logical inline margins, unitless line-height, and explicit-spacing padding workaround vs theme defaults; quick indent ±0.5/clamp 0–6, line/spacing presets/menu, Indentation/Spacing dialog (mixed/edit-only/reset/OK/Cancel/Escape/inline validation/focus, no alignment duplication); no migration/new dependency/Sphinx extension/inline style/CSP change; aspirational pagination/page-layout/A4/margins/headers-footers/page-breaks/print/PDF vision only, not implemented; M5 remains paused under 0042 (several toolbar/menu/dialog and deferred Exactly/At least clauses superseded by 0051) |
| 0051 | Paragraph formatting refinements (editorial feedback 1–5): dynamic `Add`/`Remove Space Before/After Paragraph` toggles (Remove only when every selected block has explicit positive spacing; Add = 1rem, Remove = explicit 0; mixed normalizes Add then Remove); toolbar order Decrease paragraph indent → Special indent quick menu (`None`/`First Line`/`Hanging`; None clears, First↔Hanging flips sign preserving per-block valid magnitude, absent/invalid defaults 0.5rem; By still in dialog) → Increase paragraph indent → Line and paragraph spacing menu; standalone Paragraph formatting dialog button removed (dialog via `Line Spacing Options…`); ribbon quick line menu keeps Theme default + presets 1/1.15/1.5/2/2.5/3 and clears all three line attrs; Word-style dialog line modes Theme default/Single/1.5 lines/Double/At least/Exactly/Multiple with At enabled for At least/Exactly/Multiple (defaults 1.5rem/1.5rem/1) and disabled/implied for fixed presets; canonical `lineHeight` 1–3 (0.05) plus mutually exclusive `lineHeightAtLeast`/`lineHeightExact` 0.25–4 rem (0.25 steps, 16 classes each; 187 total static classes) with fail-loud conflicts/off-grid/wrong-node `ConversionError`/422 across canonicalize/import/export/tree validation; CSS `Exactly` rem line-height and documented `At least` `max(<value>rem, 1.2em)` approximation; alignment applies to all selected nested paragraphs/headings in one undoable transaction with uniform-only active state/none for mixed; living owner-governed defaults principle recorded in 0051 and `vision.md` preserving body 17px/1.65, headings 1.25/existing margins, existing paragraph/list/quote margins, zero default indent/text-indent, left alignment, Special Indent None, theme-default line spacing, and opt-in override semantics with owner-approved default changes only; supersedes only 0050's deferred Exactly/At least and toolbar/menu/dialog clauses while preserving all other 0047/0050 contracts; no migration/new dependency/Sphinx extension/inline style/CSP change; M5 remains paused under 0042 |
| 0052 | Paragraph formatting toolbar corrections: custom Tabler-style first-line-indent glyph for Special Indent trigger (three lines, first offset right, remainder flush left, indent marker; local inline SVG, paths `M4 7h3`/`M9 7h11`/`M4 12h16`/`M4 17h16`, class `tabler-icon-special-indent`, no new package); toolbar order Decrease paragraph indent → Increase paragraph indent → Special indent → Line and paragraph spacing; Special Indent trigger active styling matching other active controls and actual uniform selection state (`First Line`/`Hanging` active, `None`/unset/invalid/mixed inactive); Special Indent menu background/border/radius/shadow matching spacing menu; all four editor toolbar dropdowns non-modal (page wheel/touchpad scrolling stays available; outside click closes and retains clicked-target focus; Escape/item selection/trigger close restore editor focus); CSS parity tests added (source `styles.css` already matched; stale dev-server CSS explained observed mismatch); narrowly supersedes only 0051's toolbar-order clause, UI-only, no schema/conversion/migration/dependency/published-theme/Sphinx extension/inline style/CSP change; M5 remains paused under 0042 |
| 0053 | Editorial UI feedback corrections: official Tabler `IconMenuDeep` (18px) replaces local `SpecialIndentIcon`/`tabler-icon-special-indent` in the Special Indent trigger; Contents panel fixed `.tree-head` (heading/Add/collapse) + scrollable `.tree-body`; published-sidebar-style collapse/expand with `PanelToggle.tsx` (`IconLayoutSidebarLeftCollapse`/`Expand`, ARIA wiring), grid column transition `0.22s ease` with delayed visibility, focus handoff, editor-scoped `localStorage` key `scriptorium-editor-panel-open` fail-open, floating 34×34 overlay in `.editor-viewport` before `.editor-scroll` below menu/dialog z-index available in loading/empty/document-error states, narrow ≤760px keeps stacked panel expanded with hidden toggles, History drawer unchanged; Paragraph dialog ~720px two equal desktop columns/single column ≤720px, fixed one-line/two-line message slots with `aria-describedby` issuing approved persistent hints and exact existing validation errors as `role="alert"` only on error, symmetric `1rem` section-divider spacing; narrowly supersedes only 0052's custom Special Indent glyph clause and refines 0050/0051 dialog presentation; frontend-only/UI-only, no schema/backend/conversion/migration/dependency/published-theme/Sphinx extension/inline style/CSP change; M5 remains paused under 0042 |
| 0054 | Ordered and unordered list style library: canonical optional `listStyle` on `bulletList`/`orderedList` only (absent = automatic overall-depth cycle; explicit defaults `bullet-disc`/`ordered-decimal-period` stored), 15 bullet tokens and 15 `ordered-<family>-<delimiter>` tokens (5 families × period/paren/parens), `sd-list-<token>` source/theme classes, `None` removes list formatting, no `Define New Bullet`; RST native ordered markers map all 15 formats, plain `1.` maps auto, explicit default uses class directive, export uses native syntax when docutils can represent style/start else class + numeric fallback (decimal `start>=0`; alpha/roman `start>=1`; alpha 1–26 excluding start 9; roman 1–4999 excluding starts {5,10,50,100,500,1000}); RST `•`→`bullet-disc`, `+`→`bullet-plus`, `-`/`*`/`‣`/`⁃` remain default, export native for `•`/`+` else class+`-` for other 13; MyST `1.` auto, `1)`→`ordered-decimal-paren`, `+`→`bullet-plus`, starts preserved, non-native/explicit-default styles use fenced `{rst-class}`; classes authoritative with fail-loud class-vs-native conflicts/unknown/wrong-type tokens while unrelated non-`sd-list-*` classes ignored per 0047, invalid canonical values/wrong node types fail loudly; trusted first-party `scriptorium_lists` Sphinx extension (`theme/scriptorium/lists.py` staged as `scriptorium_lists.py`, loaded after `myst_parser` for MyST) derives `sd-list-*` when absent, adds overall-depth `sd-depth-1..3` (any list ancestor; mixed types count; bullets disc→circle→square, ordered decimal→lower-alpha→lower-roman modulo 3), adds uniform first-paragraph `sd-list-marker-bold/italic/underline` classes (including raw HTML inline tags), restores `role="list"` via `HTML5Translator`, parallel-safe, no inline styles/CSP change/dependency; editor split buttons with default `•`/`1.` main toggle (apply/remove/convert with `listStyle` absent for auto), accessible Word-style gallery with Recent (localStorage `scriptorium-editor-recent-list-styles`, separate families, max 5, deduped newest-first, records main-default + dropdown uses, ignores invalid values/no server sync), 15-item library grids (5 bullet/3 ordered columns) and None, dropdown applies exact style to every touched level leaving untouched nested levels auto, None unwrap re-anchors selection/caret, Tab/Shift-Tab sink/lift preserved; CSS counters/`::before` markers in `.tiptap`/`.sd-article` mirror bold/italic/underline only when entire first paragraph uniformly marked, combined marks work in editor and 0017 combined-inline-mark export fail-loud unchanged; no migration/new dependency/CSP relaxation/inline style; M5 remains paused under 0042 |
| 0055 | List rendering refinements: first-party SVG bullet masks for all 15 styles shared by `.tiptap`/`.sd-article` markers and masked gallery previews (16×16 data-URI CSS vars, uniform 0.72em box/0.45em gap, right-anchored gutter bullets, first-line centering, vector bold/italic/underline mirroring); ordered markers in-flow two-column grid (`max-content minmax(0,1fr)` gap `--sd-list-marker-gap`, li `subgrid`/`grid-column: 1/-1`, explicit `counter-increment: list-item`, direct children col 2 `min-width:0`) sized to widest marker and pushing text right inside 32px editorial inset at every digit count/style/depth/start (`reversed` unsupported/out of scope); collapse-equivalent spacing (`ol > li` margin 0, child p 4px gaps, trailing `:last-child` margin 0, prior list margins/indent unchanged); unified 30px bordered split-button shell with transparent segments, 1px left divider, active root `#c7dccf`/accent-soft/accent-strong; narrowly supersedes only 0054's bullet glyph rendering, marker geometry/layout, and split-button styling clauses; CSS/UI-only, no schema/conversion/DB/migration/dependency/Sphinx-extension/inline style/CSP change; M5 remains paused under 0042 |
| 0056 | Unified per-item list marker layout: both unordered and ordered lists share one per-item two-column grid (`grid-template-columns: max-content minmax(0, 1fr)`, `column-gap: var(--sd-list-marker-gap)`, `align-items: start`, `margin: 0`) with list roots `padding-left: 0` so top-level markers start flush at the editable text margin; each item's own `max-content` marker cell at column 1/row 1, left-aligned (`text-align: left`), fixed `0.45em` gap, direct children column 2 `min-width: 0`; ordered markers left-aligned and grow rightward pushing only their item's text (explicit `counter-increment: list-item`; `reversed` unsupported/out of scope); in-flow `0.72em` SVG bullet mask boxes with first-line `margin-top` centering, vector bold/italic/underline mirroring, underline `left: 0`; nested `li > :is(ul, ol)` indent `32px`/`var(--sd-s6)` from the parent item's text column; shared trailing `li:last-child > :last-child` margin reset and `li > p` 4px rhythm with list bottom margin 16px; narrowly supersedes only 0055's marker-layout/gutter alignment rules and 32px list-root inset clause, preserving all other 0054/0055 contracts; CSS-only, no schema/conversion/DB/migration/dependency/Sphinx-extension/inline style/CSP change; M5 remains paused under 0042 |
| 0057 | Native tables program (approved architecture, docs-only — implementation not started; amends 0017 table exclusion): "Word is the floor, not the ceiling" principle; R1–R8 Option A, R9 owner override Middle; Phase 1 core rectangular rich tables in RST/MyST (caps 20 columns/200 rows/4,000 cells; defaults omitted; table-level integer percentage `colWidths`; `tableWidth`/`align`/`headerRows`/`stubColumns`; row `minHeight`; cell `verticalAlign` top/middle/bottom omitted=middle; horizontal alignment via existing paragraph/heading `textAlign`; rich blocks paragraphs/lists/quotes/code/images/admonitions; no headings/nested tables/spans; empty-cell sentinel; plain single-line caption); deterministic `list-table` export + exact import + fail-loud unsupported constructs; reserved invisible cell metadata comments `.. sd-cell:`/`% sd-cell:` (row metadata on first cell, extension consumes/hoists, malformed/unknown fail); R2 rectangular cell-shift blank backfill, true row/column shrink, separate Clear contents, Delete clears selected cells/Backspace opens Delete Cells dialog; R3 static responsive sizing classes (integer percentage column grid/min width, table-width presets, bounded rem row min heights, auto widths; pointer snap/exact keyboard/dialog values; no inline styles/per-artifact CSS; whole-table drag width only); R4 no cell horizontal attr; R5 reserved comments; R6 add official TipTap table/row/cell/header packages exact 3.32.1 MIT + local wrap/NodeView/resizing (`@tiptap/pm` already supplies prosemirror-tables 1.8.5); R7 consolidate lists+tables into one `scriptorium_theme` Sphinx extension/one HTML5 translator preserving `role="list"` with semantic caption/thead/tbody/th scope, suppressed docutils inline styles, static classes, labelled focusable overflow region, static no-JS output; R8 contextual Table toolbar + insert picker + context menu + hover insert/resize handles + properties/delete dialogs + full keyboard/accessibility; R9 default vertical alignment Middle and D14 `baseline`→`middle` when implemented; Phase 2 required theme-token advanced formatting (named style library/options, row/column banding, borders, cell margins/padding; no free colour; exact spec Q-TABLE-B); Phase 3 mandatory committed spans/merge/split (spans=colspan/rowspan mechanism, merge/split=user ops; RST grid tables `morecols`/`morerows` proven; MyST no portable span syntax — research/ruling Q-TABLE-A; RST must have them if MyST not viable; cannot silently drop); Phase 4 colour-aware presentation after editorial colour system; no floating/wrapping/page-relative/exact clipping/pixel widths/ragged rows/raw HTML/published table JS; docs-only no schema/conversion/dependency/CSS/extension/CSP change; full plan `docs/roadmap/native-tables-plan.md`; Q-TABLE-C/A/B open; M5 paused under 0042 |

## 5. Capability ledger

### Identity and tenancy
- Argon2id passwords; short-lived JWT access tokens; rotating refresh
  cookie with family reuse detection; login lockout/rate limiting.
- Owner/member checks on every API request; outsiders receive uniform
  `404`; audit rows record sensitive actions.
- No open registration. The first account is created by a privileged CLI
  command (0040 A1/B1). Passwords are 12–1024 characters, never argv.

### Content model and editor
- Canonical TipTap JSON `tiptap@1`; deterministic RST/MyST export.
- Editorial toolbar/typography (0043): distinct inline-code/code-block
  icons, standalone Paragraph button + icon-only H1–H6 Radix style menu,
  heading levels 1–6, local Inter woff2/OFL copies, and `.tiptap`
  published `.sd-article` typography parity.
- Callouts (0045): all 11 published admonition kinds are authorable in
  the editor and round-trip through RST and MyST; typed kinds use fixed
  Sphinx labels, the generic kind uses an authored plain-text title,
  headings are rejected, empty callouts are dropped, and nested
  callouts/lists/quotes/code/images are supported. Editor CSS mirrors the
  published palette/structure. Source import disables docutils file
  insertion/raw directives, rejects `{eval-rst}`, and treats warning-level
  messages as failures; version-change and collapsible admonitions are
  excluded and fail loudly.
- Code-block languages (0046): one canonical `codeBlock` language choice
  from a curated 41-language allowlist + Code; approved source aliases and
  case normalize on RST/MyST import (`text`→Code); unknown tokens/extra
  classes and noncanonical canonical values fail loudly with
  `ConversionError`/`422`; exporters re-validate; published output keeps
  Pygments highlighting and theme labels match the editor for all 41
  languages; the editor mirrors published code-block chrome and offers a
  searchable manual-only combobox (no-live-coloring clause superseded by
  0049).
- Live code-block highlighting (0049): authenticated no-DB `POST
  /api/v1/highlight` tokenizes canonical code with direct exact pinned
  Pygments 2.21.0 + `ScriptoriumStyle` and returns inert JSON `{text,
  class}` segments (100,000-character cap, 422 rejects, no detection/HTML);
  the editor ProseMirror decoration plugin debounces 120 ms, ignores stale
  responses, falls back to plain text, validates response language/text/
  classes, highlights on load/typing/language changes/read-only, and keeps
  canonical plain-text JSON/selection/copy/undo-redo/dirty/save intact via
  meta-only transactions; all 56 published Pygments token selectors are
  mirrored under `.tiptap .sd-cb`; published artifacts stay fully static
  with build-time Pygments and no API dependency.
- Paragraph formatting (0050, refined by 0051; UI corrections 0052/0053):
  CSS-native relative indentation, spacing, and line-height attributes on
  `paragraph`/`heading` only (including nested blocks), bounded grids/
  ranges, 187 static `rst-class` utilities (including mutually exclusive
  `lineHeightAtLeast`/`lineHeightExact` rem modes), combined deterministic
  RST/MyST directives, fail-loud validation, scoped published/editor CSS
  parity with additive explicit spacing and `Exactly`/`At least`
  line-height modes, and Word-like toolbar/menu/dialog controls (quick
  indent, Special Indent quick menu with official `IconMenuDeep`,
  dynamic Add/Remove spacing toggles, line-and-paragraph spacing menu,
  and dialog opened via `Line Spacing Options…` with mixed values,
  edit-only updates, Word-style line modes, Reset, inline validation,
  concise persistent hints in fixed slots that switch to exact validation
  alerts without layout shift, two-column desktop/single-column narrow
  layout, symmetric divider spacing, and focus restore). Decision 0052
  adds non-modal toolbar dropdowns (page scroll stays available; outside
  click closes retaining clicked-target focus). Decision 0053 adds the
  fixed Contents header/scrollable body and published-sidebar-style
  collapse/expand with persisted editor-scoped state and floating expand
  overlay. The living owner-governed defaults principle preserves
  existing Scriptorium metrics and treats new controls as opt-in
  overrides (0051). No migration, new dependency, Sphinx extension,
  inline style, or CSP change; aspirational page-layout/print/PDF
  direction is recorded in `docs/vision.md` only.
- List styles (0054): ordered and unordered list styling with a
  canonical optional `listStyle` on `bulletList`/`orderedList` only
  (absent means automatic overall-depth cycling; explicit defaults stored
  fixed), 15 bullet styles and 15 ordered family/delimiter styles, and
  `sd-list-*` classes. RST/MyST import/export handles all 15 ordered
  native formats, starts, native bullet `•`/`+`, authoritative classes,
  fail-loud conflicts/unknown/wrong-type tokens, and documented
  class+numeric fallbacks where docutils cannot represent a style/start;
  unrelated non-`sd-list-*` classes stay ignored per 0047. The trusted
  first-party `scriptorium_lists` Sphinx extension derives published
  classes, overall-depth cycle classes, uniform first-paragraph
  bold/italic/underline marker classes, and `role="list"`, with shared
  `.tiptap`/`.sd-article` CSS rendering via `::before` counters. Editor
  split buttons provide the default main toggle plus an accessible
  Word-style gallery (`Recent`, library grids, `None`), multi-level exact
  application, `None` unwrap preserving caret/selection, and browser-local
  Recent storage. No database migration, new dependency, inline style, or
  CSP change; M5 remains paused under 0042.
- List rendering refinements (0055): first-party SVG bullet masks for all
  15 bullet styles shared by editor/published markers and masked gallery
  previews (uniform optical sizing/first-line centering and vector
  bold/italic/underline mirroring); collapse-equivalent spacing; unified
  30px bordered split-button shell with visible divider and active fill.
  Narrowly supersedes only 0054's bullet glyph rendering, marker
  geometry/layout, and split-button styling; CSS/UI-only, no schema/
  conversion/migration/dependency/inline style/CSP change; M5 remains
  paused under 0042.
- Unified list marker layout (0056): both unordered and ordered lists share
  one per-item two-column grid with top-level markers flush at the editable
  text margin (no list-root inset), each item's own `max-content` marker
  cell followed by a fixed `0.45em` gap and its own text column, left-aligned
  ordered markers growing rightward with explicit `counter-increment:
  list-item` (`reversed` unsupported/out of scope), in-flow bullet mask
  `0.72em` boxes with first-line centering and underline `left: 0`, nested
  lists of either type indenting `32px` from the parent item's text column,
  and shared trailing/4px paragraph rhythm. Narrowly supersedes only 0055's
  marker-layout/gutter alignment rules; CSS-only, no schema/conversion/
  migration/dependency/inline style/CSP change; M5 remains paused under
  0042.
- Native tables (0057, approved architecture — not implemented): committed
  full-stack plan for Word-like native tables under "Word is the floor, not
  the ceiling". Phase 1: rectangular rich tables in RST/MyST (`list-table`
  export/exact import, reserved invisible `sd-cell` metadata comments,
  table-level integer percentage `colWidths`, `tableWidth`/`align`/
  `headerRows`/`stubColumns`, row `minHeight`, cell `verticalAlign`
  default middle, existing paragraph `textAlign` for horizontal alignment,
  rich blocks without headings/nested tables/spans, empty-cell sentinel,
  plain caption, caps 20 columns/200 rows/4,000 cells, fail-loud
  validation); consolidated first-party `scriptorium_theme` Sphinx
  translator (one HTML5 translator, preserves list contracts) emitting
  semantic caption/thead/tbody/th scope and static responsive classes
  with no inline styles, labelled focusable overflow region, static
  no-JS output, D14 `baseline`→`middle` change when implemented; official
  TipTap `3.32.1` table packages + local canonical schema/NodeView/
  resizing/cell-shift rectangular deletion semantics and Word-like
  toolbar/insert picker/context menu/hover handles/dialogs/keyboard/
  accessibility. Phase 2 required theme-token advanced formatting (style
  library/options, banding, borders, cell margins/padding; no free
  colour). Phase 3 mandatory committed spans/merge/split (MyST research
  pending Q-TABLE-A; RST grid tables proven). Phase 4 colour-aware
  presentation pending editorial colour system. No code/schema/conversion/
  dependency/CSS/extension/CSP change; Q-TABLE-C/A/B open; M5 paused.
- Text alignment (0047, multi-block refinement 0051): paragraphs and
  headings (including nested blocks) align left/center/right/justify
  through four icon-only toolbar buttons with uniform-only active state
  and no active button for mixed selections; alignment actions apply to
  all selected nested blocks in one undoable transaction; canonical
  `textAlign` values are validated with `left` omitted; RST/MyST
  export/import uses `rst-class` alignment directives; unknown/conflicting
  classes on paragraphs/headings fail loudly; section heading classes
  align only the heading child and never the section body; local TipTap
  extension with no new dependency.
- Generic tree: chapters/folios, nesting, reorder, cycle guards.
- Tree organization (0044): drag/drop and explicit keyboard move mode for
  chapters/folios at every nesting level, optimistic single-PATCH moves
  (`parent_id` + 1-based `position`) with rollback/invalidation, subtree
  protection, and editorial vocabulary (Athenaeum/Grimoire/chapter/folio).
- Document versioning with `expected_version` 409, history detail/restore,
  single-file RST/MyST import, 409 reload/overwrite in the UI.
- Media V1: PNG/JPEG/GIF/WebP/AVIF only, magic-byte sniffing, 10 MiB
  streaming cap, atomic writes, canonical `/_static/media/{uuid}.{ext}`
  references, build-time copying, cross-grimoire reference rejection.
  Video/audio/attachments remain V1.x.

### Builds and serving
- One build at a time per Athenaeum; per-Athenaeum monotonic build
  numbers; failed builds keep logs; successful builds keep immutable
  artifacts with `manifest.json`.
- Sandboxed Sphinx 9.2.0 build in an isolated engine-only venv with
  `NoNewPrivileges`, `PrivateTmp`, resource/time limits, whitelisted env,
  and no network fetch.
- Serving at `/a/{public_slug}/`, `/latest/`, `/stable/`, `/b/{n}/`;
  private by default; owner/member access; `/a` browser cookie; strict
  manifest-derived CSP; external-only CSS; bounded namespaced custom CSS.
- Public names are owner-renamable; old names become permanent aliases;
  deletion leaves permanent tombstones; names are never reused; alias
  redirects are `308` after authorization.
- Page-level path aliases (0041): path-changing node/grimoire edits
  automatically record old docnames targeting the node/grimoire in the
  same transaction; `latest`/`stable` real files win, misses resolve a
  current target existing in the same artifact to a relative `308` under
  the current public slug (query preserved, auth-first, 0036 headers,
  flattened chains); deletion cascades (no page tombstones); freed paths
  are reusable/retargetable; numbered `/b/{n}/` builds are never
  alias-redirected; cross-Athenaeum moves drop old-site aliases and create
  none on the target; backups carry optional `page_aliases` with remapped
  restore ids and CLI verify ownership checks.

### Backup, restore, and move
- 0039: Editorial (content, media, names, page aliases from 0041, every
  ever-published successful build + artifact) and Full (adds failed
  builds, logs, and all successful artifacts), ZIP or `.tar.gz`, one
  manifest.
- Editorial streams synchronously; Full runs as a Celery job with a
  15-minute single-use HMAC download; no server-side retention.
- Restore validates the whole archive before any write, creates a fresh
  Athenaeum owned by the importer, maps every row to fresh UUIDs,
  preserves build numbers/pointers and numbered URLs, rewrites media
  URLs, nulls unmatched identities, reclaims only free/same-user-
  tombstoned names, and auto-suffixes conflicts in the API path.
- 0040 adds CLI `backup export`/`restore` sharing the 0039 core. CLI
  restore is strict: a live name or another owner's tombstone conflict
  fails before writes; `--force` bypasses only the empty-target guard.
- The supported move is content-only per Athenaeum. Users, memberships,
  refresh tokens, and audit rows are never exported; the importer owns
  restored sites. Raw `pg_dump` + filesystem copy is the documented
  ops-only full-fidelity fallback.

### First run and operations
- `scriptorium-admin setup` is read-only: config, `SECRET_KEY`, PG18,
  Alembic head/pending, roots, build Python, TLS.
- `migrate` is explicit, idempotent, and refuses PG < 18.
- `user create`/`user list`; no hashes printed.
- `verify` is read-only: DB/head, names/pointers, artifact
  manifests/jail, media size/SHA-256, config, TLS.
- One no-shell-evaluation config loader shared by CLI and services; a
  real environment variable wins over `/etc/scriptorium/config.env`.
- `postinst` never migrates or generates certificates; it creates the
  user/group/dirs, seeds config once, applies ownership, and enables the
  renewal timer.

### Built-in TLS (0040)
- Native HTTPS termination in Gunicorn/Uvicorn on `SC_TLS_BIND`
  (default `0.0.0.0:443`); a separate port-80 listener returns `308`.
  No plaintext application listener and no reverse proxy required.
- Local ECDSA P-384 CA (10 years, `root:root 0600`) + ECDSA P-256 leaf
  (90 days, `serverAuth`, DNS/IP SANs); trust the CA once.
- TLS 1.2 minimum + TLS 1.3; TLS 1.2 ECDHE+AEAD only; no CBC/RSA-kex/
  3DES/RC4/NULL/compression/renegotiation/tickets; SHA-256+.
- Imported PEM fullchain + unencrypted key with dates/strength/match/
  hash/EKU/SAN/chain validation, atomic install, graceful reload,
  automatic rollback on failure; imported certs never auto-renew.
- Daily renewal timer, renew at 30 days remaining, keep 5 versions,
  history/rollback/prune, HSTS off by default (no preload), `tls verify`.
- Redirect `Host` is honored only when it matches a certificate SAN;
  otherwise `SC_TLS_REDIRECT_HOST`, a certificate SAN, or `400`.
- Uvicorn proxy headers are disabled; `X-Forwarded-For` is untrusted.

### Packaging and ownership
- nfpm builds `.deb`/`.rpm` from bundled Python 3.14.10, app venv,
  engine-only build venv, and Redis 8.10.2; the target never runs pip or
  fetches code.
- systemd units: `scriptorium-web`, `scriptorium-worker`,
  `scriptorium-redis`, `scriptorium-redirect`, plus
  `scriptorium-tls-renew.service`/`.timer`. Services run as
  `scriptorium`, sandboxed with read-only `/opt` and `/etc`; privileged
  binds use `CAP_NET_BIND_SERVICE`.
- Ownership O1: every Scriptorium-managed file/directory is
  `scriptorium:scriptorium`. Accepted exceptions: systemd unit files and
  package metadata (root), the external PostgreSQL data directory
  (`postgres`), and the local CA private key (`root:root 0600`).
- **M5 packaging/hardening contract (0042, approved 2026-12-18; NOT
  implemented — paused pending owner review of the editorial panel):**
  - **Signing:** offline Ed25519 GPG primary + dedicated Ed25519 signing
    subkey stored only as a protected GitHub `release` Environment secret
    (required reviewer, `v*` tag-only deployment rule); primary stays
    offline for rotation. Detached armored signature
    `SHA256SUMS.asc` covers every release artifact; RPMs also get
    `rpmsign --addsign` headers (`rpm --checksig`); `.deb` origin is
    verified via signed checksums + attestation until apt repository
    metadata signing; no `debsigs`.
  - **Release channel:** GitHub Releases only (first release `v0.1.0`,
    owner-pushed annotated tag). Static signed APT/YUM repository is
    deferred. Artifacts: `.deb`, `.rpm`, `SHA256SUMS`,
    `SHA256SUMS.asc`, per-package CycloneDX 1.6 JSON SBOMs. amd64 only;
    arm64 deferred.
  - **Versioning/trigger:** repo-root `VERSION` is the single source
    synced to `backend/pyproject.toml` and `frontend/package.json` by a
    bump script; tag must match `VERSION`; protected environment
    approval gates signing/publishing; manual re-run of a tag allowed.
  - **SBOM/license:** `cyclonedx-py` 9.0.2 (prod + build locks) +
    `cyclonedx-npm` 7.0.1 (frontend lock) + `syft` 1.58.0 (bundled
    CPython/Redis), merged by `cyclonedx-cli` 0.33.1 into one CycloneDX
    1.6 JSON SBOM per package. Bundled unmodified Redis 8.10.2 is
    elected RSALv2 with license/NOTICE included. Blocking license
    allowlist: MIT, BSD-2-Clause, BSD-3-Clause, Apache-2.0, ISC,
    PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain, plus explicit
    Redis RSALv2 exception; missing/unlisted licenses block release
    pending an owner ruling.
  - **Provenance:** GitHub OIDC attestations via
    `actions/attest-build-provenance` v4.2.2 and `actions/attest-sbom`
    v4.1.0 for packages, SBOMs, and checksums; verify with
    `gh attestation verify --repo M-s-Tech4TIME/scriptorium`; no cosign
    or long-lived provenance key in M5.
  - **Lint gates:** Debian 13 `lintian` 2.122.0+deb13u1 on `.deb`,
    `rpmlint` 2.10.0 on `.rpm`; fail on any error **and** warning;
    info/pedantic logged; only justified, owner-approved, expiring
    allowlist entries enforced by CI/test.
  - **Clean-install matrix:** Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9
    (RHEL 9 proxy), Fedora 45 in self-built systemd containers from
    official base images with PG18 from PGDG (`noble`, `trixie`, EL9,
    Fedora 45); amd64; clean install → configure/TLS → `setup` →
    `migrate` → `user create` → verify HTTPS/health → upgrade preserving
    data → uninstall with data/DB preserved. Every push/PR runs build +
    SBOM + lint + matrix with caching; release tag reuses verified
    builds.
  - **Admin guide:** `docs/admin/*.md` chapters (overview/requirements,
    install/upgrade/uninstall, first-run/config, TLS,
    backup/restore/server move, verification/troubleshooting) packaged
    to `/usr/share/doc/scriptorium/admin/`, absorbing/replacing
    `docs/operations/*`; no new docs tooling.
  - **Approved pins (not yet applied):** nfpm 2.49.2 (bump from
    validated 2.48.0), syft 1.58.0, cyclonedx-py 9.0.2, cyclonedx-npm
    7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0, lintian
    2.122.0+deb13u1, attest actions v4.2.2/v4.1.0, artifact actions
    v7.0.2/v8.0.2; all GitHub Actions pinned by full commit SHA.
  - **Owner prerequisites before first signed release:** protected
    `release` Environment (required reviewer, `v*` tag rule), offline
    Ed25519 primary backup + signing subkey/passphrase secrets, published
    public key/fingerprint, `v*` tag protection, authenticated local
    `gh`. Full detail: `docs/decisions/0042-m5-signed-packages.md` +
    `docs/roadmap/m5-packaging-plan.md`.

## 6. Contracts that must not regress

1. Numbered `/b/{n}/` URLs and build numbers survive every supported
   export/restore; `latest`/`stable` pointers remain meaningful.
2. Public names are one global namespace; aliases/tombstones are
   permanent; names are never reused; alias redirects are `308` after
   authorization.
3. Private is the default; outsiders get uniform `404`; private
   responses are not cacheable; public numbered builds are
   immutable-cached (privacy caveat disclosed in 0035).
4. Served artifacts require `status='ok'` and a valid manifest; CSP is
   manifest-derived; no inline styles/handlers/`<style>`; custom CSS is
   bounded and namespaced.
5. Archives are untrusted: validate manifest/inventory/hashes/sizes/
   paths before any write; fresh UUIDs; artifact/media jail; cleanup on
   failure; one transaction.
6. CLI move restore is strict on names; the API restore keeps
   auto-suffix. `--force` never relaxes name strictness.
7. `setup`/`verify` are read-only; `migrate` is explicit; `postinst`
   never touches the DB or TLS.
8. TLS is the only V1 listener contract: HTTPS on 443, HTTP→HTTPS 308 on
   80, no plaintext app listener, no proxy-header trust, hardened
   protocol/cipher policy, CA key root-only.
9. Every app path is `scriptorium:scriptorium` except the three accepted
   exceptions.
10. No M5 implementation before the owner resumes after editorial-panel
    review (decision 0042 records approved rulings and pauses
    implementation); no SEO implementation or distribution before their
    own plans and owner rulings.
11. Page-level aliases apply only to `latest`/`stable`; real files win,
    auth runs before redirect, targets must exist in the same resolved
    artifact, numbered builds stay immutable, and there is no manual
    alias management or page tombstone.

## 7. Stack at the end of this record

- Python 3.14.10 (PBS `20261026`), FastAPI 0.162.0, Starlette 1.10.0,
  Pydantic 2.14.1, Uvicorn 0.54.0, Gunicorn 26.2.0,
  uvicorn-worker 0.4.0, cryptography 50.0.2.
- SQLAlchemy 2.1.6, Alembic 1.20.1, asyncpg 0.32.0, PostgreSQL 18.6
  exclusive.
- Celery 5.6.3, redis-py 6.4.0, bundled Redis 8.10.2.
- Sphinx 9.2.0, Pygments 2.21.0 (direct exact backend pin; 0049),
  docutils 0.23.2, MyST-Parser 5.2.1
  (markdown-it-py 4.4.0, mdit-py-plugins 0.8.0; 0048 security update).
- Node 26.13.0 LTS / npm 11.20.0, React 19.3.1, TypeScript 7.0.2,
  TipTap 3.32.1, Vite 8.4.4, Vitest 5.0.5, ESLint 10.13.0,
  Prettier 3.9.10, Playwright 1.64.1, Testing Library 16.3.3,
  axe-core 4.14.0, Tabler icons 3.50.0.
- nfpm 2.x (validated 2.48.0; M5-approved 2.49.2 not yet applied).
  M5-approved tools/actions (0042, not yet applied): syft 1.58.0,
  cyclonedx-py 9.0.2, cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1,
  rpmlint 2.10.0, lintian 2.122.0+deb13u1, attest-build-provenance
  v4.2.2, attest-sbom v4.1.0, upload-artifact v7.0.2, download-artifact
  v8.0.2; all workflow actions to be full-SHA pinned.

The authoritative pin list is `docs/technology/compatibility-matrix.md`
plus the lockfiles.

## 8. Testing and CI history

- CI has three workflows: `lint-type-test` (backend ruff/format/mypy/
  pytest with PG18 + Redis; frontend lint/format/typecheck/Vitest/build/
  audit; docs/brain validator), `security` (gitleaks, pip-audit, npm
  audit, SAST), and `packaging` (nfpm contract, unit/config/docs checks,
  runtime build).
- M5 pipeline (decision 0042, approved but not yet implemented): extend
  CI with package build, SBOM merge + blocking license gate,
  lintian/rpmlint gates, full clean-install/upgrade/uninstall matrix ×4
  on every push/PR with caching, and tag-triggered environment-gated
  signing/attestation/publish on `vX.Y.Z` tags.
- Local live PG/Redis has repeatedly been unavailable (Docker socket
  denied, or only an older local PG). Live-DB tests therefore skip
  locally and run in CI. Never treat a local skip as proof; check CI.
- Known scoped exception: `typescript-eslint` peer range excludes
  TypeScript 7.0.2, so ESLint covers JavaScript/config only and
  `tsc --noEmit` is the TypeScript type gate. Owner-approved; review
  when typescript-eslint supports TS 7.
- Engine set pinned by 0048: docutils 0.23.2 / MyST-Parser 5.2.1; direct
  exact Pygments 2.21.0 pin added by 0049 with published/live token parity
  tests; the manual docutils probe remains the compatibility gate for
  future pins. `pip-audit --strict` and `npm audit --audit-level=high`
  block; the parse5 dev/test lock is 8.1.1 and no audit suppressions exist.
- Rule 6 means `pytest -W error`, ruff/mypy clean, no skipped
  warnings, and no unapproved suppressions.
- Rule 8 means every fix/new behavior has a regression test and no
  previously approved behavior is broken.

## 9. Known limitations and deferred work

- Page-level aliases cover `latest`/`stable` only; there is no manual
  alias API/UI, page tombstone, or path reservation, and an emptied or
  unpublished target returns `404` until it exists again in the resolved
  artifact.
- No SEO implementation: canonical host/channel, robots/sitemap,
  structured data, social metadata, and per-Athenaeum editorial controls
  require a dedicated plan and owner rulings.
- Native tables are approved by decision 0057 (2027-01-01) but not yet
  implemented: Phase 1 (rectangular rich tables) awaits owner approval of
  Q-TABLE-C concrete contract values/names; Phase 2 (required theme-token
  style library, banding, borders, cell margins/padding) awaits Q-TABLE-B;
  Phase 3 (mandatory committed spans/merge/split) awaits Q-TABLE-A MyST
  research/ruling; Phase 4 colour-aware tables await an editorial colour
  system. Until Phase 1, source import still rejects tables and the
  editor has no table extension.
- No distribution phase (Q-DIST-A…D parked). M5 static signed APT/YUM
  repository, arm64 packages/matrix, cosign, `debsigs`, Sphinx HTML admin
  guide, and Redis replacement are deferred/separately ruled.
- M5 packaging/hardening is approved (0042) but implementation is paused
  pending owner review of the already-built editorial panel; signed
  package release pipeline, SBOM/license gate, attestations,
  lintian/rpmlint gates, four-distro clean-install matrix, and packaged
  admin guide are not yet built.
- No ACME/Let's Encrypt, reverse-proxy termination, HSTS preload, or
  automatic renewal of imported certificates.
- No identity-bearing move bundle, owner-transfer endpoint, or
  zero-downtime migration; raw dump is ops-only.
- Video/audio/attachments and bulk import are V1.x.
- The local CA key cannot be read by the service by design; losing it
  means generating a new CA and re-trusting clients unless it was backed
  up as a root secret.
- `pip-audit`/`npm audit` are advisory gates; an upstream advisory can
  temporarily require a documented exception or version decision.

## 10. Branch and release state at this record

- Remote: `git@github.com:M-s-Tech4TIME/scriptorium.git` (public).
- Through the 0041 closeout, `dev` carries all implementation. The
  security-baseline lock fix is `d3ebd8a`; the 0041 implementation is
  `4e1bf16`, the CI-discovered ruff-format fix is `0a4685f`, and the
  brain closeout is `e79bf98`. All three workflows were green on
  `0a4685f` (lint-type-test `50311900386`, security `50311900387`,
  packaging `50311900376`); `main` was fast-forwarded to `e79bf98`, so
  both branches are byte-identical (0013).
- After `e79bf98`, decision 0042 and the M5 plan are recorded in
  docs-only commit `557d889` on `dev`; all three workflows are green on
  `557d889` (lint-type-test `50332503518`, security `50332503382`,
  packaging `50332503484`); `main` is fast-forwarded to the final `dev`
  closeout commit (ff-only), so both branches are byte-identical (0013).
  **M5 implementation is paused** pending owner editorial-panel review:
  no code, workflow, package metadata, or pin changed.
- After `c8ff104`, editorial-panel feedback batch 1 (0043) is implemented
  in `e8773eb` on `dev`. All three workflows are green on `e8773eb`
  (lint-type-test `50435326790`, security `50435326783`, packaging
  `50435326787`); brain closeout is committed and `main` is fast-forwarded
  (ff-only) to the final `dev` closeout commit, so both branches are
  byte-identical (0013). M5 implementation remains paused pending owner
  editorial-panel review.
- After `e3b216b`, editorial-panel feedback batch 2 (0044) is implemented
  in `b95c8fb` on `dev`. All three workflows are green on `b95c8fb`
  (lint-type-test `50443638111`, security `50443638824`, packaging
  `50443638184`); brain closeout is committed and `main` is fast-forwarded
  (ff-only) to the final `dev` closeout commit, so both branches are
  byte-identical (0013). Dependencies added: exact dnd-kit pins
  `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`,
  `@dnd-kit/utilities@3.2.2` (MIT). M5 implementation remains paused
  pending owner editorial-panel review.
- After `e4cfb7f`, editorial-panel feedback batch 3 (0045) is implemented
  in `278b76d` on `dev`; no dependency or migration was added. All three
  workflows are green on `278b76d` (lint-type-test `50714172535`, security
  `50714172613`, packaging `50714172529`); brain closeout is committed and
  `main` is fast-forwarded (ff-only) to the final `dev` closeout commit, so
  both branches are byte-identical (0013). M5 implementation remains paused
  pending owner editorial-panel review.
- After `0c872bd`, the owner requested the long-term product vision be
  recorded: native Microsoft Word-like authoring with Sphinx as the
  engine. `docs/vision.md` is added (docs-only) on `dev` and linked from
  the docs index, roadmap, brain, and `project-details.md` §1.
  Implementation commit `5e01385`; all three workflows green on
  `5e01385` (lint-type-test `50847045948`, security `50847045519`,
  packaging `50847045495`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  implementation remains paused pending owner editorial-panel review.
  Next approved batches: decision 0046 (code-block language selection)
  and decision 0047 (text alignment).
- After `0b63f47`, code-block language selection (0046) is implemented
  in `192ae17` on `dev`; no migration was added and the only dependency
  change is the direct exact pin `@tiptap/extension-code-block@3.32.1`
  (already installed transitively via StarterKit). All three workflows
  are green on `192ae17` (lint-type-test `50856701860`, security
  `50856701843`, packaging `50856701848`); brain closeout is committed
  and `main` is fast-forwarded (ff-only) to the final `dev` closeout
  commit, so both branches are byte-identical (0013). M5 implementation
  remains paused pending owner editorial-panel review.
- After `d45c8d4`, security dependency update (0048) is implemented in
  `ee29627` on `dev` (owner-approved 2026-12-22): parse5 lock-only
  8.0.1→8.1.1 plus entities 9.0.0, and the engine set docutils
  0.22.4→0.23.2, myst-parser 5.1.0→5.2.1, markdown-it-py 4.2.0→4.4.0,
  mdit-py-plugins 0.6.1→0.8.0 across app/prod/build locks; no migration
  and no new direct package. All three workflows are green on `ee29627`
  (lint-type-test `51090304709`, security `51090304612`, packaging
  `51090304473`); brain closeout is committed and `main` is
  fast-forwarded (ff-only) to the final `dev` closeout commit, so both
  branches are byte-identical (0013). M5 implementation remains paused
  pending owner editorial-panel review.
- After `b3073df`, text alignment (0047) is implemented in `b47a107`
  (plus test-only CI fixes `39c866e`, `abf8ef5`) on `dev`:
  paragraph/heading alignment including nested blocks through four
  icon-only toolbar buttons; canonical `textAlign` with `left` omitted
  and fail-loud `ConversionError`/`422`; RST `.. rst-class:: sd-align-*`
  and MyST fenced `{rst-class}` round-trips; `sd-align-left` normalizes
  to default; conflicting/unknown paragraph/heading classes fail loudly;
  scoped published/editor CSS so section heading classes align only the
  heading child; disclosed heading-level importer fix beneath document
  title/subtitle. No migration and no new dependency. The initial
  implementation commit's CI exposed only two test-only issues (a
  frontend focus-restore wait before Ctrl+S and a DB-gated API fixture
  leading H2 rejected by the RST heading-skip rule), fixed without
  product changes. All three workflows are green on `abf8ef5`
  (lint-type-test `51095719004`, security `51095719122`, packaging
  `51095719273`); brain closeout is committed and `main` is
  fast-forwarded (ff-only) to the final `dev` closeout commit, so both
  branches are byte-identical (0013). M5 implementation remains paused
  pending owner editorial-panel review.
- After `6406596`, live code-block highlighting (0049) is implemented in
  `4baa28f` on `dev`; no migration and no new frontend package, with
  Pygments 2.21.0 promoted to a direct exact backend pin (already pinned
  in all locks). All three workflows are green on `4baa28f`
  (lint-type-test `51403269016`, security `51403269135`, packaging
  `51403269042`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit, so both branches are
  byte-identical (0013). M5 implementation remains paused pending owner
  editorial-panel review.
- After `d69e32c`, paragraph formatting (0050) is implemented in
  `25f86b5` on `dev`: CSS-native relative indentation/spacing/line-height
  attrs on paragraphs/headings, 155 static `rst-class` utilities, combined
  RST/MyST directives, scoped published/editor CSS parity with additive
  explicit spacing, and Word-like toolbar/menu/dialog controls. No
  migration, new dependency, Sphinx extension, inline style, or CSP
  change; aspirational page-layout/print/PDF direction is vision-only.
  All three workflows are green on `25f86b5` (lint-type-test
  `51640730535`, security `51640730622`, packaging `51640730521`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final
  `dev` closeout commit, so both branches are byte-identical (0013). M5
  implementation remains paused pending owner editorial-panel review.
- After `3f6da16`, paragraph formatting refinements (0051) are
  implemented on `dev`: dynamic Add/Remove spacing toggles, toolbar order
  with Special indent quick menu and no standalone dialog button (dialog
  via `Line Spacing Options…`), Word-style line-spacing modes with `At`,
  mutually exclusive `lineHeightAtLeast`/`lineHeightExact` attrs and 187
  static classes, multi-block nested alignment with uniform-only active
  state, and living owner-governed defaults recorded in 0051 and
  `vision.md`. No migration, new dependency, Sphinx extension, inline
  style, or CSP change. Implementation `9e2afa9` on `dev`; all three
  workflows green on `9e2afa9` (lint-type-test `51742524169`, security
  `51742524173`, packaging `51742524199`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  implementation remains paused pending owner editorial-panel review.
- After `9ff54ee` (0051 closeout), paragraph formatting toolbar
  corrections (0052) are implemented on `dev`: custom Tabler-style
  first-line-indent Special Indent glyph, toolbar order Decrease paragraph
  indent → Increase paragraph indent → Special indent → Line and
  paragraph spacing, Special Indent active styling matching other active
  controls and uniform selection state, Special Indent menu surface parity
  with the spacing menu, non-modal toolbar dropdowns with page scrolling
  available while open, outside-click close retaining clicked-target
  focus, and Escape/item/trigger close restoring editor focus. UI-only;
  no schema, backend, migration, dependency, stylesheet, published-theme,
  Sphinx extension, inline style, or CSP change. Implementation sequence
  `f1c2193` (feature) + `db802f6`/`4c56fb3` (test-only async toolbar-menu
  close race fixes) + `de14766` (test-only code-block language popover
  wait fix after post-promotion `main` CI run `51885547699` frontend job
  `160414758118` exposed the same close-auto-focus race; no product
  behavior change); all three workflows green on `de14766` (lint-type-test
  `51886254008`, security `51886253976`, packaging `51886254011`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final
  `dev` closeout commit. M5 implementation remains paused pending owner
  editorial-panel review.
- After `10d2fd0` (0052 closeout), editorial UI feedback corrections (0053)
  are implemented on `dev`: official Tabler `IconMenuDeep` Special Indent
  trigger replacing the local custom glyph; Contents panel fixed
  `.tree-head` + scrollable `.tree-body`; published-sidebar-style
  collapse/expand with persisted editor-scoped `localStorage` state, focus
  handoff, floating expand overlay in loading/empty/document-error states,
  and stacked panel preserved with hidden toggles at ≤760px; Paragraph
  dialog ~720px two-column desktop/single-column narrow with fixed
  per-field hint/error slots and exact validation alerts plus symmetric
  divider spacing. Frontend-only/UI-only; no schema, backend, conversion,
  migration, dependency, published-theme, Sphinx extension, inline style,
  or CSP change. Implementation `308cf7c`; all three workflows green on
  `308cf7c` (lint-type-test `52124113801`, security `52124113789`,
  packaging `52124113779`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  implementation remains paused pending owner editorial-panel review.
- Ordered and unordered list styling (0054) is implemented on `dev`
  according to the owner-approved full-stack plan and overall-depth
  auto-cycling ruling, including conversion/validation, the trusted
  first-party `scriptorium_lists` extension, shared CSS, and editor
  split-button/gallery/Recent UX. Local backend/frontend gates passed
  (two pre-existing environment TLS hostname test failures and
  unavailable browser launch disclosed). Implementation `aa8fef5` pushed
  to `dev`; all three workflows green on `aa8fef5` (lint-type-test
  `52546899744`, security `52546899602`, packaging `52546899596`); brain
  closeout committed (`07aa4f9`) and `main` fast-forwarded (ff-only) to
  the final `dev` closeout commit.
- List rendering refinements (0055) are implemented on `dev` as a narrow
  rendering supersession of 0054 (SVG bullet masks shared with gallery
  previews, uniform optical sizing/centering, ordered markers inside the
  editorial area in an in-flow grid/subgrid column pushing text right,
  collapse-equivalent spacing, unified bordered split-button shell);
  CSS/UI-only, no schema/conversion/migration/dependency/Sphinx-extension/
  inline-style/CSP change. Local gates: backend ruff/format/mypy clean,
  pytest `-W error` **747 passed, 66 skipped** with only two pre-existing
  environment TLS hostname failures and targeted theme test passing;
  frontend format/lint/typecheck/Vitest **16 files / 203 tests**/build/
  high audit pass; docs validator and `git diff --check` pass; headless
  Firefox static fixtures and geckodriver geometry/counter/old-vs-new
  spacing checks pass (staging-app browser pass constrained and
  disclosed). Implementation `c8f38af` pushed to `dev`; all three
  workflows green on `c8f38af` (lint-type-test `53001867557`, security
  `53001867432`, packaging `53001867437`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit.
- Unified list marker layout (0056) is implemented on `dev` as a narrow
  CSS-only supersession of 0055's marker-layout/gutter alignment rules
  (shared per-item grid, flush top-level markers, fixed `0.45em` gap,
  per-item marker cells, nested 32px indent from parent text column, shared
  rhythm/trailing spacing, in-flow bullet masks with underline `left: 0`);
  no schema/conversion/migration/dependency/Sphinx-extension/inline-style/
  CSP change. Local gates: backend ruff/format/mypy clean, pytest
  `-W error` **747 passed, 66 skipped** with only two pre-existing
  environment TLS hostname failures and targeted theme test passing;
  frontend format/lint/typecheck/Vitest **16 files / 203 tests**/build/high
  audit pass; docs validator and `git diff --check` pass; headless Firefox
  static fixtures and geckodriver geometry checks pass (staging-app browser
  pass constrained and disclosed). Implementation `82e283e` pushed to
  `dev`; all three workflows green on `82e283e` (lint-type-test
  `53025624224`, security `53025624101`, packaging `53025624233`); brain
  closeout committed and `main` fast-forwarded (ff-only) to the final
  `dev` closeout commit.
- Native tables program documentation (0057, docs-only, approved
  architecture — implementation not started) is recorded on `dev` in
  `8c8302b` (decision 0057, roadmap plan, 0017 table-exclusion amendment,
  vision/ethos "Word is the floor, not the ceiling" principle, living
  docs/technology/brain); all three workflows green on `8c8302b`
  (lint-type-test `53095454807`, security `53095454802`, packaging
  `53095454744`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. No table code/schema/
  conversion/dependency/CSS/Sphinx-extension/CSP change; Q-TABLE-C/B/A
  and the Phase 4 editorial colour-system dependency remain open; M5
  remains paused under 0042.
- M5 implementation remains paused under 0042 pending owner resumption.
- Before the 0053 tranche: `dev` `10d2fd0`, `main` `10d2fd0`.
- Release promotion is ff-only; never rewrite `main`. Feature work lands
  on `dev` first and must be CI-green before promotion.

## 11. How to resume after an environment change

Read `docs/history/ENVIRONMENT-MIGRATION.md` and follow its checklist.
In short:

1. Clone the repo and check out `dev` at the recorded commit.
2. Install Python 3.14.x, Node 26.13.0, PostgreSQL 18.6, Redis 8.10.2,
   nfpm 2.x, and `gh` if you will verify CI.
3. Create `backend/.venv`, install `backend/requirements.lock`, run
   `npm ci` in `frontend/`.
4. Set `DATABASE_URL`/`REDIS_URL` to live PG18/Redis if available;
   otherwise expect skips and rely on CI for live coverage.
5. Run the full local gates, then `git status`/`git log` and the brain
   resume protocol.
6. Continue only from `HANDOFF.md`; do not start SEO or distribution
   without the owner's plan/rulings. M5 implementation awaits the owner's
   resume after editorial-panel review (decision 0042 +
   `docs/roadmap/m5-packaging-plan.md`).
