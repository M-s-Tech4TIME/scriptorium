# Compatibility matrix (frozen set, updated 2027-01-01 / 0056)

| Component | Pinned | Latest stable seen | Support | Verified source |
|---|---|---|---|---|
| Python | 3.14.10 (bundled) | 3.14.10 / 3.15 deferred | to Oct 2030 | python.org / python-build-standalone |
| Python runtime | PBS 20261026 | 20261026 | pinned asset + SHA-256 | astral-sh/python-build-standalone |
| Sphinx | 9.2.0 | 9.2.0 | 9.x current | sphinx-doc.org/PyPI |
| docutils | 0.23.2 | 0.23.2 | current; 0048 security bump; manual probe green 2026-12-22 | PyPI |
| MyST-Parser | 5.2.1 | 5.2.1 (2026-12-17) | current, needs Sphinx ≥8<10 and docutils ≥0.20,<0.24; pulls markdown-it-py 4.4.0 / mdit-py-plugins 0.8.0 | PyPI/changelog |
| Pygments | 2.21.0 | 2.21.0 | current; direct exact backend pin (0049), already transitive via Sphinx; published/live token-class parity | PyPI |
| FastAPI | 0.162.0 | 0.162.0 (2026-10) | rolling — pin+lock | PyPI/GitHub |
| Starlette | 1.10.0 | 1.10.0 | current | PyPI |
| Pydantic | 2.14.1 | 2.14.1 | current | PyPI |
| Uvicorn | 0.54.0 | 0.54.0 | current | PyPI |
| Gunicorn | 26.2.0 | 26.2.0 | current | PyPI |
| uvicorn-worker | 0.4.0 | 0.4.0 | current; Gunicorn worker bridge | PyPI |
| cryptography | 50.0.2 | 50.0.2 | current; bundled OpenSSL via Python | PyPI |
| SQLAlchemy | 2.1.6 | 2.1.6 (2026-10) | needs Py ≥3.11 | PyPI/GitHub |
| Alembic | 1.20.1 | 1.20.1 (2026-09-11) | needs SQLA ≥2.0 | PyPI |
| asyncpg | 0.32.0 | 0.32.0 | current | PyPI |
| Celery | 5.6.3 | 5.6.3 (5.7b1 excluded) | mature | PyPI/changelog |
| redis-py | 6.4.0 | 6.4.0 | Celery/kombu-compatible cap (`<6.5`) | PyPI |
| Redis (broker) | 8.10.2 (bundled) | 8.10.2 | current stable | redis.io |
| argon2-cffi | 25.1.0 | 25.1.0 | current | PyPI |
| PyJWT | 2.15.1 | 2.15.1 | current | PyPI |
| httpx (dev) | 0.28.1 | 0.28.1 | current | PyPI |
| Dramatiq (rejected alt) | 2.2.1 | 2.2.1 (2026-09-02) | active | PyPI |
| Node (build) | 26.13.0 LTS | 26.13.0 LTS | LTS to ~2029 | nodejs.org |
| npm (build) | 11.20.0 (Node-bundled) | 12.2.1 | bundled with Node 26.13.0 | nodejs.org/npm |
| React | 19.3.1 | 19.3.1 | 19 supported, 18 security-only | npm/react.dev |
| React Router | 8.5.1 | 8.5.1 | v8 stable | npm |
| TanStack Query | 5.105.0 | 5.105.0 | v5 stable | npm |
| React Hook Form | 7.91.0 | 7.91.0 | v7 stable | npm |
| Zod | 4.6.7 | 4.6.7 | v4 stable | npm |
| TypeScript | 7.0.2 (owner override 0006) | 7.0.2 (2026-08-20) | current Go rewrite | npm/GitHub |
| TipTap | 3.32.1 | 3.32.1 | v3 stable | npm/tiptap.dev |
| `@tiptap/extension-code-block` | 3.32.1 | 3.32.1 | v3 stable; direct exact pin for custom code-block NodeView (0046), already transitive via StarterKit | npm |
| Vite | 8.4.4 | 8.4.4 | current | npm |
| Vitest | 5.0.5 | 5.0.5 | current | npm |
| ESLint | 10.13.0 | 10.13.0 | current | npm |
| Prettier | 3.9.10 | 3.9.10 | current | npm |
| Playwright | 1.64.1 | 1.64.1 | current | npm |
| Testing Library | 16.3.3 | 16.3.3 | current | npm |
| axe-core | 4.14.0 | 4.14.0 | current | npm |
| Tabler icons | 3.50.0 | 3.50.0 | MIT, vendored sprite | npm |
| PostgreSQL | 18.6 exclusive | 18.6 / 19 RC1 excluded | 18 to 2030-11-14 | postgresql.org |
| nfpm | 2.x (validated 2.48.0; M5-approved 2.49.2 not yet applied) | 2.49.2 | current | goreleaser/nfpm |

## Support matrix (frontend runtime)

| Browser | Supported |
|---|---|
| Chrome / Edge | latest 2 stable |
| Firefox | latest 2 stable |
| Safari | latest 2 stable |
| iOS Safari | 18+ |
| Android Chrome | latest stable |
| Internet Explorer | not supported |

