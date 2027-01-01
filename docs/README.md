# docs/ — Scriptorium living documentation (index)

> Rule 1: docs are a first-class deliverable, updated in the same commit as code.
> Rule 4: any change to approved content needs owner approval + decision record.

## Map
- `brain/` — fast-resume memory. Start here after `AGENTS.md`. See `brain/README.md`.
- `history/` — project-wide narrative + environment-migration handoff (`PROJECT-HISTORY.md`, `ENVIRONMENT-MIGRATION.md`).
- `onboarding/` — zero-to-productive: `getting-started.md`, `codebase-map.md`, `common-tasks.md`, `agent-guide.md`.
- `architecture/` — system design, data flow, module boundaries.
- `decisions/` — numbered ADRs `0001-*.md`, immutable once accepted.
- `structure/` — file/folder layout + naming conventions.
- `development/` — coding standards, testing, branching, commits, Rule 6 enforcement.
- `security/` — threat model, secure-coding rules, decisions.
- `technology/` — each technology: version, release/support dates, why, where used + `compatibility-matrix.md`.
- `operations/` — deploy, config, environments, runbooks, admin install guide.
- `changelog/` — per-push entries.
- `roadmap/` — phases, milestones, gates.
- `vision.md` — living vision: Microsoft Word-native authoring with Sphinx as the engine.
- `ethos.md` — craft ethos: no shortcuts; native, efficient, robust bridges alongside the vision.

