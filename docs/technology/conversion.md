# Conversion layer (M2, decision 0017)

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

TipTap JSON (`tiptap@1`) ↔ reStructuredText / MyST. Single canonical form for
storage; the converters are the only place that knows both representations.

```
backend/app/conversion/
├── tiptap.py      typed builders + canon_doc (the canonicalizer)
├── languages.py   curated code languages + source alias rules (0046)
├── import_doc.py  import_document(text, "rst" | "myst") → TipTap JSON
├── export_rst.py   TipTap JSON → RST
└── export_myst.py  TipTap JSON → MyST (CommonMark)
```

## Canonical TipTap form (`tiptap_doc_canon`)

`canon_doc` makes round trips deterministic

- marks sorted alphabetically (`bold, code, italic, link, strike, underline`),
- empty paragraphs / empty containers dropped,
- falsy attrs omitted: `start` 1 on ordered lists, empty `language`,
- code-block text loses its trailing newline,
- code-block `language` is validated against the curated canonical
  allowlist and omitted when absent, `null`, or empty (0046),
- paragraph/heading `textAlign` is validated (`left|center|right|justify`),
  `left`/`null`/absent is omitted, and any other value or `textAlign` on
  another node type raises `ConversionError` (0047),
- paragraph/heading formatting (0050, refined by 0051; UI-only 0052/0053
  corrections do not change conversion) is allowed only
  on `paragraph`/`heading` (including nested blocks): `indentStart`/
  `indentEnd` `0–6` rem, `textIndent` `±0.25–4` rem, `spaceBefore`/
  `spaceAfter` `0–4` rem (all `0.25`-rem grid), `lineHeight` `1–3`
  (`0.05` grid), and `lineHeightAtLeast`/`lineHeightExact` `0.25–4` rem
  (`0.25`-rem grid). `null`/absent normalizes to unset; zero indentation/
  text-indent is omitted while explicit zero spacing and `lineHeight: 1`
  are retained. At most one of `lineHeight`, `lineHeightAtLeast`, and
  `lineHeightExact` may be active; conflicts fail loudly. Wrong node
  types, non-numeric/boolean/non-finite values, and off-grid/out-of-range
  values raise `ConversionError`; the editor canonicalizer preserves
  invalid/off-grid/conflicting/wrong-node values so the server rejects
  them loudly (0050/0051),
- optional `listStyle` (0054) is allowed only on `bulletList` and
  `orderedList`; valid tokens are the 15 `bullet-*` tokens on bullet lists
  and the 15 `ordered-<family>-<delimiter>` tokens on ordered lists
  (`upper-roman`/`upper-alpha`/`decimal`/`lower-alpha`/`lower-roman` ×
  `period`/`paren`/`parens`). `null`/absent is omitted; unsupported tokens,
  non-strings, wrong-family tokens, and `listStyle` on other node types
  raise `ConversionError`. Absence means automatic depth-cycle behavior;
  explicit `bullet-disc`/`ordered-decimal-period` are retained as fixed
  styles,
- `hardBreak` is a node (never a `"\n"` text node),
- one `admonition` node shape (`{type:"admonition", attrs:{kind,title?},
  content:[…]}`) with typed kinds omitting `title` and the generic kind
  requiring a trimmed, single-line, non-empty plain-text title; headings
  anywhere inside a callout are rejected, empty callouts are dropped, and
  nested callouts/lists/quotes/code/images are preserved.

Writers additionally merge adjacent text runs that share identical marks —
the same invariant the importer guarantees, so JSON output is stable
independent of input tokenization.

## Import (both formats, one walker)

Both sources parse via docutils: RST via `docutils.core.publish_doctree`,
MyST via `myst_parser.parsers.docutils_.Parser`. `report_level`/`halt_level`
are pushed to 5 (nothing printed); the walker inspects system messages
itself

- level ≥ 2 (warning/error/severe) → `ConversionError` — import fails
  loudly; warning-level constructs may not silently degrade,
- level 0–1 (debug/info) → tolerated.

Import is hardened for untrusted source: docutils file insertion and raw
directives are disabled (`file_insertion_enabled=False`,
`raw_enabled=False`), MyST `{eval-rst}` is rejected explicitly, and
`.. include::` / `.. raw::` (and their fenced forms) therefore fail with
`ConversionError`. Admonition directive registrations are scoped to one
parse and docutils' global registry is restored afterward.

Shape notes (probe-verified, docutils 0.23.2 / myst-parser 5.2.1)

- code language lives in `literal_block` classes (`['code', 'python']`);
  plain `::` blocks have no class. Import treats `[]`/`['code']` as Code,
  normalizes approved source shorthands/case and maps `text` to Code, and
  fails loudly on unknown tokens, extra classes, or a non-`code` leading
  class (0046).