## Policy

- Exact pins in `backend/requirements.lock`, `backend/requirements.prod.lock`,
  `packaging/build-requirements.lock` and `frontend/package-lock.json`;
  lockfiles are committed. `cryptography`/`uvicorn-worker` are runtime
  dependencies (decision 0040 F-H1) and ship in both app locks; no new OS
  package is required.
- Weekly Dependabot for npm, pip, GitHub Actions and Docker.
- Blocking `npm audit --audit-level=high` and `pip-audit -r
  backend/requirements.lock --strict`; CycloneDX SBOM and license checks are
  part of the release gate.
- Quarterly upgrade window; security SLA: critical 24h, high 7d, medium 30d,
  low next quarter.
- Known exception: `typescript-eslint` peer range excludes TS 7.0.2, so
  ESLint covers JavaScript/config only; `tsc --noEmit` gates TypeScript.
  Review when typescript-eslint supports `typescript >=7`.
- Engine set pinned by 0048: Sphinx 9.2.0, docutils 0.23.2,
  MyST-Parser 5.2.1, markdown-it-py 4.4.0, mdit-py-plugins 0.8.0; the
  manual `docutils-0.23-probe` workflow / `scripts/probe-docutils-023.sh`
  remains the compatibility gate for future docutils pins (green
  2026-12-22, `-W error`). Pygments 2.21.0 is a direct exact backend
  dependency since 0049 (no lock resolution change; published parity and
  all-language lexer tests guard upgrades). Decision 0050 adds only local
  conversion/editor code and static published/editor CSS; 0051 extends
  the local conversion/editor model and CSS with `lineHeightAtLeast`/
  `lineHeightExact` (187 static classes), with no dependency, lock, or
  version change; decision 0052 is UI-only frontend corrections with no
  package, lock, dependency, or version change; decision 0053 is likewise
  UI-only frontend corrections using the already-pinned
  `@tabler/icons-react` 3.50.0 with no package, lock, dependency, or
  version change; decision 0054 adds list conversion/validation, the
  trusted first-party `scriptorium_lists` Sphinx extension, shared list
  CSS, and editor modules with no package, lock, dependency, or version
  change; decision 0055 is likewise CSS/UI-only list rendering
  refinements (SVG bullet masks, spacing, split-button shell), and decision
  0056 is CSS-only shared per-item list marker layout (flush markers, fixed
  `0.45em` gap, nested 32px indent, shared spacing) with no package, lock,
  dependency, or version change.
- Known dev-only moderate advisory: `minimatch <=11.0.7` via ESLint 10.13.0's
  `^10.2.5` dependency. The fix requires ESLint 10.17.0 (not approved);
  `npm audit --audit-level=high` passes and production has no minimatch path.
- Frontend dev/test lock `parse5` is 8.1.1 (0048, fixes high
  GHSA-wp8c-jm64-5g84 via `jsdom`); transitive `entities` is 9.0.0.
- Distro check (approved M5 baseline 0042, implementation pending):
  Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), and Fedora
  45 need only glibc/libgcc + PostgreSQL client; Python 3.14.10 and Redis
  8.10.2 ship inside the package. PG18 comes from PGDG (`noble`, `trixie`,
  EL9, Fedora 45). Dropped from the gate: EOL openSUSE Leap 15.6 and
  Fedora 41/43, plus Debian 12 (replaced by Debian 13). amd64 only;
  GitHub Releases only (static signed APT/YUM repo deferred).

## Approved M5 packaging/hardening pins (decision 0042, 2026-12-18 — not yet implemented)

These pins are owner-approved targets for M5; **none has been applied to
`packaging/nfpm.yaml`, scripts, or workflows yet** (M5 implementation is
paused pending owner editorial-panel review). Compatibility must be
validated before applying/committing:

| Tool/action | Approved pin | Use |
|---|---|---|
| nfpm | 2.49.2 | `.deb`/`.rpm` build (bump from validated 2.48.0) |
| syft | 1.58.0 | payload SBOM scan |
| cyclonedx-py (`cyclonedx-bom`) | 9.0.2 | Python lock SBOMs |
| cyclonedx-npm | 7.0.1 | frontend lock SBOM |
| cyclonedx-cli | 0.33.1 | SBOM merge |
| rpmlint | 2.10.0 | `.rpm` lint |
| lintian | 2.122.0+deb13u1 | `.deb` lint (Debian 13 stable) |
| `actions/attest-build-provenance` | v4.2.2 | SLSA provenance attestation |
| `actions/attest-sbom` | v4.1.0 | SBOM attestation |
| `actions/upload-artifact` | v7.0.2 | CI artifact upload |
| `actions/download-artifact` | v8.0.2 | CI artifact download |

All GitHub Actions (including existing `@v7` checkout/setup actions) must
be pinned by full commit SHA during implementation. Approved distro gate:
Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45 in
self-built systemd containers with PG18 from PGDG; amd64 only; GitHub
Releases only. Full contract:
`docs/decisions/0042-m5-signed-packages.md`.
