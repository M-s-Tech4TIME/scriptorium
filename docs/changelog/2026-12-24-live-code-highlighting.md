# 2026-12-24 — Live code-block syntax highlighting (0049)

Implements the owner-approved live code-block highlighting design (decision
0049, ruled 2026-12-23): server-side pinned Pygments 2.21.0 +
`ScriptoriumStyle` tokenization behind an authenticated JSON endpoint and
frontend ProseMirror inline decorations that mirror the published Sphinx
site's token classes/colors. Supersedes only decision 0046's
no-live-editor-coloring clause; published artifacts stay fully static with
build-time Pygments and no API dependency. No database migration, no new
frontend package, no M5 implementation.

## Decision and docs

- New binding record `docs/decisions/0049-live-code-highlighting.md` (owner
  ruled 2026-12-23: server-side Pygments + frontend ProseMirror decorations,
  direct exact Pygments pin, authenticated JSON-only endpoint, approved
  debounce/cap/fallback/stale defaults).
- Updated `docs/technology/{frontend,tiptap,sphinx,conversion,compatibility-matrix,python}.md`,
  `docs/architecture/api.md`, `docs/security/threat-model.md`,
  `docs/structure/layout.md`, `docs/onboarding/codebase-map.md`,
  `docs/roadmap/phases.md`, `docs/vision.md`, `docs/README.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (current state,
  handoff, tasks, open questions, decision index, project summary, glossary,
  module notes, session log). No migration and no `NOTICE` change.

## Backend

- `backend/pyproject.toml` promotes already-installed `Pygments==2.21.0`
  (pinned in all backend/build locks via Sphinx 9.2.0) to a direct exact
  dependency; no other package/version/lock resolution changes.
- New `backend/app/highlighting.py`: `MAX_HIGHLIGHT_CODE_CHARS = 100_000`,
  `HighlightError`, and `highlight_segments(language, code)` validating exact
  canonical 0046 language ids (rejecting aliases, uppercase, `text`, unknown,
  non-string, and Code), enforcing the 100,000-character cap, tokenizing with
  `get_lexer_by_name(..., stripnl=False, stripall=False, ensurenl=False)`,
  mapping classes through `HtmlFormatter(nowrap=True,
  style=ScriptoriumStyle)._get_css_classes`, verifying concatenated token
  text reproduces the source exactly, and returning inert `{text, class}`
  segments (`class` null when empty; multi-class strings such as
  `"l l-Scalar l-Scalar-Plain"`, `"n n-Inserted"`, `"n n-Deleted"` preserved).
- New `backend/app/routers/highlight.py`: bearer-authenticated no-DB
  `POST /api/v1/highlight` (`HighlightIn {language, code}`) returning
  `{language, tokens}` JSON only; missing auth → `401`; `LanguageError`/
  `HighlightError` → `422`; malformed body → `422`. Registered in
  `backend/app/main.py`.
- Published Sphinx output/CSS untouched and static; no language detection,
  no DB access, no migration.

## Frontend

- `frontend/src/api/types.ts`: `HighlightToken`/`HighlightResponse`.
- `frontend/src/api/client.ts`: `api.highlightCode(language, code)` POSTing
  `/highlight`.
- New `frontend/src/editor/codeHighlight.ts`: ProseMirror plugin/state
  field/view with approved `HIGHLIGHT_DEBOUNCE_MS = 120` and
  `HIGHLIGHT_MAX_CODE_CHARS = 100_000`; per-block sessions mapped across
  unrelated document changes; timers/in-flight work cancelled on block
  change/removal/destroy; response validation (matching language, exact token
  text round-trip to current block code, safe CSS class token pattern
  allowing multi-class strings); plain-text fallback on failure/mismatch;
  no request for Code/empty/oversize; meta-only decoration transactions
  (`docChanged` absent) so canonical plain-text JSON, selection, copy,
  undo/redo, dirty tracking, and saving are unaffected; highlights on load,
  while typing, after language changes, and in read-only documents.
- `frontend/src/editor/codeBlockExtension.tsx`: registers
  `createCodeHighlightPlugin()` via `addProseMirrorPlugins()`.
- `frontend/src/styles.css`: mirrors all 56 published Pygments token
  selectors from generated `pygments.css` under `.tiptap .sd-cb` (including
  `.hll`, `.n-Deleted`, `.n-Inserted`) with palette values matching theme
  variables; existing code-block chrome/background retained.

## Tests and gates

- Backend targeted `pytest tests/test_highlighting.py
  tests/test_theme_build.py -q -W error`: **70 passed**. Coverage:
  Python/multi-class YAML tokens; all 41 canonical languages preserve text
  exactly; noncanonical/unknown/non-string rejects; exact cap and oversize
  rejection; direct pin/lock assertions; unauthenticated `401`, authenticated
  JSON-only `200` segments, malformed body `422`, bad language/oversize `422`;
  published Sphinx HTML vs `highlight_segments` per-character class parity
  (newlines normalized because published HTML leaves newlines unspanned).
- Backend `ruff check .`, `ruff format --check .` (113 files), and `mypy
  --config-file pyproject.toml .` (113 source files) clean.
- Full local backend `pytest tests -q -W error`: **427 passed, 65 skipped, 2
  failed** (only the two pre-existing TLS redirect config failures from local
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`); DB-gated
  suites skip locally and run in CI.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **12 files / 111
  tests**, production build, and `npm audit --audit-level=high` pass (same two
  documented dev-only moderate `minimatch` advisories; no new package).
- New `frontend/src/editor/codeHighlight.test.tsx` covers load without JSON/
  dirty changes, read-only documents, language changes and Code clearing,
  Code/oversize no-request behavior, debounce, stale out-of-order responses,
  failure/mismatched-token plain fallback, meta-only transaction invariants
  (JSON/selection/undo-redo/dirty), multi-class decoration, and destroy
  cleanup. `typography.test.ts` pins all 56 token classes and code background;
  `EditorSurface.test.tsx` drops the obsolete no-span assertion while keeping
  picker/chrome/copy/read-only tests.
- Staging browser verification with Vite + mock API calling the real backend
  `highlight_segments`: seeded code blocks issued authenticated highlight
  requests and rendered token spans whose computed colors match the published
  preview from the real Sphinx build (only pre-existing `/favicon.ico` `404`
  console noise observed).
- `bash scripts/validate-docs.sh` passes.

## Known limits / next

- No database migration, no new frontend package, no language detection, no
  highlighting for Code/no language or oversize blocks; failures/mismatches
  fall back to plain text. No M5 implementation; M5 remains paused under 0042.
- Pygments's private `_get_css_classes` mapping is pinned to 2.21.0 and guarded
  by published parity/all-language tests.
- Local environment lacks live PostgreSQL/Redis/Docker, so live-DB tests skip
  locally and are verified in CI.
- Implementation `4baa28f` pushed to `dev`; all three workflows green on
  `4baa28f` (lint-type-test `51403269016`, security `51403269135`,
  packaging `51403269042`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.
