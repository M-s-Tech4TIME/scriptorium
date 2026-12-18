# M5 packaging/hardening — approved plan (paused before implementation)

Last updated: 2026-12-18 / Ref: decision 0042; approved, implementation not started

Status: **approved, not started.** All rulings Q-M5-A…M are recorded in
`docs/decisions/0042-m5-signed-packages.md`; record commit `557d889` is
green on all three workflows (lint-type-test `50332503518`, security
`50332503382`, packaging `50332503484`). Implementation is paused at
the owner's request so they can inspect and review the already-built
editorial panel first. Do not write M5 code, package metadata, workflow
changes, or dependency pins until the owner resumes this phase.

## Goal

Deliver the M5 gate from the roadmap (0011) and the 0001 Section 8
packaging foundation: signed `.deb`/`.rpm` packages from a reproducible
CI release pipeline, a CycloneDX 1.6 SBOM with a blocking license gate,
GitHub SLSA provenance attestations, lintian/rpmlint quality gates, a
clean install/upgrade/uninstall matrix across four supported
distributions, and a consolidated admin guide. Keep all approved
0039/0040 runtime, backup, TLS, and ownership behavior unchanged.

## Approved scope

In scope:

- repo-root `VERSION` single source of truth synced to
  `backend/pyproject.toml` and `frontend/package.json`; annotated
  `vX.Y.Z` release tags; first release `v0.1.0`;
- amd64 `.deb` and `.rpm` package builds from the existing nfpm +
  bundled-runtime scripts (Python 3.14.10, app venv, isolated Sphinx
  build venv, Redis 8.10.2), with GitHub Releases as the only channel;
- Ed25519 offline primary + protected `release` Environment signing
  subkey; detached GPG signature over `SHA256SUMS`; `rpmsign --addsign`
  RPM headers; no individual `.deb` signing;
- CycloneDX 1.6 JSON SBOMs from
  `cyclonedx-py`/`cyclonedx-npm`/`syft` merged via `cyclonedx-cli`;
  blocking license gate with the approved allowlist and Redis RSALv2
  exception; Redis license/NOTICE inclusion;
- GitHub OIDC artifact attestations (`attest-build-provenance`,
  `attest-sbom`) and verification documentation;
- Debian 13 lintian and rpmlint 2.10.0 gates failing on errors and
  warnings, with justified expiring allowlists;
- self-built systemd-container clean install/upgrade/uninstall matrix on
  Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), and Fedora
  45, using PGDG PostgreSQL 18, run on every push/PR with caching;
- admin guide `docs/admin/*.md` packaged to
  `/usr/share/doc/scriptorium/admin/`, absorbing/replacing the
  `docs/operations/*` runbooks;
- approved tool/action pins and full SHA-pinning for GitHub Actions;
- regression tests, docs, brain, and changelog updates in the same
  commits.

Out of scope (do not implement without a new owner ruling):

- static signed APT/YUM repository hosting (0001 Releases-first sequence;
  apt metadata signing lands later);
- arm64 packages/clean-install coverage;
- openSUSE Leap 15.6/16.0/16.1, Ubuntu 26.04 LTS, RHEL 10, or other
  distros beyond the approved four;
- cosign (keyless or key-based), `debsigs`, nightly/snapshot releases;
- Sphinx HTML admin guide or single-file admin guide;
- replacing Redis/Valkey, changing the frozen runtime stack pins, or
  changing 0039/0040 backup/restore/TLS/ownership behavior;
- delivery/distribution (Q-DIST-A…D), the dedicated SEO phase, or
  editorial-panel changes.

## Approved contract at a glance

Binding details and rejected alternatives are in decision 0042. This
plan is the execution map only.

