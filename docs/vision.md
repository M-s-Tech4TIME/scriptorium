# Vision — Microsoft Word-native authoring on Sphinx

Last updated: 2027-01-01 / Ref: native tables program (0057)

## Owner's vision statement

> The objective is a native Microsoft Word-like authoring experience with
> Sphinx as the engine.

Scriptorium exists so that authors can think about writing and
publishing, not about reStructuredText, MyST Markdown, directive syntax,
or Sphinx configuration. The editing surface should feel familiar to
anyone who writes in Microsoft Word, while every document remains genuine
Sphinx source that builds under the pinned Sphinx engine and serves as a
portable static site.

## The promise

Authors edit in a browser-based, Word-like WYSIWYG surface. They choose
headings, paragraphs, callouts, code languages, alignment, lists, links,
and images using familiar editorial controls. Those controls are never
cosmetic overlays: each one maps through a canonical TipTap JSON document
to validated RST or MyST, which Sphinx builds with warnings treated as
errors, and which the Scriptorium theme serves.

The product is self-hosted and on-premises first, secure by default,
accessible, and zero-network for its artifacts. Sphinx is not hidden as a
second-class export step; it is the engine that gives the authored
document its structure, references, highlighting, search, and durable
HTML output.

## Word is the floor, not the ceiling

Scriptorium is inspired by Microsoft Word, but it is our own editorial
platform. As the owner directed:

> Our own editorial platform is inspired from Microsoft Word, but it
> should have its own improvisations. It should not only attain the user
> experience delivered by Microsoft Word, but also enhance it, expand it
> in its own way, improvise it in its own way, so that it can close the
> gaps where Microsoft Word could not.

We match familiar Word-like editorial behaviors that authors rely on,
then improve them where Word leaves gaps — while preserving source
portability, accessibility, deterministic publishing, and strict
security. **Word is the floor, not the ceiling.** This is a product
principle beside the translation contract, not permission to bypass it.
Where Word's model conflicts with Scriptorium's native structures (for
example ragged table rows, inline styling, or floating/pixel-exact page
positioning), we make a deliberate, owner-approved Scriptorium choice
and document it.

## A compass beside the vision

`docs/ethos.md` records the craft ethos that sits beside this vision: we
value unique, niche, genuinely useful usability, accessibility, and
feature enrichment most when it closes a gap or bridges two things that
should have been connected; and we do not take shortcuts to get there. We
want those bridges perfectly, natively, efficiently, and robustly. This is
not a rule, principle, or gate, and it grants no approvals; it is the
disposition we keep close while doing owner-approved work.

## The Sphinx translation contract

Every authoring capability must satisfy the same chain:

```text
editor action
  → canonical TipTap JSON (tiptap@1)
  → validated reStructuredText or MyST source
  → Sphinx -W build
  → published HTML/CSS/JS
```

That contract has practical consequences:

- **No raw HTML shortcuts, silent drops, or unrepresentable styling.**
  If the editor can show it, it must round-trip through valid Sphinx
  source and publish natively. Constructs outside the approved set fail
  loudly with a clear error instead of degrading quietly.
- **One canonical form.** Both RST and MyST are export targets; the
  canonical document is validated at the trust boundary, and re-import
  preserves the approved semantics.
- **Visual parity is tested.** The editor and the published theme share
  the same design language for approved elements, with automated parity
  checks where drift is possible.
- **Deterministic behavior.** Saving, importing, exporting, and
  rebuilding must not depend on incidental browser state or silent
  heuristics.
- **Living, owner-governed defaults.** Scriptorium defaults are living
  defaults, not accidental library values or implementation side effects.
  Absent attributes follow the current Scriptorium default; explicit
  attributes remain user overrides. The assistant participates by
  proactively recommending default metrics and adjustments for owner
  approval, and defaults change only through an approved decision record
  with matching documentation, tests, and changelog. The current baseline
  is body `17px / line-height 1.65`, headings `line-height 1.25` and
  existing margins, existing paragraph/list/quote margins, zero default
  indentation/text-indent, left alignment, Special Indent `None`, and
  theme-default line spacing; new formatting controls are opt-in
  overrides only.