- RST strike/underline come from `.. role:: strike|underline` as `inline`
  nodes carrying a class; role content is plain text (no nested markup).
- MyST strike/underline arrive as raw HTML markers `<s>…</s>`, `<u>…</u>`,
  plus `<em>/<strong>` for edge-space runs the asterisk delimiters
  cannot carry. The import walk threads a tag stack so sibling closers
  match; unbalanced tags raise.
- MyST hard breaks are TWO raw siblings: html `<br />` and a latex twin
  containing only backslashes (the twin is ignored). A hard break becomes a
  `"\n"` run that splits into `hardBreak` nodes — real text never contains
  `\n` (inline whitespace is collapsed to one space on parse).
- docutils builds heading levels sequentially from style-introduction
  order. Single-section docs collapse title/subtitle directly under the
  document; a hand-written `# A` followed immediately by `## B` maps to the
  same title/subtitle convention. The importer restores both (level 1 and
  level 2), and sections beneath a document-level title/subtitle are
  offset so child heading levels stay intact (0047 fix). Skipped levels are
  not representable (see export).
- Paragraph/heading alignment classes (`sd-align-*`, 0047) map to canonical
  `textAlign`; `sd-align-left` normalizes to default, section/document/
  subtitle heading-container classes attach to the heading only, conflicting
  alignment classes and unknown classes on paragraphs/headings/containers
  fail loudly, and unrelated node types retain their existing class
  behavior. Paragraph classes on line-block paragraphs map to `textAlign`
  on the resulting paragraph node.
- Paragraph formatting classes (0050, extended by 0051; 0052 and 0053 are
  UI-only) accept the
  bounded static class set (`sd-indent-start-*`, `sd-indent-end-*`,
  `sd-text-indent-*`/`sd-text-indent-h*`, `sd-space-before-*`,
  `sd-space-after-*`, `sd-line-height-*`, `sd-line-height-at-least-*`,
  `sd-line-height-exact-*`) combined with alignment classes in any order;
  values are validated against the same grids/ranges. Unknown, malformed,
  duplicate/conflicting (including multiple line-spacing attrs), off-grid,
  or out-of-range formatting classes fail loudly. Section/document/subtitle
  heading classes map to the heading child only (preserving 0047), and
  line-block paragraph classes map to the resulting paragraph node;
  line-block `textIndent` applies to the first line via CSS.
- List styles (0054): `sd-list-<token>` classes are authoritative and
  must name a known token matching the list type; conflicting classes,
  unknown `sd-list-*` tokens, and wrong-type tokens fail loudly, while
  unrelated non-`sd-list-*` list classes stay ignored per 0047. Native
  marker styles also map: RST/MyST ordered markers map all 15
  family/delimiter forms (`a.` → `ordered-lower-alpha-period`, `1)` →
  `ordered-decimal-paren`, `(1)` → `ordered-decimal-parens`, etc.);
  plain `1.` maps to automatic (no `listStyle`). RST/MyST
  bullets map native `•` to `bullet-disc` and `+` to `bullet-plus`;
  structural `-`, `*`, `‣`, and `⁃` stay automatic bullets. A class
  conflicting with a non-default native marker style fails loudly; an
  explicit decimal-period class with plain `1.` stays explicit. Ordered
  starts are preserved including `0` and `null`/absent normalizes to `1`.
- Images import as TipTap `image` nodes with `src`/`alt`/`title`. The
  document API accepts only local media URLs owned by the same grimoire
  (`/_static/media/{uuid}.{ext}`); remote/data/inline images are rejected.
- Admonitions import for the 11 published kinds (`note`, `seealso`,
  `tip`, `hint`, `important`, `attention`, `caution`, `warning`,
  `danger`, `error`, generic `admonition`). Typed kinds carry only
  `kind`; the generic kind takes its authored title (plain text only).
  MyST import enables `colon_fence` and registers `seealso` without
  starting Sphinx. Version-change directives (`versionadded`,
  `versionchanged`, `deprecated`, `versionremoved`, and `version-*`
  aliases), `:collapsible:`, `:class:`/`:name:` options, and headings
  inside callouts fail loudly. Nested callouts, lists, blockquotes, code,
  images, and CJK content are supported.
