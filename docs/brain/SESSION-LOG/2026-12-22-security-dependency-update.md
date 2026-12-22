# 2026-12-22 — Session log: security dependency update (0048)

## Trigger

While finishing decision 0047 text alignment locally, both dependency
audit gates failed on newly published advisories:

- `npm audit --audit-level=high`: `parse5` 8.0.1 high DoS advisory
  (GHSA-wp8c-jm64-5g84) via `jsdom@30.1.3`.
- `pip-audit -r backend/requirements.lock --strict`: `docutils` 0.22.4
  CVE-2026-144963 (LaTeX-writer TeX injection) and CVE-2026-144966
  (HTML-writer image-alt XSS), fixed in 0.23.1+.

Rule 4: presented options and trade-offs to the owner. Owner selected
**Full security update** (parse5 lock-only bump plus compatible
docutils/MyST engine update with full gates and probe, in a separate
recorded security commit before 0047).

## Work completed

- Updated `backend/pyproject.toml` and `packaging/build-requirements.in`
  to `docutils==0.23.2` and `myst-parser==5.2.1`; regenerated all three
  backend/build locks with `uv 0.14.0`. Only the four engine pins moved:
  docutils 0.23.2, myst-parser 5.2.1, markdown-it-py 4.4.0,
  mdit-py-plugins 0.8.0. Sphinx 9.2.0 unchanged.
- Updated `packaging/scripts/build-venv.sh`, `backend/tests/test_packaging.py`,
  `scripts/probe-docutils-023.sh`, and `.github/workflows/docutils-probe.yml`
  for the new pinned version; kept the manual probe gate.
- Ran non-force `npm audit fix`: lockfile-only `parse5` 8.0.1 → 8.1.1 and
  required `entities` 8.1.0 → 9.0.0; `frontend/package.json` unchanged.
- Added decision 0048, changelog, this session log, and updated current
  docs/brain. Pending 0047 changes remain unstaged for the next tranche.

## Verification

- `pip-audit --strict` clean on app/dev, prod, and build locks.
- `npm audit --audit-level=high` passes (2 moderate dev-only minimatch
  advisories remain, unchanged).
- Manual `docutils==0.23.2` probe passed (`-W error` converter/sourcegen/
  real Sphinx-build suites).
- Backend full local pytest 365 passed / 65 skipped / 2 pre-existing TLS
  redirect config failures; ruff format/check and mypy strict 97 files
  clean.
- Frontend `npm ci`, format:check, lint, typecheck, Vitest, build, and
  high audit pass.
- `bash scripts/validate-docs.sh` passes.
- Implementation commit `ee29627` pushed to `dev`; all three workflows
  green on `ee29627` (lint-type-test `51090304709`, security
  `51090304612`, packaging `51090304473`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final closeout commit; M5
  remains paused.

## Next

- Commit 0048 implementation on `dev`, push, verify all three workflows
  green; close out brain and promote `main` ff-only.
- Then complete decision 0047 text alignment docs/commit/push/CI/main.
- M5 remains paused under 0042.