## Current capability map (through decision 0056)

- Athenaeum, Grimoire, chapter, and folio management with an ordered
  hierarchy and explicit page tree; the editorial Contents panel has a
  fixed header, scrollable tree body, and published-sidebar-style
  collapse/expand with persisted state and a floating expand control
  (0053).
- TipTap-based WYSIWYG editing with headings 1–6, paragraphs,
  inline emphasis/code/links, blockquotes, images, horizontal rules, and
  deterministic RST/MyST round-trip conversion.
- Ordered and unordered list style library (0054): canonical `listStyle`
  on `bulletList`/`orderedList` only (absent means automatic), 15 bullet
  and 15 ordered styles with `sd-list-*` source/theme classes, split-button
  toolbar controls with an accessible Word-style gallery (`Recent`,
  library grid, and `None`), overall-depth automatic marker cycling
  (bullets disc → circle → square; ordered decimal → lower-alpha →
  lower-roman), and bold/italic/underline marker mirroring for uniformly
  marked first paragraphs. Native RST/MyST import/export preserves all
  15 ordered formats and starts (with class + numeric fallback where
  docutils cannot represent a style/start); MyST maps `+` and decimal
  parens natively and uses fenced `{rst-class}` for other explicit styles;
  the trusted first-party `scriptorium_lists` Sphinx extension derives
  published classes, depth cycle classes, marker-formatting classes, and
  `role="list"` with shared CSS parity and no new dependency, migration,
  inline style, or CSP change. List rendering refinements (0055) add
  first-party SVG masks for all 15 bullet styles shared by markers and
  gallery previews with uniform optical sizing/centering and vector
  bold/italic/underline mirroring; split buttons share one 30px bordered
  shell with a visible divider and active fill. List marker layout (0056)
  unifies both list families on one per-item two-column grid: top-level
  markers start flush at the editable text margin (no list-root inset),
  each item owns a `max-content` marker cell followed by a fixed `0.45em`
  gap and its own text column, ordered markers are left-aligned and grow
  rightward (explicit `counter-increment: list-item`; `reversed`
  unsupported/out of scope), bullet masks sit in flow in the matching
  `0.72em` cell with first-line centering and underline `left: 0`, nested
  lists of either type indent `32px` from the parent item's text column,
  and shared trailing/4px paragraph rhythm preserves identical spacing.
  CSS/UI-only, no schema/conversion/dependency/CSP change.
- All 11 published callout kinds (`note`, `seealso`, `tip`, `hint`,
  `important`, `attention`, `caution`, `warning`, `danger`, `error`,
  generic titled admonition) with editor controls, read-only rendering,
  import/export, and published-theme CSS parity.
- Code-block authoring with published-style chrome in the editor (code
  icon, language button/badge, copy button) and a curated 41-language
  allowlist + Code selected manually through a searchable combobox
  (0046). Canonical language values and approved source aliases are
  validated and round-trip through RST/MyST; published output keeps
  Pygments highlighting and theme label parity. Live editor highlighting
  (0049) shows the same pinned Pygments 2.21.0/`ScriptoriumStyle` token
  classes/colors through an authenticated JSON endpoint and ProseMirror
  decorations while canonical JSON stays plain text and published
  artifacts remain fully static with no API dependency.
- Paragraph and heading text alignment (including nested blocks) through
  four icon-only toolbar buttons with `aria-pressed` active state (0047).
  Canonical `textAlign` accepts only `left|center|right|justify` on
  paragraphs/headings (`left` omitted); RST `.. rst-class:: sd-align-*`
  and MyST fenced `{rst-class}` round-trip natively; conflicting or
  unknown paragraph/heading classes fail loudly, and published/editor CSS
  scopes section heading classes to the heading child only.
