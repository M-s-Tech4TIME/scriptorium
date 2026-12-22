# 0048 — Security dependency update (docutils/MyST engine set + parse5)

- **Status:** accepted and implemented (implementation commit `ee29627`)
- **Decided:** 2026-12-22 (owner approved the full security update option)
- **Amends:** 0003 / 0017 (docutils 0.23 gate and manual probe), 0037
  (frozen stack's docutils 0.22.4 exception and MyST 5.1.0 pin), 0046
  (only the transient pin context). No API, schema, conversion behavior,
  or database migration changes.
- **Scope:** remove newly published blocking audit findings before
  pushing decision 0047, with no suppressions and both audit gates left
  blocking:
  - frontend dev/test lockfile: `parse5` 8.0.1 → 8.1.1 and its required
    transitive `entities` 8.1.0 → 9.0.0 (`jsdom@30.1.3` already allows
    `parse5@^8.0.1`);
  - backend runtime/dev/build engine set: `docutils` 0.22.4 → 0.23.2,
    `myst-parser` 5.1.0 → 5.2.1, `markdown-it-py` 4.2.0 → 4.4.0,
    `mdit-py-plugins` 0.6.1 → 0.8.0;
  - update the isolated build-venv version assertion and the manual
    docutils probe script/workflow to the new pinned version.

## Context

After decision 0046's green closeout, two dependency audit gates began
failing on advisories published since the previous run:

1. **`parse5` 8.0.1** (dev/test only, via `jsdom@30.1.3`) had a high
   denial-of-service advisory, GHSA-wp8c-jm64-5g84, fixed in 8.1.1.
   Non-force `npm audit fix` performs a lockfile-only update; `parse5`
   8.1.1 requires `entities@^9.0.0`, so the lockfile also updates
   `entities` to 9.0.0. `frontend/package.json` is unchanged.
2. **`docutils` 0.22.4** had CVE-2026-144963 (LaTeX-writer TeX injection
   via percent-encoded image URIs) and CVE-2026-144966 (HTML-writer image
   `:alt:` XSS in the `html4css1`/`html5` writers), both fixed in
   docutils 0.23.1+. Scriptorium only builds HTML and accepts image media
   only, so neither path was reachable in-app, but `pip-audit --strict`
   still blocked.

MyST-Parser 5.2.1 (released 2026-12-17) lifts the `<0.23` metadata cap to
`docutils>=0.20,<0.24`; its compatible dependency set is
`markdown-it-py~=4.4` and `mdit-py-plugins~=0.8`. The latest stable
docutils fix at decision time is 0.23.2. The owner approved the full
security update on 2026-12-22 (option 1: parse5 lock-only bump plus the
compatible engine update across app/prod/build locks, full local gates
and docutils probe, in a separate recorded security commit before 0047).

## Owner-approved changes

- `backend/pyproject.toml`: `docutils==0.23.2`, `myst-parser==5.2.1`.
- `packaging/build-requirements.in`: `docutils==0.23.2`,
  `myst-parser==5.2.1`.
- Locks regenerated with `uv 0.14.0` using the commands in each lock
  header (`backend/requirements.lock`, `backend/requirements.prod.lock`,
  `packaging/build-requirements.lock`); the only changed pins are
  `docutils 0.22.4→0.23.2`, `myst-parser 5.1.0→5.2.1`,
  `markdown-it-py 4.2.0→4.4.0`, `mdit-py-plugins 0.6.1→0.8.0`.
- `packaging/scripts/build-venv.sh`: hermeticity proof expects
  `docutils 0.23.2` and `myst-parser 5.2.1` (Sphinx 9.2.0 unchanged).
- `scripts/probe-docutils-023.sh` and `.github/workflows/docutils-probe.yml`:
  the manual compatibility probe now installs and asserts the pinned
  `docutils==0.23.2`; it remains a manual workflow, not a push gate.
- `backend/tests/test_packaging.py`: updated lock/probe assertions.
- `frontend/package-lock.json`: non-force `npm audit fix` bump of
  `parse5` 8.0.1 → 8.1.1 and `entities` 8.1.0 → 9.0.0; no
  `package.json` change and no production dependency path.

## Security and compatibility verification

- `pip-audit --strict` on `backend/requirements.lock`,
  `backend/requirements.prod.lock`, and `packaging/build-requirements.lock`
  all report **no known vulnerabilities**.
- `npm audit --audit-level=high` passes; only the two previously
  documented dev-only moderate `minimatch` advisories via ESLint 10.13.0
  remain (the fix still requires ESLint 10.17.0, outside the approved
  pins; no production path).
- No new suppression/allowlist is added. Both blocking audit gates stay
  unchanged.
- The manual `docutils==0.23.2` probe (isolated venv, `-W error`, converter
  + sourcegen + real Sphinx-build suites) passes. Full local backend
  suite, ruff format/check, and mypy strict pass (apart from the two
  pre-existing local TLS redirect failures caused by the workstation's
  `/etc/scriptorium/config.env` `SC_TLS_REDIRECT_HOST=catalystforge`).
  Frontend `npm ci`, format:check, lint, typecheck, Vitest, production
  build, and high audit pass; `bash scripts/validate-docs.sh` passes.
- Sphinx stays 9.2.0; Pygments stays 2.21.0; no conversion API or output
  contract changes. The decision 0003/0017 manual probe remains the
  compatibility gate for future docutils pins, now at 0.23.2.
- Implementation commit `ee29627` pushed to `dev`; all three workflows
  green on `ee29627` (lint-type-test `51090304709`, security
  `51090304612`, packaging `51090304473`); brain closeout committed on
  `dev` and `main` fast-forwarded (ff-only) to the final closeout commit.

## Known limits

- No database migration, no new direct package, no behavior change to
  RST/MyST conversion or the editor; M5 remains paused under 0042.
- ESLint 10.13.0's dev-only moderate `minimatch` advisories are unchanged
  and remain documented until the owner approves an ESLint bump.
