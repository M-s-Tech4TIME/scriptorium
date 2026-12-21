# 2026-12-21 — Code-block language selection (0046)

Implements the owner-approved follow-up batch to the vision record
(decision 0046): a curated code-block language allowlist, source alias
normalization, searchable manual language picker, published code-block
chrome parity in the editor without live syntax coloring, and strict
validation with fail-loud behavior.

## Decision and docs

- New binding record `docs/decisions/0046-code-block-language.md` records
  the 41-language allowlist + Code, approved source shorthands, manual-only
  picker rules, canonical/import/export validation, theme/chrome parity,
  and direct-pin dependency ruling.
- Updated `docs/technology/conversion.md`, `docs/technology/sphinx.md`,
  `docs/technology/tiptap.md`, `docs/technology/frontend.md`,
  `docs/vision.md`, `docs/architecture/api.md`,
  `docs/security/threat-model.md`, `docs/structure/layout.md`,
  `docs/onboarding/codebase-map.md`, `docs/roadmap/phases.md`,
  `docs/README.md`, `docs/history/PROJECT-HISTORY.md`, and `docs/brain/`
  (glossary, module notes, decision index, project summary, current
  state, handoff, tasks, open questions, session log). No `NOTICE` change
  and no database migration.

## Code-block languages

- **Allowlist:** 41 canonical language ids with approved display labels
  (`python`, `javascript`, `typescript`, `html`, `css`, `scss`, `json`,
  `yaml`, `toml`, `xml`, `bash`, `shell`, `console`, `powershell`, `sql`,
  `postgresql`, `mysql`, `c`, `cpp`, `csharp`, `java`, `kotlin`, `go`,
  `rust`, `ruby`, `php`, `swift`, `scala`, `r`, `perl`, `lua`, `rst`,
  `markdown`, `latex`, `diff`, `dockerfile`, `makefile`, `ini`,
  `graphql`, `protobuf`, `nginx`) plus **Code** (no language).
- **Source normalization:** approved shorthands (`py`, `js`, `ts`, `yml`,
  `sh`, `ps1`, `postgres`, `c++`, `cs`, `restructuredtext`, `md`, `tex`,
  `docker`, `make`, `proto`) map to canonical ids; `text` imports as
  Code/no language; canonical ids are accepted case-insensitively.
  `default`/`none` fail on import; legacy theme `myst` label is kept but
  `myst` is not offered in the editor.
- **Backend:** new `app/conversion/languages.py` centralizes the
  allowlist, aliases, labels, and `LanguageError`; `tiptap.py` validates
  canonical `codeBlock.attrs.language` and omits absent/null/empty;
  `import_doc.py` accepts only `[]`/`['code']`/`['code', token]` with
  alias/case normalization and fails loudly on unknown tokens or extra
  classes; `export_rst.py`/`export_myst.py` validate canonical input and
  fail loudly on noncanonical values. Invalid canonical values and source
  import errors return HTTP `422` through the existing document API.
- **Frontend:** `codeLanguages.ts` holds the matching metadata, aliases,
  label/filter helpers, source normalization, and canonicalizer;
  `codeBlockExtension.tsx` extends the now-direct exact
  `@tiptap/extension-code-block@3.32.1` pin with a custom NodeView. Its
  header mirrors the published chrome (code icon, language badge/button,
  copy button) with a non-editable header, searchable Radix combobox
  (`Search languages…`, 42 options, checked current value, Code clears),
  keyboard navigation/focus restore, copy success check, and a static
  read-only badge. There is no live syntax coloring in the editor.
- **Theme:** `scriptorium.js` `LANG_NAMES` maps all 41 canonical ids to
  the approved labels and preserves legacy `myst`; missing/`default`/
  `none`/`text`/unknown fallback behavior (0034) is unchanged. Published
  HTML keeps Pygments highlighting and the outer `highlight-<lang>` +
  inner `highlight` wrapper contract.

## Tests and gates

- Backend `pytest tests/test_roundtrip.py tests/test_theme_search_js.py
  tests/test_theme_build.py -q` passes **183 tests**; `ruff check`,
  `ruff format --check` (110 files), and `mypy app tests` (97 source
  files) are clean. Full local `pytest -q` has **331 passed, 64 skipped**
  and only the two pre-existing TLS redirect failures caused by
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`, not
  this batch. The DB-gated document API regression covers valid python
  save plus invalid canonical unknown/alias language and invalid source
  import returning `422`; it is skipped locally (no PostgreSQL) and runs
  in CI.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **10 files / 83
  tests**, production build, and `npm audit --audit-level=high` pass; the
  same two documented moderate `minimatch` advisories via pinned ESLint
  10.13.0 remain; no new high/critical advisory and no new package. The
  only dependency change is the direct exact pin
  `@tiptap/extension-code-block@3.32.1` (already installed transitively
  through StarterKit).
- `bash scripts/validate-docs.sh` passes.
- Browser verification used the Vite dev server with a mocked API calling
  the real backend converters: published-style code-block chrome, header
  `contenteditable=false`, 42-option combobox with current-value check,
  filtering by shorthand (`yml`→YAML), keyboard arrow/Enter/Escape and
  focus restoration, selecting Rust, choosing Code to clear language
  (`attrs` omitted), copy success check, read-only static badge without
  toolbar/combobox, no syntax token spans in the editor, and RST/MyST
  saves emitting canonical `.. code:: yaml` / fenced `rust` source.
- Implementation commit `192ae17` pushed to `dev`; all three workflows
  green on `192ae17` (lint-type-test `50856701860`, security
  `50856701843`, packaging `50856701848`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final closeout commit.

## Known limits / next

- No database migration, no new package beyond the direct exact pin of the
  already-installed TipTap code-block extension, no automatic language
  detection/suggestions, no live editor syntax coloring, and no M5
  implementation; M5 remains paused under 0042.
- Legacy stored canonical documents with a non-approved language now fail
  loudly on save/export/build; documents without language or with valid
  canonical languages are unchanged, and the picker is the repair path.
- No live PostgreSQL/Redis or Docker in this environment, so live API
  suites run in CI.
- Next: implement decision 0047 — paragraph/heading text alignment
  (four icon-only toolbar buttons, `textAlign` canonical attribute,
  RST/MyST `rst-class` round-trip, fail-loud unsupported classes, scoped
  theme CSS).
