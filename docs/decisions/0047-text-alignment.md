# 0047 — Text alignment (paragraphs and headings)

- **Status:** accepted and implemented (implementation commit `b47a107`
  plus test-only CI fixes `39c866e` and `abf8ef5` on `dev`; all three
  workflows green on `abf8ef5`; brain closeout and `main` ff-only
  promotion recorded in the brain closeout commit)
- **Decided:** 2026-12-21 (owner ruled in Plan mode)
- **Scope:** left/center/right/justify alignment for paragraphs and headings
  (including nested blocks) via a local TipTap extension, four icon-only
  toolbar buttons, canonical `textAlign` validation, RST/MyST `rst-class`
  round-trip, fail-loud unsupported/conflicting class import, and scoped
  published/editor theme CSS. No database migration, no new dependency, no
  M5 implementation (M5 remains paused under 0042).
- **Disclosed importer fix:** heading-level restoration beneath a
  document-level title and/or subtitle is fixed in `import_doc.py` so
  headings remain correctly leveled when alignment classes are present
  (details below).

## Context

The owner ruled the editorial alignment batch (0047) after decision 0046
(code-block language selection), while M5 implementation remains paused
under decision 0042. Sphinx natively supports paragraph/heading alignment
through class directives: RST `.. rst-class:: <class>` and MyST
`` ```{rst-class} <class> `` (never `{class}`, which is not the Sphinx
`rst-class` directive). Published CSS must scope heading classes so a
section-level class never aligns the section's body content.

## Owner rulings

### 1. Schema and canonical validation

- `textAlign` is allowed only on `paragraph` and `heading` nodes with
  values `"left" | "center" | "right" | "justify"`.
- `"left"` is the default and is **omitted** from canonical JSON; absent,
  `null`, and `"left"` normalize to no attribute. `textAlign` on any other
  node type (`doc`, `listItem`, `blockquote`, `codeBlock`, etc.) fails
  loudly with `ConversionError`, even when the value is `null`/`"left"`.
- Any other value — including `""`, uppercase (`"Center"`), unknown
  strings, and non-strings — raises `ConversionError` → HTTP `422` on
  document save/restore and on export.
- The editor canonicalizer omits `null`/`undefined`/`"left"` recursively
  on paragraphs and headings, but preserves empty/unknown values so legacy
  invalid data reaches the server and fails loudly instead of being
  silently rewritten. Notes: `canonicalizeTextAlign` runs after the
  code-block/admonition canonicalizers on change and Ctrl/Cmd+S save.
- Exporters validate the entire raw TipTap tree recursively before
  rendering, including nodes such as `doc`/`listItem` that are not passed
  directly to a block writer.
- The local `TextAlignExtension` parses `.sd-align-*` classes (and inline
  `style.textAlign`) and renders `sd-align-*` classes; it is local TipTap
  code, not a new dependency.

### 2. Source representation and import

- RST export emits `.. rst-class:: sd-align-center`,
  `sd-align-right`, or `sd-align-justify` before the aligned paragraph or
  heading at the correct indentation (including nested containers such as
  admonitions); MyST emits a fenced `` ```{rst-class} sd-align-* `` block
  (never `{class}`) with matching indentation/spacing. `sd-align-left` is
  never emitted because left is the default.
- Import maps paragraph classes and heading classes from section/document/
  subtitle containers (the containers Sphinx applies a section-level
  `rst-class` to) to canonical `textAlign` on the heading only; a
  section-level alignment never affects its body paragraphs.
- `sd-align-left` normalizes to the default/no-attribute form. Conflicting
  alignment classes (for example `sd-align-center sd-align-right`) fail
  loudly. Unknown classes on paragraphs, headings, or their heading
  containers fail loudly (`ConversionError` → `422`), while unrelated
  node types (lists, blockquotes, etc.) keep their existing import
  behavior and are not reinterpreted as alignment errors.

### 3. Editor toolbar and behavior

- Four icon-only toolbar buttons in a dedicated group after the
  Paragraph/Admonition toolbar group, ordered and labelled/titled:
  `Left align`, `Center align`, `Right align`, `Justify` (Tabler
  `IconAlignLeft`/`IconAlignCenter`/`IconAlignRight`/`IconAlignJustified`).
  The group has `role="group"` and `aria-label="Text alignment"`.
- Buttons expose `aria-pressed` for the active alignment of the selected
  paragraph/heading (left is active for default/left); buttons are
  keyboard-focusable with native activation, focus restore, and preserve
  paragraph/heading level and nested block context (blockquote, list-item
  paragraphs, etc.). Left clears the attribute; center/right/justify set
  it. No changes to unrelated blocks.
- Baselines: paragraphs inside blockquotes and list items align without
  altering surrounding blocks; heading level is preserved; read-only
  editing remains disabled as before.

### 4. Published and editor CSS

- Published `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`
  gains explicit `.sd-align-*` rules for paragraphs, `.line-block`,
  headings, and `section.sd-align-* > :is(h1, h2, h3, h4, h5, h6)` so
  section-level heading classes align only the heading child and never the
  section body.
