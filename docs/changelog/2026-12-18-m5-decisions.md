# 2026-12-18 — M5 packaging/hardening decisions recorded (0042)

Owner approved all M5 packaging/hardening rulings Q-M5-A…M as recommended
on 2026-12-18. This is a **documentation/brain-only** change: no M5 code,
workflow, package metadata, dependency pin, or signed release was
changed. Implementation is **paused** so the owner can inspect and
review the already-built editorial panel before authorizing M5
implementation.

## Decision and plan

- New binding decision
  `docs/decisions/0042-m5-signed-packages.md` records context, all
  Q-M5-A…M owner rulings, detailed contract, rejected alternatives/trade-offs,
  owner-side release prerequisites, out-of-scope deferrals, and
  pause/resume state.
- New approved execution map
  `docs/roadmap/m5-packaging-plan.md` covers workstreams 1–9 (version/tag
  trigger, package build, signing/release, SBOM+license gate, provenance,
  lintian/rpmlint, four-distro clean-install matrix, admin guide, tests/
  closeout), current baseline to preserve, risks, and resume checklist.
- Amended `docs/decisions/0002-distro-baselines.md` with the 0042 refresh
  while preserving the original decision text: Ubuntu 24.04 LTS,
  Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45; dropped EOL
  openSUSE Leap 15.6 and Fedora 41/43 (and Debian 12 replaced by 13).
- Updated docs: `docs/roadmap/phases.md`, `docs/README.md`,
  `docs/technology/compatibility-matrix.md` (approved pins marked not yet
  implemented), `docs/technology/nfpm.md`,
  `docs/security/threat-model.md`, `docs/operations/install.md`,
  `docs/history/PROJECT-HISTORY.md`.
- Updated brain: `PROJECT-SUMMARY.md`, `CURRENT-STATE.md`, `HANDOFF.md`,
  `TASKS.md`, `DECISIONS-INDEX.md`, `OPEN-QUESTIONS.md` (Q-M5-A…M closed
  as resolved, deferrals recorded), and new session log
  `docs/brain/SESSION-LOG/2026-12-18-m5-decisions.md`.

## Approved rulings at a glance (Q-M5-A…M)

- **A1 signing:** offline Ed25519 GPG primary + dedicated signing subkey
  in a protected GitHub `release` Environment secret (required reviewer,
  tag-only deployment rule); primary stays offline for rotation.
- **B1 versioning/trigger:** repo-root `VERSION` single source synced to
  `backend/pyproject.toml` + `frontend/package.json` by a bump script;
  owner-pushed annotated `vX.Y.Z` tag; workflow verifies tag == `VERSION`
  and waits for protected environment approval; first `v0.1.0`; manual
  re-run allowed.
- **C1 SBOM:** CycloneDX 1.6 JSON per package from `cyclonedx-py` 9.0.2
  (prod + build locks) + `cyclonedx-npm` 7.0.1 (frontend lock) + `syft`
  1.58.0 (bundled CPython/Redis), merged by `cyclonedx-cli` 0.33.1.
- **D1 license:** elect RSALv2 for bundled unmodified Redis 8.10.2 with
  license/NOTICE; blocking allowlist MIT, BSD-2-Clause, BSD-3-Clause,
  Apache-2.0, ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain,
  plus explicit Redis exception; missing/unlisted license blocks release
  pending owner ruling.
- **E1 provenance:** GitHub OIDC attestations via
  `actions/attest-build-provenance` v4.2.2 + `actions/attest-sbom`
  v4.1.0; verify with `gh attestation verify --repo
  M-s-Tech4TIME/scriptorium`; no cosign in M5.
- **F1 lint:** Debian 13 `lintian` 2.122.0+deb13u1 + `rpmlint` 2.10.0;
  fail CI on errors **and** warnings; info/pedantic logged; unavoidable
  tags require justified, owner-approved, expiring allowlist entries
  enforced by CI/test.
- **G1 distro baseline/matrix (amends 0002):** Ubuntu 24.04 LTS,
  Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45 in self-built
  systemd containers from official base images; PG18 from PGDG; amd64
  only; drop EOL openSUSE Leap 15.6 and Fedora 41/43.
- **H1/I1:** GitHub Releases only in M5 (`.deb`, `.rpm`, signed
  `SHA256SUMS`, SBOMs, attestations, docs; static signed APT/YUM repo
  deferred); amd64 only (arm64 deferred/unsupported documented).
- **J1 admin guide:** `docs/admin/*.md` chapters as source of truth
  (overview/requirements, install/upgrade/uninstall, first-run/config,
  TLS, backup/restore/server move, verification/troubleshooting) packaged
  to `/usr/share/doc/scriptorium/admin/`, absorbing/replacing
  `docs/operations/*`; no new docs tooling.
- **K1 signing scope:** detached GPG signature over `SHA256SUMS` covering
  all artifacts + `rpmsign --addsign` RPM headers (`rpm --checksig`);
  `.deb` verified via signed checksums + attestation until apt repository
  metadata signing; no `debsigs`.
- **L1 pins:** nfpm 2.49.2, syft 1.58.0, cyclonedx-py 9.0.2,
  cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0, lintian
  2.122.0+deb13u1, attest-build-provenance v4.2.2, attest-sbom v4.1.0,
  upload-artifact v7.0.2, download-artifact v8.0.2; all actions pinned by
  full commit SHA; validate compatibility before committing.
- **M1 timing:** full build + SBOM + lint + clean-install ×4 matrix on
  every push/PR, with caching of runtime/venv/Redis layers.

Rejected alternatives and trade-offs for every ruling are recorded in
decision 0042.

## Owner-side prerequisites (before first signed release)

1. Protected GitHub `release` Environment with required reviewer (owner)
   and deployment branch/tag rule allowing only `v*` tags.
2. Offline Ed25519 primary + dedicated signing subkey generated and
   backed up; signing subkey + passphrase stored as `release` Environment
   secrets (proposed names `GPG_SIGNING_KEY`, `GPG_SIGNING_PASSPHRASE`;
   finalized in implementation); primary never in GitHub/repo/brain.
3. Published public key + fingerprint and `v*` tag protection ruleset.
4. Local `gh` authenticated (`gh auth login`; currently installed but
   unauthenticated).
5. Post-release verification of documented `gpg --verify`,
   `sha256sum -c`, `rpm --checksig`, and `gh attestation verify` recipes.

## Verification

- `bash scripts/validate-docs.sh` passes (docs/brain structure and
  `Last updated:` headers checked in this commit).
- Diff is documentation/brain/changelog only; no packaging, workflow,
  script, dependency, or application files changed.
- CI closeout: decision-record commit `557d889`; all three workflows
  green on `557d889` (lint-type-test `50332503518`, security
  `50332503382`, packaging `50332503484`); `main` fast-forwarded to the
  final `dev` closeout commit. M5 code remains paused.

## Next

Owner reviews the built editorial panel. Resume M5 implementation only
after owner confirmation, starting from decision 0042 and
`docs/roadmap/m5-packaging-plan.md`. Distribution, the dedicated SEO
phase, and all deferred items remain later phases.
