# Vision — Microsoft Word-native authoring on Sphinx

Last updated: 2026-12-24 / Ref: text indentation and spacing (0050)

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

## Current capability map (through decision 0050)

- Athenaeum, Grimoire, chapter, and folio management with an ordered
  hierarchy and explicit page tree.
- TipTap-based WYSIWYG editing with headings 1–6, paragraphs,
  inline emphasis/code/links, lists, blockquotes, images, horizontal
  rules, and deterministic RST/MyST round-trip conversion.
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
- Paragraph and heading indentation, spacing, and line spacing (0050)
  through CSS-native relative attributes validated on paragraphs/headings
  only (`indentStart`, `indentEnd`, `textIndent`, `spaceBefore`,
  `spaceAfter`, `lineHeight`), 155 bounded static `rst-class` utility
  classes, deterministic combined RST/MyST directives, and published/editor
  CSS parity. Explicit spacing uses an additive block-padding workaround
  where margins would collapse; unset sides retain theme defaults.
  Word-like controls provide quick indent buttons, a line-and-paragraph
  spacing menu, and an Indentation/Spacing dialog with mixed values,
  edit-only application, inline validation, Reset/OK/Cancel/Escape, and
  focus restoration. No schema migration, inline style, Sphinx extension,
  CSP change, or new dependency.
- Scriptorium's own Sphinx theme with first-party code-block chrome,
  language labels, copy buttons, search, navigation, and responsive
  reading layout.
- Single-editor-at-a-time version history, build snapshots, publication
  pointers, serving, backup/restore, and native TLS deployment.
- Hardened source import: disabled file insertion/raw directives,
  explicit rejection of unsupported constructs, and warning-level
  source errors treated as failures.

## Editorial scope status

All owner-approved editorial batches through decision 0050 are
implemented. No further editorial batch is currently approved, and M5
implementation remains paused under decision 0042 pending owner review.
The future directions below are aspirational, not commitments.

## Future Word-native capabilities (aspirational, not yet approved)

Potential future steps include richer Word-like editing affordances such
as tables with native Sphinx representations, cross-references and
footnotes, captions, find/replace, and deeper keyboard-first editing.
They are directions, not commitments. Each one requires its own owner
ruling, decision record, Sphinx-native representation, RST/MyST
round-trip tests, theme parity, accessibility review, and security
validation before implementation.

### Page layout and print (aspirational, not approved)

The long-term Word-like vision also includes a page-layout direction for
documents authored for print as well as the web: a continuous editing
view versus a paginated/page-layout view, explicit paper sizes such as
A4, orientation, page margins, running headers and footers, and
intentional page breaks, with exact print and PDF output produced from
the same editorial composition and canonical TipTap content. This is
vision only. Decision 0050 approves none of it: pagination controls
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