- `frontend/src/styles.css` gains matching `.tiptap .sd-align-*` rules;
  `typography.test.ts` pins both stylesheets' selectors/declarations and
  asserts the section heading rule is heading-child-only. No existing
  typography, callout, or code-block rules change.

### 5. Heading-level importer fix (disclosed)

While validating heading alignment round-trips, the importer's section
depth accounting was found to collapse child sections beneath a
document-level title/subtitle (docutils promotes a lone top-level heading
to `title` and an adjacent second-level heading to `subtitle`; sections
below them start one level deeper). `import_doc.py` `_section` now adds
the document-level title/subtitle offsets, so headings beneath them keep
their intended levels in both RST and MyST. Regression coverage:
`test_import_heading_levels_under_document_title_and_subtitle` (and the
existing compact title/subtitle tests). This is a correctness fix, not
a behavior change to documents without document-level titles/subtitles.

## Implementation

- Backend: `backend/app/conversion/tiptap.py` (`TEXT_ALIGN_VALUES`,
  `TEXT_ALIGN_CLASSES`, `ALIGNMENT_CLASSES`, `canonical_text_align`,
  `text_align_from_classes`, `text_align_export_class`,
  `validate_text_align_tree`; canonicalizer handling in `_canon_node`);
  `import_doc.py` (`_node_classes`, `_alignment_attrs`, paragraph/
  heading/section/title/subtitle mapping, section-depth fix);
  `export_rst.py` and `export_myst.py` (`_align_directive`, alignment
  emission/prevalidation); `scriptorium.css` scoped rules.
- Frontend: `frontend/src/editor/textAlign.ts` (values, type guard,
  class helper, recursive canonicalizer preserving unknown values);
  `textAlignExtension.ts` (local TipTap extension with parse/render HTML
  and set/unset commands); `EditorSurface.tsx` (register extension,
  toolbar group, active state, canonicalizer in onUpdate/Ctrl+S);
  `styles.css` `.tiptap .sd-align-*` parity.
- Tests: backend `test_roundtrip.py` (canonical omission/rejection incl.
  wrong-node/doc/listItem, export invalid values, RST/MyST directive forms
  and indentation, left normalization, unknown unrelated classes kept,
  section class maps heading-only, heading-level title/subtitle fix),
  `test_document_api.py` (DB-gated save/import 422 valid/invalid and
  canonical left omission), `test_theme_build.py` (published aligned HTML
  and scoped theme CSS); frontend `textAlign.test.ts`, expanded
  `EditorSurface.test.tsx` (toolbar order/aria/icon-only, active state,
  center/right/justify/left clearing, heading preservation, nested
  paragraphs, saved JSON, unknown preservation, keyboard/focus) and
  `typography.test.ts` (alignment CSS parity).

## Verification

- Backend targeted `pytest tests/test_roundtrip.py tests/test_theme_build.py
  tests/test_document_api.py -q` → **216 passed, 5 skipped** (DB-gated API
  skips locally; runs in CI); full local pytest **365 passed, 65 skipped,
  2 failed** where the only failures are the two pre-existing TLS redirect
  tests caused by `/etc/scriptorium/config.env`
  `SC_TLS_REDIRECT_HOST=catalystforge`; ruff format/check clean; mypy
  strict `app tests` (97 files) clean.
- Frontend format:check, lint, typecheck, Vitest **11 files / 99 tests**,
  production build, and `npm audit --audit-level=high` pass.
- Browser verification with the Vite dev server and a mocked API calling
  the real converters: toolbar order/labels/icon-only/aria-pressed, active
  states, center/right/justify/left clearing, heading level preserved,
  Enter/Space keyboard activation with focus restore, document/blockquote/
  list paragraphs, Ctrl+S save, RST/MyST previews with correct directives
  and indentation, valid/invalid import (`mystery-class` fails loudly with
  `422`), save/reload persistence.
- Published theme verification: built artifact served locally; computed
  styles confirm paragraph/heading/blockquote/list alignment while section
  body remains `start` (scoped CSS works).
- `bash scripts/validate-docs.sh` passes. No database migration and no new
  dependency; document defaults (no `language`/`textAlign`) unchanged and
  0034 theme fallback preserved.
- Implementation `b47a107`, with test-only CI fixes `39c866e` (frontend
  list-item Ctrl+S test awaits TipTap's animation-frame focus restore
  before sending the shortcut) and `abf8ef5` (DB-gated API fixture uses a
  valid top-level H1 instead of a leading H2 rejected by the RST
  fail-loud heading-skip rule), all on `dev`. All three workflows green
  on `abf8ef5` (lint-type-test `51095719004`, security `51095719122`,
  packaging `51095719273`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.

## Known limits / next

- Alignment applies only to paragraphs and headings (not lists, images,
  tables, or arbitrary nodes). Section-level source alignment attaches to
  the heading child only by design.
- Unknown/conflicting classes on paragraphs/headings fail loudly; other
  node types retain existing import behavior. Editor preserves unknown
  `textAlign` values to let the server reject them loudly.
- No new dependency, no migration, no M5 implementation.
