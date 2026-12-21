# 0046 — Code-block language selection

- **Status:** accepted and implemented (implementation commit `192ae17`)
- **Decided:** 2026-12-21 (owner ruled in Plan mode)
- **Scope:** curated code-block language allowlist + Code (no language),
  source alias normalization, searchable editor language picker with
  manual selection only, published code-block chrome parity without live
  editor syntax coloring, strict canonical/import/export validation, and
  theme label parity. M5 implementation remains paused under decision
  0042. No database migration and no new package: the already-installed
  `@tiptap/extension-code-block@3.32.1` is promoted to a direct exact pin.

## Context

The owner ruled two follow-up editorial batches on 2026-12-21 after
recording the Microsoft Word-native-on-Sphinx vision (`docs/vision.md`).
Batch 2 (this decision) makes code-block languages an explicit,
validated authoring choice with editor/published chrome parity and **no**
automatic language guessing. Batch 3 (decision 0047) covers paragraph and
heading alignment.

The published Scriptorium theme has shown code-block chrome (header with
icon, language label, copy button) since decision 0029, with a `Code`
fallback added in 0034. The editor previously used TipTap's stock code
block without the curated language picker or published header structure.

## Owner rulings

### 1. Curated allowlist and labels

Canonical language identifiers are lowercase ASCII tokens. The approved
allowlist has **41 canonical languages** plus **Code** (no language), with
these friendly display labels used identically by the editor badge,
picker, and published theme:

| Canonical id | Label | Canonical id | Label | Canonical id | Label |
|---|---|---|---|---|---|
| `python` | Python | `javascript` | JavaScript | `typescript` | TypeScript |
| `html` | HTML | `css` | CSS | `scss` | SCSS |
| `json` | JSON | `yaml` | YAML | `toml` | TOML |
| `xml` | XML | `bash` | Bash | `shell` | Shell |
| `console` | Console | `powershell` | PowerShell | `sql` | SQL |
| `postgresql` | PostgreSQL | `mysql` | MySQL | `c` | C |
| `cpp` | C++ | `csharp` | C# | `java` | Java |
| `kotlin` | Kotlin | `go` | Go | `rust` | Rust |
| `ruby` | Ruby | `php` | PHP | `swift` | Swift |
| `scala` | Scala | `r` | R | `perl` | Perl |
| `lua` | Lua | `rst` | reStructuredText | `markdown` | Markdown |
| `latex` | LaTeX | `diff` | Diff | `dockerfile` | Dockerfile |
| `makefile` | Makefile | `ini` | INI | `graphql` | GraphQL |
| `protobuf` | Protobuf | `nginx` | Nginx | — | — |

Approved source-only shorthands normalize to these canonical ids (all are
valid Pygments lexer aliases at the pinned Pygments 2.21.0):

| Source token | Canonical id | Source token | Canonical id |
|---|---|---|---|
| `py` | `python` | `js` | `javascript` |
| `ts` | `typescript` | `yml` | `yaml` |
| `sh` | `shell` | `ps1` | `powershell` |
| `postgres` | `postgresql` | `c++` | `cpp` |
| `cs` | `csharp` | `restructuredtext` | `rst` |
| `md` | `markdown` | `tex` | `latex` |
| `docker` | `dockerfile` | `make` | `makefile` |
| `proto` | `protobuf` | — | — |

Additional source rules:

- `text` (case-insensitive) imports as **Code**/no language attribute.
- Canonical ids are accepted case-insensitively on source import and
  emitted lowercase on export.
- `default` and `none` are not approved source aliases; they fail loudly
  on import. The published theme retains its existing `default`/`none`/
  `text`/missing-class → `Code` display fallback (0034).
- `myst` is not a valid Pygments lexer and is not offered in the editor;
  the published theme keeps its legacy `myst` → `MyST` display label for
  older artifacts.
- Unrecognized language tokens and extra code-block classes fail loudly
  instead of guessing.

### 2. Searchable combobox, manual selection only

- The current language badge in the editor's code-block header is a
  button (`Code block language: <label>`, matching `title`) that opens a
  Radix popover combobox.
- The search input is labelled `Search languages` and uses the placeholder
  `Search languages…`. It filters by friendly label, canonical id, and
  approved shorthand, case-insensitively.
