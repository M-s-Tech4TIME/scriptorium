# Session log — 2026-12-29 — list style library

## Scope

Implement the owner-approved full-stack Word-like ordered/unordered list
style library (decision 0054) while preserving all prior approved
behavior; M5 remains paused under decision 0042.

## Delivered

- Canonical `listStyle` on `bulletList`/`orderedList` only, with 15
  bullet and 15 ordered tokens, `sd-list-*` classes, fail-loud
  validation/canonicalization.
- RST/MyST native import/export with documented fallbacks, class
  conflicts, explicit-default distinction, and start preservation
  including `0`.
- First-party `scriptorium_lists` Sphinx extension (derived classes,
  overall-depth classes, uniform first-paragraph marker formatting,
  `role="list"`) wired into generated `conf.py` and build staging.
- Shared published/editor CSS for all 30 styles, depth cycling, marker
  formatting, and split-button/gallery menu styling.
- Editor `listStyles.ts`, `listStyleExtension.ts`, `ListStyleMenu.tsx`,
  and `EditorSurface.tsx` integration: split-button toggles, accessible
  gallery with Recent/None, exact-style multi-level application, `None`
  unwrapping preserving selection/caret, Recent storage.
- Backend and frontend regression tests; backend/theme/sourcegen/frontend
  gates green (excluding two pre-existing environment TLS hostname test
  failures and unavailable browser launch, disclosed).
- Decision `0054`, changelog, session log, living docs and brain updated.

## Tests and gates

- Backend mypy/ruff/format clean; pytest `-W error`: 747 passed, 66
  skipped, 2 pre-existing environment TLS failures.
- Frontend format/lint/typecheck clean; Vitest 16 files / 202 tests;
  production build and audit pass (pre-existing advisories only).
- Browser verification could not run (Firefox/Playwright unavailable).

## Next

- Commit implementation + docs on `dev`, push, verify all CI workflows
  green, then close out brain and fast-forward `main` (ff-only). M5
  remains paused under 0042 until explicitly resumed.
