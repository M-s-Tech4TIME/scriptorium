# 2026-12-24 — Session log: live code-block highlighting (0049)

## Context

Owner ruled decision 0049 on 2026-12-23: live editor code-block highlighting
using server-side pinned Pygments 2.21.0 + `ScriptoriumStyle` and frontend
ProseMirror decorations, superseding only decision 0046's no-live-coloring
clause. Published artifacts remain static. M5 remains paused under 0042.

## Work completed

- Backend: direct exact `Pygments==2.21.0` pin; `app/highlighting.py`
  canonical-language validation, 100k cap, lexer flags preserving source,
  `ScriptoriumStyle` CSS-class mapping, exact round-trip check, JSON
  segments; authenticated no-DB `POST /api/v1/highlight`; router
  registration; tests for all 41 languages, multi-class tokens, rejects,
  auth/422/200, and published Sphinx HTML per-character parity.
- Frontend: `api.highlightCode`; `codeHighlight.ts` plugin with 120 ms
  debounce, 100k cap, stale-response ignore, plain fallback, response
  language/text/class validation, meta-only decorations, block-id mapping,
  cleanup; plugin registration; 56 Pygments token selectors under
  `.tiptap .sd-cb`; code-highlight behavior tests and full token-palette CSS
  parity tests; removed obsolete no-span assertion.
- Staging: `/tmp/opencode/stage-app/mock_api.py` highlight route uses real
  `highlight_segments`; restarted mock API; browser verified seeded editor
  code blocks highlight with computed colors matching published preview.
- Docs: decision 0049, changelog, this log, living docs and brain.

## Verification

- Backend targeted `pytest tests/test_highlighting.py
  tests/test_theme_build.py -q -W error`: 70 passed; ruff check/format and
  mypy strict clean (113 files).
- Full local backend `pytest tests -q -W error`: 427 passed, 65 skipped,
  2 failed (only pre-existing local TLS redirect config failures from
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`).
- Frontend format:check, lint, typecheck, Vitest 12 files / 111 tests,
  production build, high audit pass.
- Staging browser verified live highlighted spans/colors match published
  preview; only pre-existing `/favicon.ico` 404 noise.
- `bash scripts/validate-docs.sh` passes.

- Implementation `4baa28f` pushed to `dev`; all three workflows green on
  `4baa28f` (lint-type-test `51403269016`, security `51403269135`,
  packaging `51403269042`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit; both
  branches byte-identical (0013); M5 remains paused under 0042.

## Next

- No further editorial batch is currently approved; M5 remains paused
  under 0042 pending explicit owner resumption.