- The list contains all 41 canonical languages plus `Code` (42 options).
  The current value is checked/selected; choosing `Code` clears the
  language attribute.
- Keyboard behavior: `ArrowDown`/`ArrowUp` move with wrap-around,
  `Home`/`End` jump, `Enter` selects the active option, and `Escape`
  closes. Opening focuses the search input; closing restores editor
  focus. An empty result shows `No languages found.` (`role="status"`).
- Read-only documents render a static language badge (`<span>`) with no
  picker/combobox; the copy button remains available.
- **No automatic detection or suggestions:** there is no Pygments
  guessing, recommendation UI, or language-detection endpoint. Language
  changes are manual author actions only.
- Source input rules (markdown fences) normalize approved aliases and
  `text` to canonical/Code values, but preserve unknown tokens verbatim so
  saving fails loudly instead of silently discarding the author's token.

### 3. Canonical schema, import, and export validation

- Canonical TipTap JSON accepts only exact canonical ids in
  `codeBlock.attrs.language`. Absent, `null`, or `""` language is omitted
  by the canonicalizer. Any other unknown, non-string, uppercase, legacy
  alias, or `default`/`none` value in canonical JSON raises
  `ConversionError` → HTTP `422` on document save/restore. Exporters also
  validate and fail loudly on noncanonical input.
- RST/MyST import treats a literal block with no classes or only
  `['code']` as **Code**/no language. A `.. code::`/fenced `code-block`
  directive must produce exactly `['code', token]`: the first class must
  be `code`, at most one language class is allowed, extra classes (for
  example `:class:` options or `.. class::` before a plain block) fail
  loudly, and the token normalizes through the source alias/case rules
  above. Unknown tokens fail loudly.
- RST and MyST export emit only validated canonical language ids and keep
  the existing fence/directive forms. Published output continues to use
  Pygments highlighting; exported canonical ids are all verified valid
  Pygments lexers in the test suite.
- The editor canonicalizer omits `null`/empty language attributes but
  does **not** rewrite unknown values, so invalid legacy values surface
  as a server `422` and can be corrected with the picker. Documents with
  no language and documents with valid canonical languages retain their
  existing behavior.
- **Legacy note:** previously stored canonical JSON containing a
  non-approved language now fails loudly on save/export/build rather than
  silently converting. No database migration is added; the editor picker
  is the repair path.

### 4. Chrome parity and theme labels

- The editor code block mirrors the published header and structure:
  `.sd-cb` wrapper, `.sd-cb-head` (`contenteditable="false"`) with code
  icon, language button/badge, and `.sd-copy` copy button, then
  `pre > code` for authored text.
- Copy uses `navigator.clipboard.writeText` with an `execCommand`
  fallback and shows the success check state (`.sd-copied`) briefly.
- The editor has **no live syntax coloring** — code text remains plain,
  without Pygments token spans. Published HTML keeps Pygments highlighting
  and the outer `highlight-<lang>` / inner `highlight` wrapper contract.
- `scriptorium.js` `LANG_NAMES` maps all 41 canonical ids to the approved
  labels and preserves legacy `myst`; fallback behavior for missing/
  `default`/`none`/`text`/unknown classes is unchanged.
- `frontend/src/styles.css` mirrors the published `.sd-cb`, header,
  language label, icon, pre, and copy-button rules; the theme's
  `scriptorium.css` remains authoritative and a parity test parses both
  stylesheets.

### 5. Dependencies and architecture

- Promote the already-installed `@tiptap/extension-code-block@3.32.1`
  (from StarterKit) to a direct exact dependency pin so the custom node
  can extend it safely. No other package is added, no lock resolution
  changes, no new Sphinx extension, and no database migration.
- Code-block language validation lives in one backend module shared by
  canonicalization, import, and export; the frontend language metadata is
  a matching curated list.

## Implementation

