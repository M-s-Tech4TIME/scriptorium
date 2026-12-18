# Session log — 2026-12-18 — security baseline lock fixes

## Scope

Resolve pre-existing security audit failures on the pinned locks with the
owner-approved minimal option (Option A), keeping the frozen stack and
docutils 0.22.4 unchanged.

## Delivered

- Backend `requirements.lock` regenerated with uv 0.14.0, preserving all
  other pins: `filelock` 4.2.4 → 4.6.2, `opentelemetry-api` 1.45.1 →
  1.45.2 (matches prod lock). Prod and engine build locks unchanged.
- Frontend `package.json` + lock: `dompurify` 3.4.17 → 3.5.1, `vite`
  8.3.5 → 8.4.4, and non-force `npm audit fix` (`cross-spawn` 7.0.6 →
  7.1.2, `@eslint/config-array` 0.23.5 → 0.23.7, nested `minimatch` →
  11.0.18).
- Docs: compatibility matrix, frontend/tiptap technology pages, changelog,
  brain summary/current/handoff/tasks.

## Gates

- Backend with live PG18.6/Redis: **220 passed** (`pytest -W error`),
  ruff/format/mypy clean, `pip-audit --strict` clean.
- Frontend: `npm ci`, typecheck, lint, format check, **19 tests**,
  production build, `npm audit --audit-level=high` pass.
- Remaining 2 moderate `minimatch` findings are dev-only through pinned
  ESLint 10.13.0; their fix needs ESLint 10.17.0 (not approved).

## Next

1. Record and implement owner-approved decision 0041 (page-level path
   aliases) with tests and docs.
2. Then M5, the dedicated SEO plan/rulings, and distribution (Q-DIST-A…D).