- Paragraph and heading indentation, spacing, and line spacing (0050,
  refined by 0051) through CSS-native relative attributes validated on
  paragraphs/headings only (`indentStart`, `indentEnd`, `textIndent`,
  `spaceBefore`, `spaceAfter`, `lineHeight`, `lineHeightAtLeast`,
  `lineHeightExact`), 187 bounded static `rst-class` utility classes,
  deterministic combined RST/MyST directives, and published/editor CSS
  parity. Explicit spacing uses an additive block-padding workaround
  where margins would collapse; unset sides retain theme defaults.
  Word-like controls provide quick indent buttons, a Special Indent quick
  menu (`None`, `First Line`, `Hanging`) with the official Tabler
  `IconMenuDeep` trigger icon, dynamic `Add`/`Remove Space
  Before/After Paragraph` toggles, a line-and-paragraph spacing menu, and
  a Paragraph formatting dialog reached through `Line Spacing Options…`
  with mixed values, edit-only application, Word-style line modes
  (`Theme default`, `Single`, `1.5 lines`, `Double`, `At least`,
  `Exactly`, `Multiple`) with an `At` field, concise persistent hints in
  fixed per-field slots that switch to exact validation alerts without
  shifting the layout, a two-column desktop/one-column narrow layout,
  symmetric section-divider spacing, Reset/OK/Cancel/Escape, and focus
  restoration (0053). `Exactly` renders the
  selected rem line-height; `At least` uses the documented
  `max(<value>rem, 1.2em)` approximation. Alignment actions apply across
  all selected nested blocks in one undoable transaction with
  uniform-only active state. The Paragraph formatting column order is
  `Decrease paragraph indent` → `Increase paragraph indent` → `Special
  indent` → `Line and paragraph spacing`; the Special Indent trigger uses
  the same active treatment as other active controls and the Special
  Indent menu shares the spacing menu surface (0052). All four
  paragraph/heading toolbar dropdowns are non-modal so editorial-page
  wheel/touchpad scrolling works while open, and outside clicks close
  them while keeping the clicked target focused. Paragraph formatting
  adds no schema migration, inline style, Sphinx extension, CSP change,
  or new dependency (the list-style extension is separately approved by
  0054).
- Scriptorium's own Sphinx theme with first-party code-block chrome,
  language labels, copy buttons, search, navigation, and responsive
  reading layout.
- Single-editor-at-a-time version history, build snapshots, publication
  pointers, serving, backup/restore, and native TLS deployment.
- Hardened source import: disabled file insertion/raw directives,
  explicit rejection of unsupported constructs, and warning-level
  source errors treated as failures.

## Committed native table program (decision 0057, approved — not yet implemented)

Decision 0057 (2027-01-01) approves native Word-like tables as a
committed full-stack program. **No table implementation has started**;
tables remain rejected by source import and absent from the editor until
Phase 1 replaces those behaviors. The approved architecture and rulings
are in `docs/decisions/0057-native-tables.md`; the research, Word
feature matrix, and detailed plan are in
`docs/roadmap/native-tables-plan.md`.

- **Phase 1 — Core rectangular tables:** canonical table/row/cell/header
  model with rich cell blocks, captions, structural header rows/stub
  columns, vertical alignment (default **middle**), existing paragraph
  `textAlign` for horizontal cell alignment, static responsive
  percentage/rem sizing classes, RST and MyST `list-table` conversion
  with reserved invisible cell metadata, a consolidated first-party
  `scriptorium_theme` Sphinx extension with semantic accessible HTML and
  CSP-safe static classes, editor NodeView/commands/resizing, and
  Word-like toolbar/dialogs/hover controls/keyboard operation. Default
  vertical alignment changes the existing D14 table rule from `baseline`
  to `middle` when implemented.