- Backend: `app/conversion/languages.py` (`LANGUAGE_LABELS`,
  `SOURCE_ALIASES`, `LanguageError`, `canonical_language`,
  `source_language`, `export_language`); `app/conversion/tiptap.py`
  (strict canonical `codeBlock` language validation in `canon_doc`,
  omitting absent/null/empty); `app/conversion/import_doc.py`
  (strict `_code_language` class/token/alias rules); `app/conversion/
  export_rst.py` and `export_myst.py` (validated canonical export);
  `app/sphinx/theme/scriptorium/static/scriptorium.js` (41-label
  `LANG_NAMES` + legacy `myst`).
- Frontend: direct exact `@tiptap/extension-code-block@3.32.1` pin in
  `frontend/package.json`/lock; `src/editor/codeLanguages.ts` (metadata,
  aliases, filter/labels, source normalization, canonicalizer);
  `src/editor/codeBlockExtension.tsx` (custom TipTap code-block NodeView,
  Radix searchable combobox, keyboard navigation/focus restore, copy
  button, read-only static badge, input rules); `src/editor/
  EditorSurface.tsx` (disable StarterKit codeBlock, register custom node,
  compose canonicalizers on save/change); `src/styles.css` (published
  chrome parity + combobox/menu styling).
- Tests: backend `test_roundtrip.py` (all 41 canonical languages round-trip
  in RST and MyST, alias/case/text normalization, Pygments lexer validity,
  canonical invalid/non-string/alias/uppercase/default rejection,
  fail-loud unknown import tokens and extra classes, export rejection,
  omitted empty language), `test_document_api.py` (DB-gated save/import
  422 for invalid canonical language and unknown source token),
  `test_theme_search_js.py` (generated 41-label assertions + legacy
  fallback/myst), `test_theme_build.py` (`highlight-python` wrapper and
  published Pygments spans); frontend `codeLanguages.test.ts`,
  expanded `EditorSurface.test.tsx` (chrome, combobox 42 options,
  shorthand filtering, keyboard navigation, focus restoration, Code
  clearing, copy feedback, toolbar conversion, read-only static badge),
  and `typography.test.ts` (published code chrome CSS parity and no
  `.sd-syn-`/token styles in the editor).

## Verification

- Backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_search_js.py tests/test_theme_build.py -q`: **183
  passed**; `ruff check`, `ruff format --check` (110 files), and `mypy
  app tests` (97 source files) are clean. Full local `pytest -q`: **331
  passed, 64 skipped**, with only the two pre-existing TLS redirect
  failures from local `/etc/scriptorium/config.env`
  (`SC_TLS_REDIRECT_HOST=catalystforge`); DB-gated API tests skip locally
  and run in CI.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **10 files / 83
  tests**, production build, and `npm audit --audit-level=high` pass; the
  same two documented moderate `minimatch` advisories via pinned ESLint
  10.13.0 remain; no new high/critical advisory and no new package.
- `bash scripts/validate-docs.sh` passes.
- Browser verification used the Vite dev server with a mocked API calling
  the real backend converters: published-style code-block chrome and
  non-editable header; 42-option searchable combobox with correct
  selection check; filtering by shorthand (`yml`→YAML), label, and alias;
  arrow/Enter/Escape keyboard behavior and editor focus restoration;
  selecting a language and choosing Code (which omits `attrs.language`);
  copy success check; read-only static badge without a combobox or
  toolbar; no Pygments token spans inside the editor; RST and MyST save
  round-trips emitting `.. code:: yaml` / fenced `rust` source.
- Implementation commit `192ae17` pushed to `dev` with all three
  workflows green on `192ae17` (lint-type-test `50856701860`, security
  `50856701843`, packaging `50856701848`); brain closeout committed on
  `dev` and `main` fast-forwarded (ff-only) to the final closeout commit.

## Disclosures and limits

- No database migration, no new package (only direct exact pin of the
  already-installed `@tiptap/extension-code-block@3.32.1`), no language
  detection endpoint/heuristics, no live editor syntax coloring, no M5
  implementation; M5 remains paused under 0042.
- Legacy stored canonical documents that contain a non-approved language
  now fail loudly on save/export/build; documents without a language or
  with a valid canonical language keep existing behavior, and the picker
  is the repair path.
- Browser verification without local PostgreSQL/Redis uses mocked API
  routes for UI behavior; conversion/422/theme round-trips are covered by
  the backend suite and the real Sphinx theme build test.
