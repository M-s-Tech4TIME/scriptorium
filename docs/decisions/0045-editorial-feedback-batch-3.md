# 0045 — Editorial panel feedback batch 3: toolbar swap, Sphinx callouts, import hardening

- **Status:** accepted and implemented (implementation commit `278b76d`)
- **Decided:** 2026-12-20 (owner feedback delivered during editorial-panel review)
- **Scope:** editorial toolbar order, admonition/callout editing and
  round-trip support (RST + MyST), import security hardening, canonical
  schema validation/HTTP 422 coverage, and editor/theme CSS parity. M5
  implementation remains paused under decision 0042. No new dependency and
  no database migration are included; the 11 published callout kinds reuse
  the existing theme rules.

## Context

The owner delivered a third feedback batch while reviewing the editorial
panel. Batch 1 (0043) aligned editor icons/typography; batch 2 (0044)
added the standalone Paragraph control, tree organization, back control,
and vocabulary. Batch 3 swaps the first toolbar controls to the approved
order, lets authors insert/convert/remove Sphinx callouts without leaving
the WYSIWYG editor, extends conversion round-trips and theme parity to
all 11 published callout kinds, and closes an untrusted-source import
hole.

## Owner rulings

### 1. Toolbar order

- The icon-only `Heading level` dropdown listing H1–H6 is first.
- The standalone `Paragraph` button is second, preserving its
  `aria-pressed` state, accessible labels/titles, icons, and focus
  restoration on menu close.

### 2. Admonition/callout editing

- Support the 11 published callout kinds: `note`, `seealso`, `tip`,
  `hint`, `important`, `attention`, `caution`, `warning`, `danger`,
  `error`, and the generic `admonition`.
- Exclude Sphinx version-change directives (`versionadded`,
  `versionchanged`, `deprecated`, `versionremoved`, and aliases
  `version-added`, `version-changed`, `version-deprecated`,
  `version-removed`) and collapsible admonitions (`:collapsible:`).
  Unsupported import constructs fail loudly (`ConversionError`).
- Canonical TipTap shape: one `admonition` node with
  `{type: "admonition", attrs: {kind, title?}, content: [...]}`.
  - Typed kinds carry only `{kind}` and omit `title` entirely.
  - The generic kind requires a trimmed, single-line, non-empty,
    plain-text `attrs.title`; inline markup in a source title is rejected.
  - Headings are rejected anywhere inside an admonition (including deep
    nested containers).
  - Empty admonitions are dropped during canonicalization.
  - Nested admonitions, lists, quotes, code blocks, and images inside
    callouts are supported.
- The canonicalizer rejects invalid shapes (missing/unknown kind, unknown
  attrs, missing/empty/multiline/non-string title, typed title, heading
  inside an admonition) with `ConversionError`; the document API returns
  HTTP `422` for invalid canonical TipTap JSON and for `ConversionError`
  on save/import/restore (including exporter errors).

### 3. Editor callout UI

- Icon-only toolbar trigger labelled/titled `"Admonition"`, opening a
  dropdown that lists all 11 kinds with icon + label: `Note`, `See also`,
  `Tip`, `Hint`, `Important`, `Attention`, `Caution`, `Warning`, `Danger`,
  `Error`, `Custom admonition`.
- Inside a callout the menu reflects the active kind and converts the
  callout in place while preserving its body. It also offers
  `Remove admonition`, which unwraps the body into the surrounding
  document (including nested callouts and end-of-document boundaries).
- Outside a callout, choosing a kind inserts at the cursor.
- The generic callout renders an inline, auto-focused and selected title
  input labelled `Admonition title`; default title is `Admonition`.
  Empty titles show the validation message
  `Enter a title for the admonition.`; blur restores the last valid title
  rather than dispatching an invalid empty title.
- Typed callouts show their fixed Sphinx titles (from
  `sphinx.locale.admonitionlabels`: Attention, Caution, Danger, Error,
  Hint, Important, Note, See also, Tip, Warning). Read-only mode renders
  static titles and no title input/toolbar.

### 4. Theme parity