| ID | Ruling |
|---|---|
| Q-M5-A | Ed25519 offline primary + signing subkey in protected `release` Environment (required reviewer, tag-only rule). |
| Q-M5-B | `VERSION` synced to pyproject/package.json; owner-pushed annotated `vX.Y.Z` tag; tag==VERSION check + environment approval; first `v0.1.0`; manual re-run. |
| Q-M5-C | `cyclonedx-py` 9.0.2 + `cyclonedx-npm` 7.0.1 + `syft` 1.58.0, merged by `cyclonedx-cli` 0.33.1 into CycloneDX 1.6 JSON per package. |
| Q-M5-D | Redis RSALv2 election + license/NOTICE; license allowlist MIT, BSD-2/3, Apache-2.0, ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain, plus Redis exception; unknown license blocks release. |
| Q-M5-E | `actions/attest-build-provenance` v4.2.2 + `actions/attest-sbom` v4.1.0; `gh attestation verify --repo M-s-Tech4TIME/scriptorium`. |
| Q-M5-F | lintian 2.122.0+deb13u1 + rpmlint 2.10.0; errors and warnings fail; info/pedantic logged; justified expiring allowlists enforced in CI/test. |
| Q-M5-G | Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45; self-built systemd containers; PG18 via PGDG. Amends 0002. |
| Q-M5-H | GitHub Releases only; static APT/YUM repo deferred. |
| Q-M5-I | amd64 only; arm64 deferred. |
| Q-M5-J | `docs/admin/*.md` chapters packaged to `/usr/share/doc/scriptorium/admin/`; absorb/replace `docs/operations/*`. |
| Q-M5-K | GPG-signed `SHA256SUMS` + `rpmsign` RPM headers; `.deb` via signed checksums + attestation until repository metadata signing. |
| Q-M5-L | Pins: nfpm 2.49.2, syft 1.58.0, cyclonedx-py 9.0.2, cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0, lintian 2.122.0+deb13u1, attest v4.2.2/v4.1.0, upload/download-artifact v7.0.2/v8.0.2; all actions full-SHA pinned; validate before committing. |
| Q-M5-M | Full build + SBOM + lint + clean-install ×4 on every push/PR with caching. |

## Current baseline to preserve (do not regress)

- `packaging/nfpm.yaml`: name `scriptorium`, `arch: "amd64"`,
  `platform: "linux"`, `version: "0.0.0"`, `release: "1"`,
  proprietary license, package contents covering backend app/alembic/
  config, prod lock, bundled Python runtime, app venv, build venv Redis
  runtime, frontend `dist`, config/redis examples, all six systemd unit
  files (web, worker, redis, redirect, TLS renew service+timer), and
  operations docs. Deb depends `libc6`, `libgcc-s1`, `postgresql-client`;
  RPM depends `glibc`, `libgcc`, `postgresql`; postinstall/preremove
  scripts stay non-migrating and non-certificate-generating.
- Packaging scripts (must remain pinned/checksum-verified):
  `fetch-python.sh` (3.14.10, PBS 20261026),
  `build-app-venv.sh`, `build-venv.sh` (isolated Sphinx/docutils/MyST
  only), `build-redis.sh` (8.10.2), `relocate-venv.sh`, `postinst.sh`,
  `prerm.sh`.
- `.github/workflows/packaging.yml` currently triggers on
  `[push, pull_request]` and runs a `contract` job on `ubuntu-24.04`
  checking every packaging file, `sh -n` on scripts, systemd unit
  ordering/security lines, TLS config keys, pinned runtime versions,
  lock isolation, stale Python 3.12 absence, etc. Preserve/extend those
  assertions when moving doc paths or adding build jobs.
- `backend/tests/test_packaging.py` (12 structural tests) pins the
  build-lock isolation, hermetic venv scripts, prod/dev lock separation,
  Python/Redis checksum pins, systemd Redis ordering, config example
  keys, nfpm contents, postinst behavior/TLS config/units/docs packaging,
  and the manual docutils-0.23 probe. Extend this file; never weaken
  existing assertions.
- 0040 contracts: `postinst` creates `scriptorium` user/group/dirs, seeds
  config once, chowns recursively, restores `ca.key` to `root:root 0600`,
  checks bundled runtimes, daemon-reloads, enables the renewal timer;
  `prerm` stops/disables services and preserves data/DB. Services run as
  `scriptorium` with `ProtectSystem=strict`, read-only `/opt` and
  `/etc`, built-in TLS 443 + `308` redirect on 80. No pip/network at
  install time; explicit `scriptorium-admin migrate`.

## Owner-side prerequisites (block only the first signed release)

1. Create a protected GitHub Environment named `release` with the owner
   as required reviewer and a deployment branch/tag rule allowing only
   `v*` tags.
2. Generate offline the Ed25519 primary key + dedicated signing subkey;
   back up primary/revocation material. Store the signing subkey
   (armored private key) and passphrase as `release` Environment secrets
   (proposed names `GPG_SIGNING_KEY`, `GPG_SIGNING_PASSPHRASE`; finalize
   in implementation and record in docs). Never store the primary key or
   any secret in the repository, logs, or brain.
3. Add the public key + fingerprint to the repo/docs and configure a
   tag ruleset protecting `v*` so only the owner can create/delete tags.
4. Authenticate local `gh` (`gh auth login`) for environment/secret setup
   and attestation verification.
