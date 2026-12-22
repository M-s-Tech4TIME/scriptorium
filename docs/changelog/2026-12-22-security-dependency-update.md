# 2026-12-22 — Security dependency update (0048)

Owner-approved security dependency update recorded before pushing decision
0047 text alignment. No suppressions; both blocking audit gates stay
unchanged.

## Decision and docs

- New binding record `docs/decisions/0048-security-dependency-update.md`
  (amends the docutils gate/pin in 0003/0017/0037).
- Updated `docs/technology/compatibility-matrix.md`,
  `docs/technology/sphinx.md`, `docs/technology/conversion.md`,
  `docs/technology/python.md`, `docs/operations/install.md`,
  `docs/history/ENVIRONMENT-MIGRATION.md`, `docs/history/PROJECT-HISTORY.md`,
  and `docs/brain/` (decision index, project summary, current state,
  handoff, tasks, open questions, session log). No migration and no M5
  change.

## Backend engine set

- `docutils` 0.22.4 → **0.23.2** (fixes CVE-2026-144963 LaTeX-writer TeX
  injection via image URIs and CVE-2026-144966 HTML-writer image-alt XSS;
  both fixed upstream in 0.23.1+).
- `myst-parser` 5.1.0 → **5.2.1** (lifts the `<0.23` metadata cap to
  `docutils>=0.20,<0.24`).
- Compatible transitive pins from the regenerated exact locks:
  `markdown-it-py` 4.2.0 → **4.4.0**, `mdit-py-plugins` 0.6.1 → **0.8.0**.
- Updated `backend/pyproject.toml`, `packaging/build-requirements.in`,
  and regenerated `backend/requirements.lock`,
  `backend/requirements.prod.lock`, `packaging/build-requirements.lock`
  with `uv 0.14.0` (header commands unchanged). Sphinx stays 9.2.0.
- `packaging/scripts/build-venv.sh` asserts `docutils==0.23.2` and
  `myst-parser==5.2.1`; `backend/tests/test_packaging.py` pins the new
  lock/probe versions; `scripts/probe-docutils-023.sh` and the manual
  `docutils-0.23-probe` workflow target `docutils==0.23.2`.

## Frontend dev/test lock

- `parse5` 8.0.1 → **8.1.1** (GHSA-wp8c-jm64-5g84 high DoS advisory,
  fixed upstream in 8.1.1), with required transitive `entities`
  8.1.0 → **9.0.0**; lockfile-only via non-force `npm audit fix`, no
  `package.json` change. `jsdom@30.1.3` already permits `parse5@^8.0.1`.
- The two pre-existing dev-only moderate `minimatch` advisories via
  ESLint 10.13.0 remain documented; `npm audit --audit-level=high` passes.

## Verification

- `pip-audit -r <lock> --strict` reports no known vulnerabilities for
  `backend/requirements.lock`, `backend/requirements.prod.lock`, and
  `packaging/build-requirements.lock`.
- `npm audit --audit-level=high` passes (0 high/critical, 2 moderate
  minimatch, dev-only).
- Manual `docutils==0.23.2` probe passes (`-W error` round-trip,
  sourcegen, real Sphinx-build suites); `bash scripts/validate-docs.sh`
  passes.
- Backend full local pytest: **365 passed, 65 skipped, 2 failed** — the
  two failures are the pre-existing local TLS redirect tests caused by
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`;
  ruff format/check and mypy strict (97 source files) pass. Frontend
  `npm ci`, format:check, lint, typecheck, Vitest, production build, and
  high audit pass.
- Implementation commit `ee29627` pushed to `dev`; all three workflows
  green on `ee29627` (lint-type-test `51090304709`, security
  `51090304612`, packaging `51090304473`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final closeout commit.

## Known limits

- No new direct dependency, no database migration, no conversion/API
  behavior change; M5 remains paused under 0042.
- ESLint 10.13.0's dev-only moderate `minimatch` advisories remain until
  an owner-approved ESLint bump.
