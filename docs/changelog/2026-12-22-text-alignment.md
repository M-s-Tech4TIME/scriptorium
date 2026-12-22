# 2026-12-22 — Text alignment (0047)

Implements the owner-approved editorial batch (decision 0047): paragraph
and heading alignment with four icon-only toolbar buttons, canonical
`textAlign` validation, Sphinx-native `rst-class` round-trip, fail-loud
unsupported/conflicting classes, and scoped published/editor CSS. No
database migration, no new dependency, no M5 implementation.

## Decision and docs

- New binding record `docs/decisions/0047-text-alignment.md` (owner ruled
  2026-12-21). Discloses the importer heading-level fix beneath a
  document-level title/subtitle.
- Updated `docs/technology/conversion.md`, `sphinx.md`, `tiptap.md`,
  `frontend.md`, `docs/architecture/api.md`, `docs/security/threat-model.md`,
  `docs/structure/layout.md`, `docs/onboarding/codebase-map.md`,
  `docs/roadmap/phases.md`, `docs/vision.md`, `docs/README.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (glossary, module
  notes, decision index, project summary, current state, handoff, tasks,
  open questions, session log). No migration and no `NOTICE` change.

## Canonical schema and conversion

- `textAlign` is accepted only on `paragraph` and `heading` with
  `left | center | right | justify`; `left`/`null`/absent are omitted from
  canonical JSON. Invalid values (`""`, uppercase, unknown, non-string)
  and `textAlign` on any other node (even `left`/`null`) raise
  `ConversionError` → HTTP `422`. Exporters recursively validate the raw
  tree before rendering, including `doc`/`listItem`.
- RST export emits `.. rst-class:: sd-align-center|sd-align-right|
  sd-align-justify` at the correct indentation; MyST emits a fenced
  `` ```{rst-class} sd-align-* `` block (never `{class}`); `sd-align-left`
  is never emitted. Import maps paragraph classes and heading classes from
  section/document/subtitle containers; `sd-align-left` normalizes to
  default; conflicting alignment classes and unknown classes on
  paragraphs/headings/heading containers fail loudly (`422`); unrelated
  node types keep existing import behavior.
- **Disclosed heading-level fix:** `import_doc.py` `_section` now offsets
  section depth by document-level title/subtitle so child sections beneath
  a document title/subtitle do not collapse to H1 in either RST or MyST.
  Regression test `test_import_heading_levels_under_document_title_and_subtitle`.

## Editor and theme

- Four icon-only Tabler buttons (`Left align`, `Center align`,
  `Right align`, `Justify`) in a dedicated `role="group"`
  `aria-label="Text alignment"` after Paragraph/Admonition; labels/titles,
  `aria-pressed` active state, keyboard/focus restore, center/right/justify
  setting and left clearing; preserves heading level and works in nested
  blockquote/list paragraphs without changing siblings. Local TipTap
  `TextAlignExtension` (parse `.sd-align-*` classes/inline `textAlign`,
  render classes) and `textAlign.ts` canonicalizer (omits null/undefined/
  left, preserves empty/unknown for fail-loud server rejection). Ctrl+S and
  onUpdate compose the alignment canonicalizer last.
- Published `scriptorium.css` adds explicit `.sd-align-*` rules for `p`,
  `.line-block`, headings, and `section.sd-align-* > :is(h1..h6)` so
  section-level heading classes never align section body; editor
  `.tiptap .sd-align-*` parity plus `typography.test.ts` selector assertions
  and no section-body leakage.

## Tests and gates

- Backend targeted `pytest tests/test_roundtrip.py tests/test_theme_build.py
  tests/test_document_api.py -q`: **216 passed, 5 skipped** (DB-gated API
  skips locally and runs in CI); ruff check/format clean; mypy strict 97
  source files clean; full local pytest **365 passed, 65 skipped, 2 failed**
  (only the two pre-existing TLS redirect config failures from local
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`).
- Frontend `format:check`, `lint`, `typecheck`, Vitest **11 files / 99
  tests**, production build, and `npm audit --audit-level=high` pass (two
  existing dev-only moderate minimatch advisories remain).
- `bash scripts/validate-docs.sh` passes.
- Browser verification with Vite + mocked API calling real converters:
  toolbar order/labels/icon-only/aria-pressed, active states,
  center/right/justify/left clearing, heading-level preservation,
  Enter/Space keyboard activation and focus restore, document/blockquote/
  list paragraphs, Ctrl+S save, RST/MyST source previews with correct
  directives/indentation, valid/invalid imports (unknown class fails
  loudly `422`), save/reload persistence. Published themed artifact served
  locally: computed styles confirm paragraph/heading/blockquote/list
  alignment while section body remains `start`.
- CI closeout: initial `b47a107` failed `lint-type-test` only on two
  test-only issues — frontend list-item Ctrl+S test raced TipTap's
  animation-frame focus restore (`39c866e` waits for editor focus), and
  the DB-gated API fixture used a leading H2 rejected by the RST
  fail-loud heading-skip rule (`abf8ef5` uses a valid H1). All three
  workflows green on `abf8ef5` (lint-type-test `51095719004`, security
  `51095719122`, packaging `51095719273`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final `dev` closeout commit. M5
  remains paused under 0042.

## Known limits / next

- No database migration, no new dependency, no alignment on lists/tables/
  images or arbitrary nodes; no M5 implementation; M5 remains paused under
  0042.
- Legacy documents without `language`/`textAlign` retain existing
  behavior; 0034 theme fallback unchanged.