5. After the first release, run the documented verification recipes and
   confirm the published artifacts.

Implementation may land the workflow and test the signing mechanics with
ephemeral throwaway keys in CI before these secrets exist, but must not
publish a real signed release without them.

## Implementation workstreams

Workstream 0 is complete: record decision 0042/plan and brain state (this
docs commit). Workstreams 1–9 remain for resumption.

### 1. Version source of truth and release trigger (Q-M5-B)

- Add repo-root `VERSION` containing `0.1.0` (no leading `v`) and a bump
  script (e.g. `scripts/bump-version.sh X.Y.Z`) that atomically updates
  `VERSION`, `backend/pyproject.toml`, and `frontend/package.json`, or a
  check mode that fails on drift.
- Wire the package version into nfpm (env substitution or generated
  config) from `VERSION`; keep the packaged app metadata consistent.
- Release workflow must verify the pushed tag (`vX.Y.Z`) matches
  `VERSION`, run the full build/test matrix on the same commit, and
  require protected `release` Environment approval before signing/
  publishing. Allow manual re-runs of an existing tag.
- Add a structural test for VERSION validity and three-file sync.

### 2. Package build jobs (Q-M5-C/L/M)

- Extend `.github/workflows/packaging.yml` (or split into reusable
  build/release workflows without changing the gate contract) on
  `ubuntu-24.04` runners, amd64 only:
  - frontend `npm ci` + production build;
  - `fetch-python.sh`, `build-app-venv.sh`, `build-venv.sh`,
    `build-redis.sh` using pinned versions/checksums;
  - nfpm 2.49.2 package build for `.deb` and `.rpm`;
  - SBOM generation/merge and license gate (workstream 4);
  - lintian/rpmlint gates (workstream 6);
  - upload artifacts for reuse by release/matrix jobs.
- Pin all tool versions and verify downloaded binaries/packages by
  checksum where the tool provides one. Cache runtime/venv/Redis build
  layers; keep cache keys tied to lock/runtime pins so stale caches
  cannot bypass pins (security parity).
- Preserve existing `contract` assertions and add contract coverage for
  new files/workflows.

### 3. Signing and release publication (Q-M5-A/K/B/E)

- Release job gated by `if: startsWith(github.ref, 'refs/tags/v')` and
  `environment: release`; minimal permissions (`contents: write` for the
  Release, `id-token: write` + `attestations: write` for attestations).
- Import `GPG_SIGNING_KEY` into an ephemeral `GNUPGHOME`; fail if the
  key is missing/wrong on real releases. Sign RPM headers first
  (`rpmsign --addsign`), then generate `SHA256SUMS` over final artifacts,
  then produce detached armored `SHA256SUMS.asc` with the signing subkey.
- Create the GitHub Release for the tag and upload the `.deb`, `.rpm`,
  `SHA256SUMS`, `SHA256SUMS.asc`, and SBOMs. Attest artifacts with
  `actions/attest-build-provenance` v4.2.2 and SBOMs with
  `actions/attest-sbom` v4.1.0.
- Publish the public key/fingerprint and verification docs (admin guide);
  document subkey rotation/revocation and that the primary stays offline.
- Non-release CI must never use the real signing key; signing logic can be
  exercised with an ephemeral key in a test job without publishing.

### 4. SBOM and blocking license gate (Q-M5-C/D)

- Generate Python SBOMs with `cyclonedx-py` 9.0.2 from
  `backend/requirements.prod.lock` and
  `packaging/build-requirements.lock`; frontend SBOM with
  `cyclonedx-npm` 7.0.1 from `frontend/package-lock.json`; payload scan
  with `syft` 1.58.0 over the assembled package trees (bundled CPython,
  venvs, Redis). Merge with `cyclonedx-cli` 0.33.1; release one CycloneDX
  1.6 JSON SBOM per package (deterministic names).
- Add the scoped license allowlist file (e.g.
  `packaging/license-allowlist.txt`) containing exactly the approved set:
  MIT, BSD-2-Clause, BSD-3-Clause, Apache-2.0, ISC, PSF-2.0,
  Python-2.0, MPL-2.0, OFL-1.1, Public Domain, plus explicit Redis
  RSALv2 for Redis 8.10.2. The gate fails the build/release on missing or
  unlisted licenses and prints the offending component/license; owner
  approval + decision record is required to add one. If the current
  dependency set already contains an unlisted license, stop and ask the
  owner before publishing; do not silently narrow the SBOM.
