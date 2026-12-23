# 0049 — Live code-block syntax highlighting

- **Status:** accepted and implemented (implementation commit `4baa28f` on
  `dev`; all three workflows green on `4baa28f`; brain closeout and `main`
  ff-only promotion recorded in the brain closeout commit)
- **Decided:** 2026-12-23 (owner ruled server-side Pygments + frontend
  ProseMirror decorations and approved the defaults below)
- **Supersedes:** decision 0046 §4 only for its **no live syntax coloring**
  clause. All other 0046 rulings (curated 41-language allowlist + Code,
  aliases/canonical validation, manual selection only, published chrome,
  copy, labels, direct `@tiptap/extension-code-block@3.32.1` pin) remain in
  force.
- **Scope:** real-time editor syntax highlighting for code blocks using the
  already-installed pinned Pygments 2.21.0 + `ScriptoriumStyle` on the
  backend and inert ProseMirror inline decorations on the frontend,
  matching the published Sphinx site's token classes/colors. Published
  artifacts remain fully static and never call the API. No language
  detection, no database access, no migration, no M5 implementation (M5
  remains paused under 0042).

## Context

Decision 0046 gave the editor a manual code-block language picker and
published-style chrome but explicitly kept editor code plain while the
published theme emitted Pygments-highlighted spans. The owner then ruled
(2026-12-23) that code blocks should highlight live in the editor using
the same server-side Pygments version/lexers/style the Sphinx build uses,
while keeping published artifacts static and untouched.

## Owner rulings

### 1. Architecture: server-side Pygments + frontend decorations

- Add an authenticated backend highlighting endpoint that tokenizes a
  code block with pinned Pygments 2.21.0 and `ScriptoriumStyle` and returns
  **plain JSON token segments** (`{text, class}`), never raw HTML.
- The frontend consumes the segments and renders ProseMirror inline
  decorations (`Decoration.inline`) over the existing plain code text.
  No syntax-highlighting library or bundle is added to the frontend.
- Published HTML continues to use build-time Sphinx/Pygments output; it is
  a portable static site and has **no runtime/API dependency** when hosted
  elsewhere.
- No language detection/guessing, no database access, no schema change, and
  no migration. Unknown/noncanonical languages and oversize code fail
  loudly with HTTP `422`.

### 2. Dependency pin

- Promote the already-installed `Pygments==2.21.0` (present transitively via
  Sphinx 9.2.0; already pinned in all backend/build locks) to a direct exact
  dependency in `backend/pyproject.toml`.
- No other package/version change, no lock resolution change, and no new
  frontend dependency. The endpoint uses Pygments's pinned CSS-class mapping
  (`HtmlFormatter(nowrap=True, style=ScriptoriumStyle)._get_css_classes`)
  so its token classes match the published `pygments.css`/spans; the
  version pin plus published-parity tests guard that coupling.

### 3. API contract and authentication

- `POST /api/v1/highlight`, bearer-authenticated (missing/invalid token →
  `401`; no DB lookup needed).
- Request: `{"language": "python", "code": "..."}`.
- Response: `{"language": "python", "tokens": [{"text": "...", "class":
  "k"}, ...]}`; `class` is `null` (or omitted) when empty. Tokens are inert
  data, never HTML.
- `language` must be an exact canonical id from the shared 0046 41-language
  allowlist; aliases, uppercase, `text`, unknown values, non-strings, and
  Code/no language are rejected with `422`. Code over the per-block cap is
  rejected with `422`.
- Lexer flags `stripnl=False`, `stripall=False`, `ensurenl=False` preserve
  edge newlines/whitespace; the endpoint verifies concatenated token text
  equals the source and fails loudly (`422`) if a lexer would alter it.

### 4. Approved defaults and editor behavior

- Debounce requests by **120 ms**.
- Per-block code cap: **100,000 characters** (Unicode code points counted
  consistently on both sides; Python `len`, frontend code-point iteration).
- Ignore stale/out-of-order responses (per-block session/request
  identity + language/code/current-node checks).
- Fall back to plain text on request failure, malformed/mismatched
  responses, or oversize code; no error UI/noise.
- No highlighting/request for **Code** (no language), empty code, or
  oversize blocks.
- Highlight automatically on document load, while typing (after debounce),
  after language changes, and in read-only documents.
- Canonical TipTap JSON remains **plain code text**; decorations never
  mutate document content. Selection, copy, undo/redo, dirty tracking, and
  saving are unaffected. Decoration updates use meta-only transactions
  (`docChanged` absent/false) and do not add undo-history entries.
- Validate responses before applying: response `language` matches the
  requested canonical language, token text concatenates exactly to the
  block's current code, and token classes are safe CSS class tokens
  (`^[A-Za-z0-9_-]+(?: [A-Za-z0-9_-]+)*$`), allowing Pygments multi-class
  strings such as `"n n-Inserted"`, `"n n-Deleted"`, and YAML
  `"l l-Scalar l-Scalar-Plain"`.
- Cancel timers/in-flight sessions on block changes/removal and on editor
  destroy.

### 5. Token/color parity and CSS

- Tokenization reuses the exact pinned Pygments version, canonical lexers,
  and `ScriptoriumStyle`; published Sphinx HTML parity is asserted
  character-for-character after normalizing published unspanned newlines
  (the backend emits lexer tokens directly while published HTML splits
  lines/newlines outside spans).