- The published theme CSS (`scriptorium.css`) is authoritative for the
  palette and structure, including the danger wine/plum/skull rules from
  decision 0031 (superseding the stale danger row in 0028's table).
- Editor callout CSS mirrors the current published palette (rule / tint /
  title-icon ink) for generic + 10 typed kinds, plus structure: `24px 0`
  margin, `12px 16px` padding, 3px left rule, `0 2px 2px 0` radius,
  uniform `#14201a` body ink, icon mask via `::before`, UI-font 600/0.9em
  title, link `#1f6b53` / hover `#25795b`, paragraph spacing and
  last-child margin reset.
- Add a frontend/theme CSS parity test covering all 11 palettes, masks,
  structure, title rules, and link colors.

### 5. Import/export and security

- Import supports both RST and MyST for all 11 kinds, nested admonitions,
  lists, blockquotes, code, images, and CJK titles/bodies. MyST import
  enables `colon_fence` and registers `seealso` without starting Sphinx.
- Export uses backtick MyST fences with dynamic fence widening, correct
  indentation, and RST directives (generic titles escaped; typed titles
  omitted). RST blockquote export uses a dropped `..` comment marker where
  docutils would otherwise absorb the quote into a preceding container.
- Import disables docutils file insertion and raw directives
  (`file_insertion_enabled=False`, `raw_enabled=False`), rejects MyST
  `{eval-rst}` explicitly, and fails loudly on `.. include::` /
  `.. raw::` and their MyST fenced forms. Header `ConversionError` lives in
  `app.conversion.tiptap` and all callers import it from there.
- Warning-level and above docutils system messages (`level >= 2`) are
  treated as failures so disabled/unsupported directives cannot silently
  degrade. The importer scopes its directive registry overrides to one
  parse and restores docutils' global registry afterward.
- Scoped `{admonition}` wrapper rejects `:class:`/`:name:` options; typed
  directives reject unsupported classes/names; generic titles with inline
  markup are rejected.

## Implementation

- Backend: `app/conversion/tiptap.py` (`ConversionError`,
  `ADMONITION_KINDS`, canonical attrs/heading/empty rules),
  `import_doc.py` (parse settings, scoped `admonition`/`seealso`
  directives, explicit MyST import renderer/parser pipeline rejecting
  `{eval-rst}`, colon fence, warning-level failure, admonition importer,
  title/label checks, nested rubric/heading rejection, standalone MyST
  image paragraph lift), `export_rst.py`/`export_myst.py` (both
  directions, dynamic fences, title escaping, blockquote marker),
  `routers/documents.py` (422 handling on save/import/restore),
  `conversion/__init__.py` and `sphinx/sourcegen.py` import
  `ConversionError` from `tiptap`.
- Frontend: `src/editor/admonitions.ts` (kind metadata, fixed/default
  titles, canonical JSON serializer), `admonitionExtension.ts` (custom
  TipTap node + DOM NodeView with generic title input/validation and
  static typed/read-only titles), `EditorSurface.tsx` (toolbar swap,
  admonition dropdown, insert/convert/remove flows, selection/text-safe
  unwrap target, focus/title-focus restoration), `styles.css` (callout
  palette/structure parity, toolbar/menu styles).
- Tests: `frontend/src/editor/admonitions.test.ts`,
  expanded `EditorSurface.test.tsx` (toolbar order, 11-kind menu,
  insert/convert/remove incl. nested/sole callout, generic title
  validation, read-only), `typography.test.ts` (11-callout CSS parity);
  backend `test_roundtrip.py` (round-trip corpus incl. all kinds, nested,
  list/quote/code/image/CJK, RST/MyST security/unsupported constructs,
  canonical validation, registry restore), `test_document_api.py`
  (DB-gated 422 canonical/restore errors), `test_theme_build.py` (11
  kinds rendered in both formats).

## Verification

- Backend targeted `pytest tests/test_roundtrip.py tests/test_theme_build.py
  -q`: **99 passed**; ruff check/format and mypy strict clean.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **9 files / 69
  tests**, production build, and `npm audit --audit-level=high` pass (same
  two moderate `minimatch` advisories remain; no new dependency).
- `bash scripts/validate-docs.sh` passes.
- Implementation commit `278b76d` pushed to `dev` with all three
  workflows green on `278b76d` (lint-type-test `50714172535`, security
  `50714172613`, packaging `50714172529`); brain closeout committed on
  `dev` and `main` fast-forwarded (ff-only) to the final closeout commit.

## Disclosures and limits

- No new dependency, database migration, API schema change beyond the
  canonical validation/422 behavior, or M5 implementation; M5 remains
  paused under 0042.
- Browser verification without a local PostgreSQL/Redis instance uses
  mocked API routes for UI behavior; conversion/security round-trips are
  verified by the backend suite and real Sphinx theme build test.