- Tables, footnotes, math and other out-of-scope constructs raise
  `ConversionError` (Q-M2-1 = editor starter-kit set plus images).
  **Approved table program (decision 0057, docs-only — not yet
  implemented):** Phase 1 will add rectangular rich tables to both RST
  and MyST, exporting deterministically as standard `list-table` source
  with standard options (`:widths:`, `:header-rows:`, `:stub-columns:`,
  `:width:`, `:align:`, classes, caption) and reserved invisible cell
  metadata comments (`.. sd-cell: ...` in RST / `% sd-cell: ...` in
  MyST, row metadata on the row's first cell, consumed/hoisted by the
  trusted Sphinx extension; malformed/unknown fail import). Canonical
  shape: `table` (`caption`, `colWidths` integer percentages summing to
  100, `tableWidth`, `align`, `headerRows`, `stubColumns`), `tableRow`
  (`minHeight`), `tableCell`/`tableHeader` (`verticalAlign` top/middle/
  bottom, omitted = middle); approved rich cell blocks are paragraphs,
  lists, blockquotes, code blocks, images, admonitions (no headings/
  nested tables/spans in Phase 1); caps 20 columns/200 rows/4,000 cells;
  empty-cell sentinel paragraph; all defaults omitted and invalid/
  unrepresentable constructs fail loudly. Import accepts exact RST/MyST
  rectangular forms and normalizes export to `list-table`. Exact grids,
  bounds, metadata keys/grammar, class tokens, and alignment domain are
  Q-TABLE-C awaiting owner approval; until Phase 1 is implemented the
  importer/validator behavior above remains in force. Phase 2 (advanced
  formatting: style library, banding, borders, cell margins/padding;
  theme tokens only, no free colour) and Phase 3 (spans/merge/split;
  MyST adaptation research pending Q-TABLE-A, RST grid tables with
  `morecols`/`morerows` proven viable) are approved committed phases;
  Phase 4 colour-aware tables await an editorial colour system. Full
  record: `docs/decisions/0057-native-tables.md` and
  `docs/roadmap/native-tables-plan.md`.

## Export

Common structure: hard breaks → escaped text runs; paragraph lines are
guarded so text cannot re-parse as structure (leading `.. `, bullets
`* - +`, `#`, enumerator dots `5\. `, `=`/`-`/`_*` bars setext/transition
lookalikes, parenthesized enumerators).

### RST specifics

- heading characters `{1: '=', 2: '-', 3: '~', 4: '^', 5: '"', 6: '+'}`,
  bar width from `docutils.utils.column_width` (CJK-safe); level 1 emits
  overline + underline.
- paragraph internal breaks → `.. line-block::`.
- inline literals use double backticks (single = interpreted text), content
  is raw (no escape processing inside literals), delimiters widened past
  embedded backticks.