- Add Redis's `LICENSE.txt`/RSALv2 notice and required third-party
  license texts to `NOTICE` and package `/usr/share/doc/scriptorium/`
  contents. Keep the proprietary NOTICE header intact.
- Add tests for allowlist parsing, exact approved entries, Redis
  exception scope, and gate failure behavior.

### 5. Provenance (Q-M5-E)

- Add the two pinned attestation actions in the release job with required
  permissions; attach attestations for packages, SBOMs, and checksums.
- Verify with `gh attestation verify <artifact> --repo
  M-s-Tech4TIME/scriptorium` and document the recipe. No cosign in M5.

### 6. lintian/rpmlint gates (Q-M5-F)

- Run lintian 2.122.0+deb13u1 (Debian 13 container/package) on the
  `.deb` and rpmlint 2.10.0 on the `.rpm`; fail the job on any error or
  warning, log info/pedantic output.
- Add a scoped allowlist file (e.g. `packaging/lint-allowlist.txt`) with
  tag, artifact scope, justification, owner approval reference, and
  expiry date; a CI/test step parses it and fails on expired/unapproved
  entries. Only add an entry when fixing the root cause is not possible
  and Rule 6 approval is recorded; never suppress silently.
- Add contract tests for tool versions/invocation and allowlist expiry.

### 7. Clean-install/upgrade/uninstall matrix (Q-M5-G/M)

- Build four self-contained systemd test images in CI from official,
  digest-pinned base images: `ubuntu:24.04`, `debian:13`,
  `rockylinux:9`, `fedora:45`. Install systemd in each image and
  PostgreSQL 18 from the appropriate PGDG repo (`noble`, `trixie`, EL9,
  Fedora 45). Do not rely on unvetted third-party systemd images.
- Run the matrix on every push/PR with amd64 containers, appropriate
  privileged/cgroup setup for systemd, and cached base/PG layers. The
  per-distro test script must exercise:
  1. clean install (package manager install, `postinst` creates user/
     dirs/config once with correct permissions, units load, renewal
     timer enabled, `ca.key` exception preserved);
  2. configure test `/etc/scriptorium/config.env` (test DB URL and
     `SECRET_KEY`, cookie secure setting), `scriptorium-admin tls
     generate --hostname ...`, `setup` preflight, `migrate`, `user
     create`, start `scriptorium-redis`/`scriptorium-redirect`/
     `scriptorium-web`/`scriptorium-worker`, verify HTTPS health and
     HTTP→HTTPS `308`, and `scriptorium-admin verify` (read-only);
  3. upgrade from the current package to a second synthetic higher
     version built from the same tree, preserving data/config/DB and
     re-running `setup`/`migrate` idempotently;
  4. uninstall: `prerm` stops/disables services, package files are
     removed, `/var/lib/scriptorium` and the PostgreSQL database remain
     intact per contract; record any distro-specific behavior.
- Capture service logs and package-manager state on failure. The release
  tag must not publish unless the matrix is green on the exact commit.

### 8. Admin guide (Q-M5-J)

- Create `docs/admin/` chapters (proposed names; content may be split
  consistently with 0007 plain Markdown, no new docs tooling):
  - `README.md` — index and supported platforms/scope;
  - `01-overview-and-requirements.md` — architecture, PG18 external,
    supported distro baseline, ownership exceptions;
  - `02-install-upgrade-uninstall.md` — Releases install, package
    verification (GPG/checksum/RPM/attestation/SBOM/license), upgrade,
    rollback, uninstall/data retention;
  - `03-first-run-and-configuration.md` — `config.env`, `SECRET_KEY`,
    `setup`, `migrate`, `user create/list`;
  - `04-tls.md` — folded from `docs/operations/tls.md` (lifecycle,
    local CA, import, renewal, verify, HSTS);
  - `05-backup-restore-and-server-move.md` — folded from
    `docs/operations/server-move.md` plus backup/restore essentials;
  - `06-verification-and-troubleshooting.md` — `verify`, logs, common
    distro/package issues, package-manager commands.
- Package the guide at `/usr/share/doc/scriptorium/admin/` in
  `packaging/nfpm.yaml`; absorb/replace the three
  `docs/operations/{install,tls,server-move}.md` runbooks (update
  `backend/tests/test_packaging.py` and packaging workflow assertions in
  the same commit, preserving all behavioral assertions).
- Update docs links (README/operations pointers) so there is one source
  of truth.

### 9. Tests, docs, brain, and closeout

