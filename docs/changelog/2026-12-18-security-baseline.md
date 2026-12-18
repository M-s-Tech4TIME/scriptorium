# 2026-12-18 — Security baseline lock fixes

Owner approved the minimal security-baseline option (Option A) with the
frozen stack and docutils 0.22.4 unchanged. Pre-existing audit failures
on the pinned locks are resolved before the page-alias tranche.

## Backend

- Regenerated `backend/requirements.lock` with `uv 0.14.0` (existing pins
  preserved except the two advisory fixes):
  - `filelock` 4.2.4 → 4.6.2;
  - `opentelemetry-api` 1.45.1 → 1.45.2 (matches
    `backend/requirements.prod.lock`).
- `backend/requirements.prod.lock` and `packaging/build-requirements.lock`
  are unchanged.
- `pip-audit -r backend/requirements.lock --strict` reports no known
  vulnerabilities.

## Frontend

- `dompurify` 3.4.17 → 3.5.1 (high advisory).
- `vite` 8.3.5 → 8.4.4 (critical advisory) with its compatible transitive
  lock updates (rolldown, oxc, esbuild, etc. within Vite 8.4.4's ranges).
- Non-force `npm audit fix` updated `cross-spawn` 7.0.6 → 7.1.2,
  `@eslint/config-array` 0.23.5 → 0.23.7, and its nested `minimatch`
  to 11.0.18.
- Known remaining dev-only advisory: `minimatch <=11.0.7` under direct
  `eslint` 10.13.0. Its fix requires ESLint 10.17.0, which is outside the
  approved pins; `npm audit --audit-level=high` passes (only 2 moderate
  findings remain, no production path).

## Verification

- Backend with live PG18.6/Redis: **220 passed** (`pytest -W error`),
  ruff check/format and mypy strict clean, `pip-audit --strict` clean.
- Frontend: `npm ci`, typecheck, lint, format check, **19 Vitest passed**,
  production build, and `npm audit --audit-level=high` pass.
- No application behavior, schema, API, or URL change.
