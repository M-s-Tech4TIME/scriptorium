# 2026-12-20 — Editorial panel feedback batch 3 (0045)

The owner delivered a third feedback batch during editorial-panel review
while M5 implementation remains paused under decision 0042. This batch
swaps the first toolbar controls to the approved order, adds Sphinx
admonition/callout editing with RST + MyST round-trip support for all 11
published kinds, mirrors the published callout styling in the editor, and
hardens source import against file insertion, raw directives, and silent
warning-level degradation.

## Decision and docs

- New binding record
  `docs/decisions/0045-editorial-feedback-batch-3.md` records the toolbar
  order, the single `admonition` canonical node, the 11 supported kinds,
  the excluded version-change/collapsible directives, the editor/theme
  parity contract, and the import-security rulings.
- Updated `docs/technology/conversion.md`, `docs/technology/tiptap.md`,
  `docs/technology/sphinx.md`, `docs/technology/frontend.md`,
  `docs/architecture/api.md`, `docs/security/threat-model.md`,
  `docs/structure/layout.md`, `docs/onboarding/codebase-map.md`,
  `docs/roadmap/phases.md`, `docs/README.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (glossary, module
  notes, decision index, project summary, current state, handoff, tasks,
  open questions, session log). No `NOTICE` change and no new dependency.

## Toolbar

- `frontend/src/editor/EditorSurface.tsx` now places the icon-only
  `"Heading level"` H1–H6 Radix dropdown first and the standalone
  icon-only `Paragraph` (Pilcrow) button second. Both keep their
  accessible labels/titles, `aria-pressed` state, active `Hn` trigger,
  and editor focus restoration on menu close.
- The icon-only `"Admonition"` dropdown follows them; it lists the 11
  callout kinds and, inside a callout, reflects the active kind, converts
  in place while preserving the body, and offers `Remove admonition`.

## Admonitions / callouts

- **Canonical schema:** one TipTap `admonition` node with
  `{type: "admonition", attrs: {kind, title?}, content: [...]}`.
  Typed kinds omit `title`; the generic kind requires a trimmed,
  single-line, non-empty plain-text `attrs.title`. Headings are rejected
  anywhere inside a callout; empty callouts are dropped; nested callouts,
  lists, quotes, code, and images are supported. `canon_doc` rejects
  invalid shapes with `ConversionError`.
- **Kinds:** `note`, `seealso`, `tip`, `hint`, `important`, `attention`,
  `caution`, `warning`, `danger`, `error`, and generic `admonition`.
  Sphinx version-change directives (`versionadded`, `versionchanged`,
  `deprecated`, `versionremoved`, plus `version-*` aliases) and
  `:collapsible:` admonitions are excluded and fail loudly on import.
- **Editor UI:** `frontend/src/editor/admonitions.ts` holds the kind
  metadata, fixed Sphinx titles, generic default title `Admonition`, and
  canonical JSON serializer; `admonitionExtension.ts` implements the
  custom node and DOM NodeView. Generic callouts render an inline,
  auto-focused/selected title input labelled `Admonition title`; empty
  input shows `Enter a title for the admonition.` and blur restores the
  last valid title. Typed callouts and read-only documents render static
  titles with no title input or toolbar.
- **Theme parity:** `frontend/src/styles.css` mirrors the current
  published `scriptorium.css` for all 11 kinds (rule/tint/title-icon ink,
  3px left rule, `24px 0` margin, `12px 16px` padding, `0 2px 2px 0`
  radius, uniform body ink, UI-font 600/0.9em titles, 16px mask icons,
  link/hover colors, paragraph spacing, last-child reset). The published
  CSS is authoritative, including the current danger wine/plum/skull row
  (0031) over the stale 0028 danger table. `typography.test.ts` pins the
  parity.

## Import / export and security

- RST and MyST import both support all 11 kinds, nested callouts,
  lists, blockquotes, code, images, and CJK titles/bodies. MyST import
  enables `colon_fence` and registers `seealso` without starting Sphinx.
- MyST export uses backtick fences with dynamic widening and correct
  indentation; RST export uses directives with generic titles escaped and
  typed titles omitted. RST blockquote export emits a dropped `..`
  comment marker where docutils would otherwise absorb the quote into a
  preceding indented container.
- Import now sets `file_insertion_enabled=False` and `raw_enabled=False`,
  rejects MyST `{eval-rst}`, and fails loudly on `.. include::`,
  `.. raw::`, and their fenced forms. Warning-level and above docutils
  system messages (`level >= 2`) fail import (previously level ≥ 3 only);
  directive registry overrides are scoped to one parse and restored
  afterward. Generic/typed directives reject unsupported `:class:`/
  `:name:` options and inline-markup titles.
- `ConversionError` now lives in `backend/app/conversion/tiptap.py`;
  `import_doc`, `documents`, `sourcegen`, and `conversion.__init__` import
  it from there. Invalid canonical TipTap and save/import/restore
  conversion errors return HTTP `422`.

## Tests and gates

- Backend `pytest tests/test_roundtrip.py tests/test_theme_build.py -q`
  passes **99 tests**; `ruff check`, `ruff format --check`, and `mypy app
  tests` are clean. Full local `pytest -q` has only the two pre-existing
  TLS redirect failures caused by `/etc/scriptorium/config.env`
  `SC_TLS_REDIRECT_HOST=catalystforge`, not this batch. The DB-gated
  document API regression is skipped locally (no PostgreSQL) and runs in
  CI.
- Frontend `format:check`, `lint`, `typecheck`, Vitest **9 files / 69
  tests**, production build, and `npm audit --audit-level=high` pass; the
  same two documented moderate `minimatch` advisories via pinned ESLint
  10.13.0 remain; no new high/critical advisory and no new dependency.
- `bash scripts/validate-docs.sh` passes.
- Browser verification used the Vite dev server with a mocked API that
  calls the real backend converters: toolbar order; 11-kind menu;
  insert/convert/remove including sole-callout unwrap; generic title
  auto-focus/selection, empty-title validation, and blur restore; static
  typed/read-only titles; RST/MyST save round-trips; and `422` failures
  for `.. include::`, MyST `{eval-rst}`, and RST `versionadded`.
- Implementation commit `278b76d` pushed to `dev`; all three workflows
  green on `278b76d` (lint-type-test `50714172535`, security
  `50714172613`, packaging `50714172529`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final closeout commit.

## Known limits / next

- No new dependency, database migration, API schema change beyond
  canonical admonition validation/422 behavior, or M5 implementation; M5
  remains paused under 0042.
- No live PostgreSQL/Redis or Docker in this environment, so live API
  suites and real staging builds are left to CI/the review environment.
- Next: await the owner's next editorial-panel feedback batch.