## Status (2027-01-01)
M0–M4 implementation, serving (0035), URL durability (0036), backup/restore
(0039), server move/first-run + built-in TLS (0040), and page-level path
aliases (0041) are implemented. Decision 0041 adds automatic transactional
`latest`/`stable` page-path history and relative `308` fallback serving
with backup/restore/CLI support, amending 0036 B1; numbered builds stay
immutable and there is no manual alias UI/API. M5 packaging/hardening
decisions Q-M5-A…M are approved in decision 0042 (amending 0002's distro
baseline to Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9/RHEL 9 proxy,
Fedora 45); the execution plan is `roadmap/m5-packaging-plan.md`.
**M5 implementation is not started** — paused for owner review of the
already-built editorial panel. During that review, feedback batch 1
(decision 0043) is implemented: distinct inline-code/code-block icons,
icon-only Radix heading menu (Paragraph + H1–H6) with heading levels
expanded to 1–6, locally vendored Inter faces in the frontend, and
`.tiptap` typography mirrored to the published `.sd-article` surface.
Feedback batch 2 (decision 0044) is also implemented: a standalone
Paragraph button beside the icon-only H1–H6 heading menu; drag-and-drop
and explicit keyboard organization of chapters/folios (`@dnd-kit/core`
6.3.1, sortable 10.0.0, utilities 3.2.2, MIT); an icon-only back link to
the parent athenaeum; and editorial vocabulary (Athenaeum, Grimoire,
chapters, folios) across editorial UI copy. Feedback batch 3 (decision
0045) is also implemented: the first toolbar controls are the icon-only
Heading level H1–H6 dropdown, the standalone Paragraph button, then the
Admonition dropdown; all 11 published callout kinds round-trip through
RST and MyST and are editable in the editor (insert/convert/remove,
generic title validation, static read-only titles) with published-theme
CSS parity; source import now disables file insertion/raw directives,
rejects `{eval-rst}`, and fails on warning-level messages.
Code-block language selection (decision 0046) is implemented: a curated
41-language allowlist + Code with approved friendly labels and source
aliases, strict canonical/import/export validation (unknown/extra source
classes and invalid canonical values fail loudly with `422`), a searchable
manual-only language combobox in published-style editor chrome (the
no-live-coloring clause was superseded by 0049), theme label parity, and
the already-installed `@tiptap/extension-code-block@3.32.1` promoted to a
direct exact pin.
Text alignment (decision 0047) is implemented: left/center/right/justify
for paragraphs and headings (including nested blocks) through four
icon-only toolbar buttons with `aria-pressed` active state; canonical
`textAlign` with `left` omitted and fail-loud `422` validation; RST
`.. rst-class:: sd-align-*` and MyST fenced `{rst-class}` round-trips;
unknown/conflicting paragraph/heading classes fail loudly; published and
editor CSS scope section heading classes to the heading child only. No
new dependency or migration.
Prerequisite security dependency update (decision 0048) is implemented:
the engine set is now docutils 0.23.2 / MyST-Parser 5.2.1 (with
markdown-it-py 4.4.0 and mdit-py-plugins 0.8.0), fixing the docutils
advisories, and the frontend dev/test lock moves parse5 8.0.1 → 8.1.1
(entities 9.0.0); `pip-audit --strict` and
`npm audit --audit-level=high` pass with no suppressions. No M5 code,
workflow, package metadata, or M5 dependency pin has changed.
Live code-block syntax highlighting (decision 0049) is implemented:
authenticated no-DB `POST /api/v1/highlight` returns inert JSON
`{text, class}` token segments from pinned Pygments 2.21.0 +
`ScriptoriumStyle` (promoted to a direct exact backend pin; exact canonical
41-language allowlist, 100,000-character cap, `422` rejects, no detection),
and the editor ProseMirror decoration plugin highlights on load/typing/
language changes/read-only with approved 120 ms debounce, stale-response
ignore, plain-text fallback, and meta-only transactions that preserve
canonical plain-text JSON/selection/undo/dirty/save; all 56 published
Pygments token selectors are mirrored under `.tiptap .sd-cb`. Published
artifacts remain static with build-time Pygments and no API dependency.
Text indentation, paragraph spacing, and line spacing (decision 0050,
refined by 0051 and corrected by 0052 and 0053) are implemented: CSS-native
relative attributes on
`paragraph`/`heading` only (`indentStart`, `indentEnd`, `textIndent`,
`spaceBefore`, `spaceAfter`, `lineHeight`, plus mutually exclusive
`lineHeightAtLeast`/`lineHeightExact` from 0051) with fail-loud
`ConversionError`/`422` validation, 187 static `rst-class` utility
classes, deterministic combined RST/MyST directives, published/editor CSS
parity (logical inline margins, `text-indent`, unitless line-height,
`line-height` rem values for `Exactly`, `max(<value>rem, 1.2em)` for
`At least`, and an additive explicit spacing workaround using zeroed base
margin plus block padding), and Word-like toolbar/menu/dialog controls
(quick indent, Special Indent quick menu, dynamic Add/Remove spacing
toggles, line-and-paragraph spacing menu, and a Paragraph formatting
dialog opened via `Line Spacing Options…` with mixed/edit-only/reset/
validation/focus behavior and Word-style line modes). Decision 0052
records owner-approved corrections: the Special Indent trigger matches
other active controls, Paragraph formatting order is Decrease paragraph
indent → Increase paragraph indent → Special indent → Line and paragraph
spacing, the Special Indent menu matches the spacing menu surface, and
all four toolbar dropdowns are non-modal so editorial-page wheel/touchpad
scrolling remains available while open with outside clicks dismissing
them and keeping the clicked target focused. Decision 0053 records the
next owner-approved UI corrections: the Special Indent trigger uses the
official Tabler `IconMenuDeep` icon, the Contents panel has a fixed
header with a scrollable body and published-sidebar-style collapse/
expand persisted in editor-scoped `localStorage` with a floating expand
button (narrow layout keeps the stacked panel visible), and the
Paragraph formatting dialog is widened to a two-column desktop layout
(single column narrow) with fixed hint/error slots and symmetric divider
spacing. Alignment (0047)
applies across all selected nested blocks in one undoable transaction
with uniform-only active state. Preserved Scriptorium defaults remain
body 17px/line-height 1.65, headings 1.25 and existing margins, existing
paragraph/list/quote margins, zero default indentation/text-indent, left
alignment, Special Indent None, and theme-default line spacing; the
living-defaults principle is recorded in 0051 and `vision.md`. No
migration, new dependency, Sphinx extension, inline style, or CSP
change. `vision.md` records the aspirational future of a continuous vs.
paginated/page-layout mode with A4/margins/headers-footers/page-breaks
and print/PDF from the same editorial composition; none of that is
approved or implemented. Ordered and unordered list styling (decision 0054) is implemented: a
canonical optional `listStyle` on `bulletList`/`orderedList` only (absent
means automatic overall-depth cycling; explicit defaults are stored),
15 bullet styles and 15 ordered family/delimiter styles with
`sd-list-*` source/theme classes, native RST/MyST import/export for all
15 ordered formats and starts (with class + numeric fallbacks where
docutils cannot represent the style/start), authoritative class
directives with fail-loud conflicts/unknown/wrong-type validation while
unrelated non-`sd-list-*` classes stay ignored per 0047, and a first-party trusted
Sphinx extension (`scriptorium_lists`, source
`theme/scriptorium/lists.py`, no new dependency) deriving published
classes, depth cycle classes, uniform first-paragraph marker
bold/italic/underline classes, and `role="list"`. The editor provides
split-button bullet/numbered controls with an accessible Word-style
gallery (`Recent`, library grid, and `None`), multi-level exact-style
application, `None` unwrapping, and shared `.tiptap`/`.sd-article` CSS
parity; Recent styles persist browser-locally in
`scriptorium-editor-recent-list-styles`. No database migration, CSP
change, inline style, or new package is involved. List rendering
refinements (decision 0055) are implemented, narrowly superseding only
0054's bullet glyph rendering, marker geometry/layout, and split-button
styling: all 15 bullet styles render from first-party 16×16 SVG data-URI
masks shared by editor/published markers and masked gallery previews
(uniform `0.72em` optical box/`0.45em` gap, first-line centering, vector
bold/italic/underline mirroring), and split buttons render as a unified 30px
bordered shell with a visible 1px divider and active root fill
(`#c7dccf`/`accent-soft`/`accent-strong`). List marker layout (decision
0056) is implemented, narrowly superseding only 0055's marker-layout/gutter
alignment rules: both unordered and ordered lists share one per-item
two-column grid (flush top-level markers at the editable text margin, no
list-root inset, each item's own `max-content` marker cell followed by a
fixed `0.45em` gap and its own text column, direct children `min-width: 0`),
ordered markers are left-aligned and grow rightward with explicit
`counter-increment: list-item` (`reversed` unsupported/out of scope), bullet
masks sit in flow in the matching `0.72em` cell with an underline anchored
at `left: 0`, nested lists of either type indent `32px` from the parent
item's text column, and shared trailing/4px paragraph rhythm preserves
identical spacing for both families. CSS/UI-only: no schema, conversion,
database, migration, dependency, Sphinx extension, inline style, or CSP
change (existing `img-src 'self' data:` covers the SVG masks). Native
tables (decision 0057, 2027-01-01) are recorded as an owner-approved
committed full-stack program: Phase 1 core rectangular tables in RST and
MyST with rich cells, captions, header/stub structure, vertical
alignment defaulting to Middle (D14 `baseline` → `middle` when
implemented), existing `textAlign` horizontal cell alignment, static
responsive sizing classes, consolidated first-party `scriptorium_theme`
Sphinx translator with semantic accessible HTML and CSP-safe static CSS,
and Word-like editor controls; Phase 2 required advanced formatting
(table style library, banding, borders, cell margins/padding, theme
tokens only — colour deferred); Phase 3 mandatory committed merge/split/
spans with MyST research and RST grid-table fallback; Phase 4
colour-aware presentation pending an editorial colour system. The
approval is documentation/architecture only — no table code, schema,
conversion, dependency, CSS, extension, or CSP change has started. Full
detail: `decisions/0057-native-tables.md` and
`roadmap/native-tables-plan.md`. `vision.md` records the owner's living
Microsoft Word-native authoring vision with Sphinx as the engine, the
"Word is the floor, not the ceiling" principle, its translation contract,
current capabilities through 0056, and the approved table program (not
yet implemented). `ethos.md` records the owner's companion craft ethos —
no shortcuts; unique, niche usability, accessibility, and feature
enrichment realized as native, efficient, robust bridges — as a living
compass beside the vision, not a rule or principle. Distribution and the
dedicated SEO phase remain later; SEO still requires its own plan and
owner rulings. All editorial batches through 0056 are implemented;
decision 0057 approves the native tables program (not started, waiting on
Phase 1 contract values Q-TABLE-C); M5 implementation remains paused
under 0042.
Approved: Q1–Q23, Rules 1–8. See `brain/DECISIONS-INDEX.md`.