- Extend `backend/tests/test_packaging.py` (and add focused tests where
  needed) to pin: VERSION sync; nfpm version/arch/license/NOTICE/admin
  guide/license contents; workflow triggers, full-SHA action pins,
  environment/release gating, attestation permissions; SBOM tools and
  merge step; license allowlist entries/Redis exception; lint tool
  versions/error+warnings policy/expiry-enforced allowlist; matrix
  distros/containers/PGDG; no `.deb` individual signing; fail-closed
  license/lint behavior.
- Update living docs in the implementation commit(s): compatibility
  matrix (apply approved pins/tool rows, mark implemented), nfpm
  technology page, security threat model (signing key custody,
  attestations, SBOM/license gate), architecture/operations docs,
  `docs/README.md`, roadmap phases, brain (`CURRENT-STATE`, `HANDOFF`,
  `TASKS`, `OPEN-QUESTIONS`, `DECISIONS-INDEX`), and changelog.
- Run local gates: `bash scripts/validate-docs.sh`, packaging tests,
  shell syntax checks, and any scripts worth testing locally. Remember
  local environment lacks lintian/rpmlint/Docker/systemd test hosts; the
  full container matrix and live package tests run in CI (do not claim
  local coverage you did not run).
- Push to `dev`, wait for all three workflows green (Rule 7). If red,
  stop, fix on `dev`, re-push, re-verify. Update brain/changelog closeout
  with commit SHA and CI run IDs, push that closeout, verify green, then
  fast-forward `main` to the final `dev` commit (0013) and confirm
  branches identical.

## Acceptance criteria / gate mapping

- `docs/decisions/0042-m5-signed-packages.md` accepted (done); `0002`
  amended (done); implementation plan present (done).
- On tag `v0.1.0` after owner setup: GitHub Release has `.deb`, `.rpm`,
  `SHA256SUMS`, `SHA256SUMS.asc`, per-package CycloneDX 1.6 SBOMs;
  `gpg --verify` and `sha256sum -c` pass; `rpm --checksig` passes after
  key import; `gh attestation verify --repo M-s-Tech4TIME/scriptorium`
  passes for artifacts and SBOMs.
- License gate passes with the approved allowlist and Redis exception;
  lintian/rpmlint pass with no unallowlisted errors/warnings.
- Clean install, upgrade, and uninstall pass on all four approved
  distros in CI on every push/PR; amd64 only.
- Admin guide chapters packaged at `/usr/share/doc/scriptorium/admin/`
  and `docs/operations/*` consolidated without duplicated sources.
- Regression tests cover all new contracts; existing 0039/0040/packaging
  behavior is preserved (Rule 8); local gates and CI ×3 green; `main`
  fast-forwarded to `dev` (Rule 7/0013); docs/brain/changelog updated in
  the same commits.

## Risks and notes for the implementer

- **Do not start before resume.** M5 is paused; first deliverable when
  resumed is verifying the owner-side `release` Environment/tag setup
  and re-reading decision 0042 + this plan.
- **Rules 4/5:** if any approved pin is incompatible, or the current
  dependency licenses fall outside the allowlist, or a lintian/rpmlint
  warning cannot be fixed without changing approved behavior, stop and
  present options/recommendation to the owner rather than choosing.
- **Rule 6:** no silent lint suppressions or warning skips; allowlists
  must be scoped, justified, approved, and expiring.
- **Rule 8:** preserve the 0040 postinst/prerm/TLS/ownership/sandbox
  behavior and existing packaging tests; the admin-guide move must keep
  files packaged/behaviors tested, not just delete runbooks.
- **Supply chain:** self-built systemd test images from official pinned
  base images; verify tool downloads/checksums; ephemeral GNUPGHOME;
  never print secrets; keep the offline primary key out of GitHub.
- **Cost/time:** the full matrix + runtime builds on every push is
  intentional (Q-M5-M); use lock/pin-keyed caching and job concurrency
  (cancel superseded runs if desired) without weakening required checks.

## Resume checklist

1. Owner confirms editorial-panel review finished and says resume M5.
2. Read `docs/decisions/0042-m5-signed-packages.md`, this plan, and
   brain (`HANDOFF.md`, `CURRENT-STATE.md`, `TASKS.md`).
3. Confirm GitHub `release` Environment, required reviewer, `v*` tag rule,
   signing subkey/passphrase secrets, public key/fingerprint, and local
   `gh` auth; record any setup gap before first release.
4. Implement workstreams 1–9 in order, with tests/docs/brain same-commit.
5. Local gates, push `dev`, CI ×3 green, closeout brain, ff-only `main`.