- strike/underline via `.. role::` prelude emitted on first use.
- fail-loud (docutils 0.23.2 does not nest inline markup

  - more than one mark on a run (bold+italic, code+anything, …),
  - link plus any text mark (references nest nowhere, content is plain),
  - edge spaces inside marked/link runs (`**\ x**` loses the space),
  - heading level skips (levels are sequential over reintroduced styles).

### MyST specifics

- CommonMark; fenced code blocks; `\<`-style punctuation escapes.
- `***x***` for bold+italic; code spans keep single-side edge spaces and
  pad both-side spaces (CommonMark strips one space per side only when
  both edges are spaces).
- strike/underline as `<s>/<u>` raw HTML; edge-space bold/italic as
  `<strong>/<em>` — all re-imported as marks by the importer.
- heading level skips fail loud like RST (docutils builds the same
  hierarchy from the token stream).

### Alignment (0047)

- RST emits `.. rst-class:: sd-align-center|sd-align-right|sd-align-justify`
  before the aligned paragraph/heading at the correct indentation; MyST
  emits a fenced `` ```{rst-class} sd-align-* `` block (never `{class}`).
  `sd-align-left` is never emitted (left is canonical default). Exporters
  recursively pre-validate every `textAlign` in the raw tree (including
  `doc`/`listItem`) and fail loudly on invalid values/node types.

### Paragraph formatting (0050, refined by 0051; 0052 and 0053 are UI-only)

Decisions 0052 and 0053 change only editor toolbar/menu presentation,
panel layout, and Paragraph dialog presentation; the formatting schema,
validation grids, 187 static classes, and RST/MyST conversion rules below
are unchanged.

- RST emits one `.. rst-class::` directive before the formatted paragraph/
  heading at the correct indentation; MyST emits one fenced
  `` ```{rst-class} `` block (never `{class}`). Classes from alignment and
  formatting are combined deterministically in order: alignment,
  `indentStart`, `indentEnd`, `textIndent`, `spaceBefore`, `spaceAfter`,
  `lineHeight`, `lineHeightAtLeast`, `lineHeightExact`.
- Classes use `p` for the decimal point (for example `0.25` → `0p25`,
  `1.15` → `1p15`) and `h` for negative/hanging text indent (for example
  `-0.75` → `sd-text-indent-h0p75`). There are 187 static classes:
  24 `sd-indent-start-*`, 24 `sd-indent-end-*`, 32
  `sd-text-indent-*`/`sd-text-indent-h*`, 17 `sd-space-before-*`,
  17 `sd-space-after-*`, 41 `sd-line-height-*`, 16
  `sd-line-height-at-least-*`, and 16 `sd-line-height-exact-*`. The
  exporter never emits author-supplied CSS or inline styles.
- Line spacing attrs are mutually exclusive; canonical conflicts and
  conflicting classes fail loudly. Exporters recursively pre-validate
  every paragraph/heading formatting attribute in the raw tree and fail
  loudly on invalid values, conflicts, or wrong node types, matching the
  canonicalizer.

### List styles (0054)

Decisions 0055 and 0056 refine only rendering/presentation CSS and list UI
(SVG bullet masks, split-button shell, spacing, and shared per-item marker
layout); conversion, validation, native marker mapping, fallbacks, and
round-trip contracts in this section are unchanged.

- Exporters pre-validate `listStyle` across the raw tree and fail loudly
  on invalid values, wrong-family tokens, or wrong node types.
- RST ordered lists emit native markers for all 15 formats whenever
  docutils can represent the style and start: decimal supports any
  `start >= 0`; alpha/roman require `start >= 1`; alpha is limited to
  values 1–26 and excludes `start = 9` (`i.`/`I.` parses as roman);
  roman is limited to 1–4999 and excludes ambiguous single-letter starts
  `{5, 10, 50, 100, 500, 1000}` (`v/x/l/c/d/m` parse as alpha). Other
  cases fall back to `.. rst-class:: sd-list-<token>` with numeric
  markers preserving `start`. Explicit `ordered-decimal-period` always
  emits numeric markers plus its class directive; automatic lists emit
  numeric markers without a class.
- RST bullets emit native `•` for `bullet-disc` and `+` for
  `bullet-plus`; automatic lists use `-`; the other 13 explicit styles
  emit `.. rst-class:: sd-list-<token>` with `-`.
- MyST ordered lists emit native `1.` for automatic lists, native `N)`
  markers for `ordered-decimal-paren`, and native `N.` markers plus a
  fenced `` ```{rst-class} sd-list-<token> `` directive for every other
  explicit style (including explicit `ordered-decimal-period`). MyST
  bullets emit native `+` for `bullet-plus` and native `-` plus fenced
  `{rst-class}` for every other explicit style. Starts are preserved.
- `sd-list-*` classes are authoritative on import; `-`/`*`/`‣`/`⁃`
  bullets stay automatic, while native `•`/`+` map to `bullet-disc` /
  `bullet-plus`.

### Code blocks

- RST emits `.. code:: <canonical-id>` or plain `::` for Code; MyST emits a
  fenced block with the canonical info string. Exporters validate the
  canonical allowlist and fail loudly on aliases, `default`/`none`, or
  non-string values (0046). Every canonical id is a pinned-Pygments lexer,
  so published highlighting remains intact. Live editor highlighting (0049)
  reuses those canonical ids and the pinned Pygments 2.21.0 +
  `ScriptoriumStyle` class mapping through `app/highlighting.py` /
  `POST /api/v1/highlight` (JSON segments only, 100k cap); canonical TipTap
  JSON and RST/MyST source remain plain code text with no token spans.

### Images

- RST: `.. image:: <src>` with optional `:alt:`/`:title:`; the writer
  requires a single URL without whitespace.
- MyST: `![alt](src "title")`; `]` and `"` in alt/title are escaped.
- Image sources must be canonical media URLs; uploads are sniffed and
  validated at the API boundary, then copied into each build artifact.

### Admonitions

- RST: typed directives (`.. note::`, `.. seealso::`, …) omit titles;
  generic `.. admonition:: <title>` escapes the title. Bodies are
  indented; nested callouts and block content round-trip.
- MyST: fenced `` ```{note} `` / `` ```{admonition} <title> `` forms;
  fence width grows past the longest backtick run in the body, and
  nested fences are indented correctly. Standalone image paragraphs are
  lifted so the image node survives re-import.
- RST blockquotes emit a dropped `..` comment marker when inside an
  indented container (or after a block that can absorb following indented
  content) so docutils does not fold the quote into the preceding block.

## Guarantees

For every corpus case in `tests/test_roundtrip.py`, in both directions

1. `export(canon(doc))` → `import` → JSON equals the canonical doc,
2. re-exporting the imported JSON returns the identical source text
   (idempotency).

The corpus includes all 11 admonition kinds plus nested callouts,
lists, quotes, code, images, punctuation/CJK titles, all 41 canonical
code languages and source aliases in both directions, paragraph/heading
alignment classes (including section/document heading containers,
left normalization, conflicting/unknown class failures, and heading-level
restoration beneath document titles/subtitles), and paragraph formatting
grids/ranges, combined class directives, order-independent import,
conflict/unknown-class failures, line-spacing attr conflicts,
section-heading scoping, At least/Exactly round-trips, and line-block
round-trips (0050/0051), plus the RST/MyST security, code-language, alignment,
and unsupported-construct failures.