- `frontend/src/styles.css` mirrors all 56 published Pygments token
  selectors from generated `pygments.css` under `.tiptap .sd-cb` (including
  `.hll`, `.n-Deleted`, `.n-Inserted`, and multi-class token members) using
  the normalized panel palette matching the theme variables; existing
  `.sd-cb` chrome/background remains unchanged. `typography.test.ts` pins
  exact selector/declaration parity against the published theme variables.

### 6. Security, documentation, and regression integrity

- Auth + canonical allowlist + size cap at the trust boundary; JSON
  segments only (no HTML/script injection surface); client-side language,
  text round-trip, and class-token validation before decorations.
- No database access, no migration, no logs of code content, no new
  suppression/allowlist; all Rule 6/Rule 2 gates remain blocking.
- Update decision record, changelog, living docs, brain files (including
  module notes), and regression tests in the same commit; preserve all 0046
  picker/chrome/copy/read-only behavior and 0047 alignment behavior. M5
  implementation remains paused under 0042.

## Implementation

- Backend:
  - `backend/pyproject.toml`: direct exact `"Pygments==2.21.0"` dependency.
  - `backend/app/highlighting.py`: `MAX_HIGHLIGHT_CODE_CHARS = 100_000`,
    `HighlightError`, `highlight_segments` (canonical validation, cap,
    lexer flags, `ScriptoriumStyle` class mapping, exact text round-trip,
    `{text, class}` segments).
  - `backend/app/routers/highlight.py`: `HighlightIn`, authenticated
    `POST /api/v1/highlight`, `422` on `LanguageError`/`HighlightError`.
  - `backend/app/main.py`: router registration.
- Frontend:
  - `frontend/src/api/types.ts`: `HighlightToken`/`HighlightResponse`.
  - `frontend/src/api/client.ts`: `api.highlightCode(language, code)`.
  - `frontend/src/editor/codeHighlight.ts`: approved constants, plugin
    key/state field/view, per-block session tracking, debouncing/stale
    response ignoring/fallback/cleanup, response validation, meta-only
    decoration dispatch, mapped block-id preservation across unrelated
    edits.
  - `frontend/src/editor/codeBlockExtension.tsx`: registers the
    highlighting plugin in `addProseMirrorPlugins()`.
  - `frontend/src/styles.css`: all 56 published Pygments token rules under
    `.tiptap .sd-cb`.
- Tests:
  - `backend/tests/test_highlighting.py`: Python/multi-class tokens; all 41
    canonical languages preserve text exactly; noncanonical/unknown reject;
    exact cap + oversize reject; direct Pygments pin and lock assertions;
    unauthenticated `401`, authenticated JSON segments, malformed body and
    `422` cases.
  - `backend/tests/test_theme_build.py`: published Sphinx HTML vs
    `highlight_segments` per-character class parity (newlines normalized).
  - `frontend/src/editor/codeHighlight.test.tsx`: load/read-only/
    language-change/Code/no-language/oversize/debounce/stale-out-of-order/
    failure + mismatched-token fallback/meta-only canonical JSON + selection/
    multi-class decoration/undo-redo/destroy cleanup.
  - `frontend/src/editor/typography.test.ts`: replaces the old no-live-span
    assertion with full 56-class palette/declaration parity + code background
    check.
  - `frontend/src/editor/EditorSurface.test.tsx`: removes the old assertion
    that editor code has no spans; existing picker/chrome tests remain.

## Verification

- Backend targeted `pytest tests/test_highlighting.py
  tests/test_theme_build.py -q -W error`: **70 passed**; ruff check/format
  and mypy strict clean. Full local backend suite: **427 passed, 65
  skipped, 2 failed** (only the two pre-existing local TLS redirect config
  failures from `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`;
  DB-gated tests skip locally and run in CI).
- Frontend `format:check`, `lint`, `typecheck`, Vitest **12 files / 111
  tests**, production build, and `npm audit --audit-level=high` pass (same
  two documented dev-only moderate `minimatch` advisories; no new package).
- Staging browser verification with Vite + mock API calling the real backend
  `highlight_segments`: seeded Python/JavaScript/etc. code blocks issued
  authenticated `/api/v1/highlight` requests and rendered token spans whose
  computed colors match the published preview served from the real Sphinx
  build; only the pre-existing `/favicon.ico` `404` console noise observed.
- `bash scripts/validate-docs.sh` passes.
- Implementation `4baa28f` on `dev`; all three workflows green on `4baa28f`
  (lint-type-test `51403269016`, security `51403269135`, packaging
  `51403269042`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. M5 remains paused under
  0042.

## Disclosures and limits

- Local environment lacks live PostgreSQL/Redis/Docker; DB-backed suites
  skip locally and run in CI. Staging verification uses the mocked API +
  real converters/highlighting; published preview is the real build artifact.
- Highlighting is visual only; canonical TipTap JSON/source/RST/MyST are
  unchanged and never contain token spans/classes. A failed/mismatched
  response or oversize block simply remains plain text.
- The API class mapping reads Pygments's private `_get_css_classes` surface
  under the exact 2.21.0 pin; published HTML parity tests and all-language
  lexer tests guard upgrades.
- No language detection, no DB/migration, no new frontend package, no M5
  implementation; M5 remains paused under 0042.