- **Phase 2 — Advanced formatting (required, not deferred):** named
  table-style library with style options, banded rows/columns, borders,
  and user-adjustable cell margins/padding — all driven by Scriptorium
  theme tokens with no free colour choice. Exact catalogs, presets,
  spacing grids, source encoding, and UI require owner approval before
  implementation.
- **Phase 3 — Spans, merge, and split (mandatory committed follow-on):**
  merge/split operations built on row/column spans. RST grid tables
  support spans; MyST span adaptation is researched and ruled
  separately before implementation, with RST required to have
  merge/split if MyST cannot adapt. This phase cannot be silently
  dropped.
- **Phase 4 — Colour-aware table presentation:** cell shading/
  backgrounds, text/border colours, and palette selection wait for
  Scriptorium's deliberate editorial colour system.
- **Adaptations and boundaries:** rectangular grids with blank-cell
  backfill for Shift left/up instead of Word-style ragged rows; static
  responsive classes instead of inline styles/per-artifact CSS; no
  floating/wrapping tables, page-relative positioning, exact clipping
  heights, pixel/physical widths, or published table JavaScript.

M5 implementation remains paused under decision 0042.

## Editorial scope status

All owner-approved editorial batches through decision 0056 are
implemented. Decision 0057 approves the native table program, recorded
as documentation/architecture only; no table implementation has
started, and Phase 1 exact values/names await owner approval. No other
editorial batch is currently approved, and M5 implementation remains
paused under decision 0042 pending owner review. The future directions
below are aspirational, not commitments.

## Future Word-native capabilities (aspirational, not yet approved)

Potential future steps include cross-references and footnotes, captions
beyond the table caption, find/replace, and deeper keyboard-first
editing. They are directions, not commitments. Each one requires its
own owner ruling, decision record, Sphinx-native representation, RST/MyST
round-trip tests, theme parity, accessibility review, and security
validation before implementation. (Native tables, including their
committed advanced formatting and merge/split/spans phases, are tracked
above under decision 0057 rather than here.)

### Page layout and print (aspirational, not approved)

The long-term Word-like vision also includes a page-layout direction for
documents authored for print as well as the web: a continuous editing
view versus a paginated/page-layout view, explicit paper sizes such as
A4, orientation, page margins, running headers and footers, and
intentional page breaks, with exact print and PDF output produced from
the same editorial composition and canonical TipTap content. This is
vision only. Decisions 0050, 0051, 0052, 0053, 0054, 0055, and 0056 approve none of it:
pagination controls
(such as keep lines together, page break before, and widow/orphan
control) and any print/PDF pipeline remain future directions requiring
their own owner rulings, decision record, Sphinx-native representation,
browser/print evaluation, round-trip and visual-parity tests, and
security validation. The canonical document stays the shared source;
published web artifacts and any future print/PDF output must remain
consistent with it rather than becoming separate hand-maintained
formats.

## What this vision is not

- It is not a clone of Microsoft Word's proprietary file format or a
  replacement for Sphinx.
- It is not a raw HTML/CSS editor with Sphinx appended for rendering.
- It is not permission to add a dependency, schema shape, or Sphinx
  extension without explicit owner approval and a decision record.
- It is not a reason to compromise the retrospective integrity of
  existing documents, security boundaries, or CI gates.

## Guardrails

- **Owner decision authority (Rule 4):** every capability, schema,
  dependency, and exception is owner-approved and recorded.
- **Secure, high-quality code (Rule 2):** validate at trust boundaries,
  sandbox Sphinx builds, keep secrets out of the repository, and keep
  SAST/dependency gates blocking.
- **Zero skipped warnings (Rule 6):** no suppression without an approved,
  scoped, expiring exception.
- **Regression integrity (Rule 8):** preserve approved behavior and add
  regression coverage for every new behavior.
- **Living documentation (Rule 1):** this vision evolves with the
  documented decisions, never ahead of them.
- **Living, owner-governed defaults (0051):** default metrics are
  explicit, documented, tested, and changed only with owner approval.
