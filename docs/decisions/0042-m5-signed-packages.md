# 0042 — M5 signed package pipeline, hardening, and admin guide

- **Status:** accepted — owner approved 2026-12-18; recorded in
  docs-only commit `557d889` (all three CI workflows green on `557d889`:
  lint-type-test `50332503518`, security `50332503382`, packaging
  `50332503484`; `main` fast-forwarded to the final `dev` closeout
  commit); **implementation not started** (paused pending owner review
  of the already-built editorial panel)
- **Decided:** 2026-12-18 (Q-M5-A…M all approved as recommended)
- **Approver:** owner
- **Amends:** 0002 (distro baselines refreshed; original decision text
  preserved in that file)
- **Relates to:** 0001 (Section 8 packaging/repository foundation,
  GitHub Releases first), 0037 (frozen runtime stack; unchanged),
  0040 (first-run/TLS runbooks folded into the admin guide; Q-SM-L),
  0008/0009 (Rule 6 zero-warning policy), 0015 (CI-green after every push)
- **Approved implementation plan:** `docs/roadmap/m5-packaging-plan.md`

## Why

M5 is the packaging and hardening milestone of the approved roadmap
(0011): signed `.deb`/`.rpm` artifacts, SBOM/provenance, lintian/rpmlint
quality gates, a clean install/upgrade/uninstall matrix across four
distributions, and an operator admin guide folding the 0040 first-run,
TLS, and server-move runbooks. The 0001 Section 8 foundation fixed the
packaging shape (monorepo, nfpm, bundled runtimes, FHS paths, explicit
migrate, GPG + SBOM/provenance, GitHub Releases first then a static
APT/YUM repository).

Before this decision:

- `packaging/nfpm.yaml` declared `version: "0.0.0"` and `arch: "amd64"`;
  `backend/pyproject.toml` and `frontend/package.json` were also
  `0.0.0`.
- `.github/workflows/packaging.yml` only checked the packaging contract
  (files, scripts, systemd ordering, runtime pins); it built no packages
  and no release workflow existed.
- Packaging scripts existed for the bundled Python 3.14.10 runtime, the
  app venv (`backend/requirements.prod.lock`), the isolated Sphinx build
  venv (`packaging/build-requirements.lock`), and Redis 8.10.2, plus
  `postinst`/`prerm` and all systemd units. `postinst`/`prerm` never
  migrate the DB or generate certificates (0001/0040).
- The repository is public (`NOTICE`: "publicly visible solely to use
  free CI runners"), making GitHub artifact attestations and public-repo
  arm64 runners available without a paid service.
- The 0002 distro baseline was partly stale as of 2026-12-18:
  - openSUSE Leap 15.6 EOL 2026-04-30;
  - Fedora 41 EOL 2025-12-15 and Fedora 43 EOL 2026-12-02;
  - Ubuntu 24.04 LTS supported to 2029-05-31, Debian 13 to 2030-06-30,
    RHEL 9 to 2032-05-31, Fedora 45 to 2027-12-08 (openSUSE Leap 16.0
    to 2027-10-31, Leap 16.1 to 2028-11-30).
- PostgreSQL 18 packages are available from PGDG apt for Ubuntu 24.04
  (`noble`) and Debian 13 (`trixie`), and from PGDG yum for RHEL 9/10
  and Fedora 44/45. PGDG has no openSUSE repository; openSUSE would rely
  on the openSUSE Build Service PostgreSQL repository.
- Tooling evaluated for M5: nfpm 2.49.2 (current; 2.48.0 was the
  validated build), syft 1.58.0, `cyclonedx-bom`/`cyclonedx-py` 9.0.2,
  `cyclonedx-npm` 7.0.1, `cyclonedx-cli` 0.33.1, rpmlint 2.10.0,
  lintian 2.122.0+deb13u1 (Debian 13 stable; Debian sid 2.144.0 is
  unstable), `actions/attest-build-provenance` v4.2.2,
  `actions/attest-sbom` v4.1.0, `actions/upload-artifact` v7.0.2,
  `actions/download-artifact` v8.0.2.
- M5 was parked until the owner selected packaging/hardening as the next
  tranche and approved these rulings (2026-12-18). No M5 code, workflow,
  package metadata, or dependency pin has been changed by this decision;
  it records the approved contract and plan only.

## Owner rulings (Q-M5-A…M)

| ID | Area | Approved ruling |
|---|---|---|
| Q-M5-A | GPG key custody/algorithm | **A1:** Offline **Ed25519** primary; dedicated signing subkey exported to a secret in a protected GitHub `release` Environment (required reviewer, tag-only deployment rule); primary stays offline for rotation/recovery. |
| Q-M5-B | Versioning/trigger | **B1:** `VERSION` file is the single source of truth, synced to `backend/pyproject.toml` and `frontend/package.json` by a bump script; owner pushes an annotated `vX.Y.Z` tag; workflow verifies tag == `VERSION` and requires protected environment approval; first release `v0.1.0`; manual re-run allowed. |
| Q-M5-C | SBOM tooling/scope | **C1:** `cyclonedx-py` 9.0.2 (prod + build locks) + `cyclonedx-npm` 7.0.1 (frontend lock) + `syft` 1.58.0 on bundled CPython/Redis, merged with `cyclonedx-cli` 0.33.1 into a CycloneDX 1.6 JSON SBOM per package. |
| Q-M5-D | Redis tri-license and license gate | **D1:** Elect **RSALv2** for the bundled unmodified Redis 8.10.2, ship its license + NOTICE attribution; blocking license allowlist: MIT, BSD-2-Clause, BSD-3-Clause, Apache-2.0, ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain, plus an explicit Redis RSALv2 exception; any missing/unlisted license blocks release pending owner ruling. |
| Q-M5-E | Provenance | **E1:** GitHub artifact attestations — `actions/attest-build-provenance` v4.2.2 and `actions/attest-sbom` v4.1.0 via OIDC/SLSA v1 for packages/SBOM/checksums; verified with `gh attestation verify --repo M-s-Tech4TIME/scriptorium`; no long-lived signing key. |
| Q-M5-F | lintian/rpmlint gates | **F1:** Debian 13 `lintian` 2.122.0+deb13u1 on `.deb` and `rpmlint` 2.10.0 on `.rpm`; fail CI on any error **or warning**; info/pedantic logged; unavoidable tags require a justified, expiring allowlist entry enforced by CI/test. |
| Q-M5-G | Distro baseline/matrix | **G1:** Refresh 0002 to **Ubuntu 24.04 LTS, Debian 13, Rocky Linux 9 (RHEL 9 proxy), Fedora 45**; self-built systemd containers from official base images; PostgreSQL 18 from PGDG; amd64; drop EOL openSUSE Leap 15.6 and Fedora 41/43. |
| Q-M5-H | Repository hosting | **H1:** GitHub Releases only in M5 (`.deb`, `.rpm`, signed checksums, SBOM, attestations, verification/install docs); static signed APT/YUM repository deferred per 0001's Releases-first sequence. |
| Q-M5-I | Architectures | **I1:** amd64 only in M5; arm64 documented unsupported/deferred. |
| Q-M5-J | Admin guide | **J1:** `docs/admin/*.md` Markdown chapters as source of truth (overview/requirements, install/upgrade/uninstall, first-run/config, TLS, backup/restore/server move, verification/troubleshooting); packaged into `/usr/share/doc/scriptorium/admin/`; absorb/replace `docs/operations/*` to avoid duplication; no new docs tooling. |
| Q-M5-K | Signing scope | **K1:** Detached GPG signature over `SHA256SUMS` covering every release artifact **plus** `rpmsign --addsign` on RPMs so `rpm --checksig` works; `.deb` origin verified via signed checksums + attestation until apt repository metadata signing lands. No `debsigs`. |
| Q-M5-L | Tool/action pins | **L1:** nfpm 2.49.2, syft 1.58.0, cyclonedx-py 9.0.2, cyclonedx-npm 7.0.1, cyclonedx-cli 0.33.1, rpmlint 2.10.0, lintian 2.122.0+deb13u1, attest actions v4.2.2/v4.1.0, artifact actions v7.0.2/v8.0.2; all actions pinned by full commit SHA; validate compatibility before committing. |
| Q-M5-M | CI matrix timing | **M1:** Full build + SBOM + lint + clean-install ×4 matrix on every push/PR, with caching of runtime/venv layers (mitigating latency). |

## Detailed contract

### Release channel and artifacts (Q-M5-H, Q-M5-K)

- M5 publishes to **GitHub Releases only**. The static signed APT/YUM
  repository (and its apt `InRelease`/`Release.gpg`, `repomd.xml.asc`,
  metadata generation and hosting) remains a later, separately approved
  phase, preserving 0001's Releases-first sequence.
- Release artifacts for an approved tag: the `.deb` package, the `.rpm`
  package, `SHA256SUMS` covering every artifact, its detached armored
  GPG signature `SHA256SUMS.asc`, and the CycloneDX 1.6 JSON SBOMs.
- Each RPM also receives an embedded OpenPGP header signature with
  `rpmsign --addsign` so `rpm --checksig` succeeds after the public key
  is imported.
- `.deb` files are not individually signed: Debian's normal trust path is
  signed repository metadata, which arrives with the deferred static
  repository. Until then a `.deb` is verified through the GPG-signed
  `SHA256SUMS` and the GitHub attestation. `debsigs` is explicitly
  rejected as legacy tooling not honored by apt.

Planned verification recipes (to be documented in the admin guide):

```sh
gpg --verify SHA256SUMS.asc SHA256SUMS
sha256sum -c SHA256SUMS
rpm --checksig scriptorium-*.rpm          # after importing the public key
gh attestation verify <artifact> --repo M-s-Tech4TIME/scriptorium
```

### GPG key custody and algorithm (Q-M5-A, Q-M5-K)

- One project release key: **Ed25519 primary** (kept offline, backed up
  as a root/owner secret, never stored in GitHub) and a dedicated
  **Ed25519 signing subkey**.
- The signing subkey and its passphrase exist in GitHub only as secrets
  in a protected **`release` Environment**. The environment has a
  required reviewer (the owner) and a deployment branch/tag rule that
  permits only `v*` tags.
- Release signing jobs run only after environment approval. The primary
  key is used only offline for subkey rotation/revocation; a rotated
  subkey is a new environment secret and a documented key-rotation
  record.
- The **public key and fingerprint** are published in the repository and
  the admin guide with import/verification instructions. No secret
  material, private key, or passphrase is ever committed, logged, or
  written to brain/docs.
- Verification boundary: GitHub attestations prove the build's
  repository/workflow/SHA under GitHub OIDC; GPG signatures and RPM
  header signatures provide offline artifact verification; the two are
  complementary. Long-lived cosign keys are not introduced.

### Versioning and release trigger (Q-M5-B)

- SemVer pre-1.0; the first release is **`v0.1.0`**.
- A repository-root **`VERSION`** file is the single source of truth
  (e.g. `0.1.0`, no leading `v`). A bump script updates `VERSION`,
  `backend/pyproject.toml`, and `frontend/package.json` together; a
  mismatch fails CI/the release workflow.
- Release trigger: the owner pushes an annotated tag `vX.Y.Z`. The
  workflow verifies the tag matches `VERSION`, builds/tests the same
  commit, and waits for protected `release` Environment approval before
  signing and publishing. Manual re-runs of an existing tag are allowed.
- Nightly releases on every `main` push, tag-only metadata without a
  `VERSION` file, and keeping `0.0.0` artifacts without real releases
  were rejected (inconsistent in-package metadata or deferral of the
  approved M5 release contract).

### SBOM tooling and scope (Q-M5-C)

Three pinned generators feed one merged CycloneDX 1.6 JSON SBOM per
package:

1. `cyclonedx-py` 9.0.2 (`cyclonedx-bom`) from
   `backend/requirements.prod.lock` and
   `packaging/build-requirements.lock` for Python dependencies;
2. `cyclonedx-npm` 7.0.1 from `frontend/package-lock.json` for the
   bundled frontend dependencies;
3. `syft` 1.58.0 on the assembled package payload for the bundled
   CPython runtime, installed venv/wheels, Redis binary/version, and
   other shipped files.

`cyclonedx-cli` 0.33.1 merges the outputs into a per-package CycloneDX
1.6 JSON SBOM attached to the release. Syft-only was rejected because it
under-reports frontend npm components baked into `frontend/dist` and has
weaker license accuracy; lockfile-only was rejected because it omits the
bundled CPython interpreter and Redis binaries. License data from the
SBOM drives the blocking license gate below.

### Redis license and blocking license gate (Q-M5-D)

- The bundled, unmodified Redis 8.10.2 copy is distributed under the
  **RSALv2** election (Redis 8's tri-license offers RSALv2, SSPLv1, or
  AGPLv3). Its license text and attribution must be shipped with the
  package and recorded in `NOTICE`; other required third-party notices
  for bundled components are included as required.
- The release license gate must pass before publication. Allowed license
  identifiers/expressions: **MIT, BSD-2-Clause, BSD-3-Clause, Apache-2.0,
  ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain**, plus the
  explicit **Redis RSALv2** exception for the bundled Redis component.
- A missing license or any component outside this allowlist **fails the
  release** and pauses publication until the owner rules on an addition;
  exceptions need an owner decision record and, where applicable, a
  scoped expiry. Silently waiving or downgrading the gate is not allowed.
- Replacing Redis with a permissive fork (e.g. Valkey), electing
  AGPLv3/SSPLv1, or making SBOM informational-only were rejected under
  this ruling.

### Provenance (Q-M5-E)

- `actions/attest-build-provenance` **v4.2.2** attests build provenance
  for the packages, SBOMs, and checksums; `actions/attest-sbom` **v4.1.0**
  attests the SBOMs. Attestations use GitHub OIDC (`id-token: write`,
  `attestations: write`) and SLSA v1 provenance; no long-lived key is
  stored for provenance.
- Verification is `gh attestation verify <artifact> --repo
  M-s-Tech4TIME/scriptorium`.
- Keyless cosign (3.1.7) and long-lived cosign keys were not approved for
  M5; adding cosign later requires a separate owner decision. Manual
  in-toto JSON was rejected as unverifiable provenance.

### lintian/rpmlint gates (Q-M5-F)

- `.deb` lint runs Debian 13 stable **lintian
  2.122.0+deb13u1**; `.rpm` lint runs **rpmlint 2.10.0**.
- CI fails on **any error or warning** from either tool. Info/pedantic
  tags are logged (visible in CI output) but do not fail the job.
- Any unavoidable tag requires an entry in a scoped allowlist with a
  justification and an expiry date. The allowlist file is checked by an
  automated test/CI step so expired or unjustified entries fail; Rule 6
  also requires owner approval and a decision record for suppressions.
  Fix the root cause instead of suppressing when possible.

### Distro baseline refresh and clean-install matrix (Q-M5-G; amends 0002)

The 0002 baseline is amended to the following four-distro gate:

| Family | Gate distro / CI base | Package | PG18 source | Support/EOL reason |
|---|---|---|---|---|
| Ubuntu | Ubuntu 24.04 LTS (`ubuntu:24.04`) | `.deb` | PGDG apt `noble` | supported to 2029-05-31; large installed base |
| Debian | Debian 13 trixie (`debian:13`) | `.deb` | PGDG apt `trixie` | current stable; supported to 2030-06-30 |
| RHEL-compatible | Rocky Linux 9 (`rockylinux:9`) as RHEL 9 proxy | `.rpm` | PGDG yum EL9 | RHEL 9 supported to 2032-05-31; subscription-free binary-compatible proxy |
| Fedora | Fedora 45 (`fedora:45`) | `.rpm` | PGDG yum Fedora 45 | current Fedora; supported to 2027-12-08 |

- **Dropped:** openSUSE Leap 15.6 (EOL 2026-04-30; no PGDG repo),
  Fedora 41 (EOL 2025-12-15), Fedora 43 (EOL 2026-12-02), and Debian 12
  (replaced by Debian 13). RHEL 9 is verified through Rocky Linux 9; a
  paid RHEL subscription runner is not added. The gate's four distros
  are tested in self-built systemd containers built from the official
  distro base images, with PostgreSQL 18 installed from PGDG.
- **Every push/PR** runs build + SBOM + lint + the clean-install matrix
  (Q-M5-M) with caching; the release tag reuses verified builds. The
  required gate sequence is: clean install (postinst, permissions,
  units) → configure (DB/secret/TLS) → `setup` → `migrate` → `user
  create` → start services and verify HTTPS/health → upgrade to a second
  built version preserving data/config → uninstall with service removal
  and data/database preservation per `prerm` (`Q6`/0001/0040).
- Rejected alternatives: keeping the EOL original list; adding openSUSE
  Leap 16.0 via the openSUSE Build Service PostgreSQL repo (extra cost,
  unverified PG18 path; not PGDG-supported); switching to a latest-only
  four (Ubuntu 26.04 LTS, Debian 13, Rocky 10/RHEL 10, Fedora 45); or
  running the matrix on full VM/QEMU runners instead of self-built
  systemd containers.

### Architecture and repository scope (Q-M5-I, Q-M5-H)

- **amd64 only** in M5. arm64 stays documented unsupported/deferred; free
  public-repo GitHub arm64 runners remain an option for a later owner
  decision, but would double build/lint/matrix work and need arm64
  container/emulation handling.
- GitHub Releases only; no static apt/yum repository, no hosted package
  service (Cloudsmith/PackageCloud rejected as a paid external
  dependency), no nightly release channel.

### Admin guide (Q-M5-J)

- Source of truth: `docs/admin/*.md` chapters — overview/requirements
  (host, PG18, supported distros, ownership), install/upgrade/uninstall
  (including package signature/attestation/SBOM verification), first-run
  and configuration (`/etc/scriptorium/config.env`, `setup`, `migrate`,
  `user create`), TLS lifecycle, backup/restore and server move, and
  verification/troubleshooting.
- The chapters are packaged into `/usr/share/doc/scriptorium/admin/` via
  nfpm. Existing `docs/operations/*` runbooks are absorbed/replaced by
  the guide (kept as pointers only where needed to avoid duplication).
- No Sphinx-built HTML guide and no single 700+-line
  `ADMIN-GUIDE.md` (both rejected); no new documentation tooling is
  introduced. First-run/TLS behavior itself is unchanged from 0040.

### Tool and action pins (Q-M5-L)

These are the approved M5 targets; they are **not yet applied** to
`packaging/nfpm.yaml`, workflows, or scripts (implementation applies them
and validates compatibility before committing):

| Tool/action | Pinned version | Source/use |
|---|---|---|
| nfpm | 2.49.2 | `.deb`/`.rpm` build (bump from validated 2.48.0) |
| syft | 1.58.0 | payload SBOM scan (CPython/venvs/Redis) |
| cyclonedx-py (`cyclonedx-bom`) | 9.0.2 | Python lock SBOMs |
| cyclonedx-npm | 7.0.1 | frontend lock SBOM |
| cyclonedx-cli | 0.33.1 | SBOM merge |
| rpmlint | 2.10.0 | `.rpm` lint |
| lintian | 2.122.0+deb13u1 | `.deb` lint (Debian 13 stable) |
| `actions/attest-build-provenance` | v4.2.2 | SLSA provenance attestation |
| `actions/attest-sbom` | v4.1.0 | SBOM attestation |
| `actions/upload-artifact` | v7.0.2 | CI artifact upload |
| `actions/download-artifact` | v8.0.2 | CI artifact download |
| `actions/checkout` | currently `@v7` | replace mutable tag with full commit SHA during implementation |
| `actions/setup-python` | currently `@v7` | replace mutable tag with full commit SHA during implementation |
| `actions/setup-node` | currently `@v7` | replace mutable tag with full commit SHA during implementation |

All GitHub Actions are pinned by full commit SHA in implementation. If a
pin proves incompatible with the frozen stack or a workflow, stop and
return the conflict to the owner (Rule 4/Rule 5); do not silently
substitute another version. The frozen runtime stack from 0037 (Python,
Node, Sphinx, FastAPI, React, PostgreSQL, Redis, etc.) is unchanged.

### CI behavior (Q-M5-M)

- Every push/PR runs the packaging contract, package build, SBOM merge,
  license gate, lintian/rpmlint gates, and the four-distro
  clean-install/upgrade/uninstall matrix. Caching covers the Python
  runtime, venv layers, and Redis build to contain duration.
- Release tags (`vX.Y.Z`, owner-pushed) additionally run the
  environment-gated signing/publish job, creating the GitHub Release.
- Manual re-runs of an existing release tag are allowed. Every push is
  still subject to Rule 7 (CI-green before stacking work); the M5 closeout
  requires CI ×3 green and an ff-only `main` matching `dev` (0013).

## Rejected alternatives and accepted trade-offs

Recorded so the owner rulings and their rejected options are not lost:

| ID | Rejected options | Why rejected |
|---|---|---|
| Q-M5-A | **A2** RSA 4096 primary; **A3** fully offline manual signing | RSA 4096 is larger/slower and unnecessary for a modern offline-primary + subkey release key; manual offline signing loses CI reproducibility, protected environment review, and attestation pairing (A1 keeps primary offline while the subkey is constrained to approved `v*` tags). |
| Q-M5-B | **B2** git-tag-only metadata; **B3** keep `0.0.0`; **B4** release on every `main` push | Git-tag-only leaves in-package metadata drifting; `0.0.0` produces non-release artifacts; releasing every push removes the owner-gate and creates nightly noise. The accepted trade-off is a manual tag + environment approval before a real release. |
| Q-M5-C | **C2** Syft-only SBOM; **C3** lockfiles-only SBOM | Syft under-reports frontend npm components baked into `frontend/dist` and has weaker license accuracy; lockfiles omit the bundled CPython interpreter and Redis binaries. `cyclonedx-cli` merging adds a step but gives one complete per-package SBOM. |
| Q-M5-D | **D2** elect AGPLv3/SSPLv1 for Redis; **D3** replace Redis (e.g. Valkey); **D4** no blocking license gate | AGPLv3/SSPLv1 carry unwanted copyleft/network obligations; replacing Redis changes the approved bundled runtime (0037/0004 stack); no gate leaves licensing risk invisible. RSALv2 election for unmodified bundled Redis plus a blocking allowlist keeps the stack and makes exceptions explicit. |
| Q-M5-E | **E2** add keyless cosign; **E3** cosign with long-lived keys; **E4** manual in-toto JSON | Keyless cosign adds an unapproved tool; key-based cosign adds long-lived key custody; manual in-toto JSON is unverifiable provenance. GitHub OIDC attestations meet the requirement without new key material. |
| Q-M5-F | **F2** fail on errors only; **F3** fail on every tag including info/pedantic | Errors-only can hide packaging drift warnings; every-tag failure makes info/pedantic noise block legitimate releases. F1 fails on errors + warnings, logs info/pedantic, and constrains unavoidable ignores through justified, owner-approved, expiring allowlist entries. |
| Q-M5-G | **G2** add openSUSE Leap 16.0 via OBS repo; **G3** latest-only Ubuntu 26.04/Rocky 10/Fedora 45; **G4** VM/QEMU runners | OBS adds an unverified PG18 path and cost/dependency (PGDG has no openSUSE repo); latest-only drops widely deployed supported bases; VM runners cost more and are slower than self-built systemd containers from official images. The four-distro gate is refreshed to supported PGDG-backed bases with caching. |
| Q-M5-H | **H2** static signed APT/YUM repo in M5; **H3** hosted package service | Static repo is a later phase per 0001's Releases-first sequence; a hosted service adds a paid external dependency. GitHub Releases is sufficient for M5. |
| Q-M5-I | **I2** amd64+arm64 in M5 | Doubles build/lint/matrix work and requires arm64 container/emulation handling; arm64 stays documented unsupported/deferred for a later owner ruling. |
| Q-M5-J | **J2** Sphinx HTML admin guide; **J3** single `ADMIN-GUIDE.md` | Sphinx HTML introduces new docs/build tooling; a single 700+-line guide is unwieldy and duplicates runbooks. `docs/admin/*.md` chapters absorb/replace `docs/operations/*` and are packaged directly. |
| Q-M5-K | **K2** checksums-only (no GPG signature); **K3** `debsigs` / per-deb signatures | Checksums without a detached signature give no offline origin proof; `debsigs` is legacy tooling not honored by apt and does not match Debian's repository-metadata trust path. Signed `SHA256SUMS` + `rpmsign` headers covers both channels until apt repository signing lands. |
| Q-M5-L | **L2** keep nfpm 2.48.0; **L3** distro-packaged unpinned tools | 2.48.0 is behind current 2.49.2; distro packages drift and break reproducibility. The trade-off is explicit pins + full commit SHA action pinning and a compatibility check during implementation. |
| Q-M5-M | **M2** matrix only on tags + packaging changes; **M3** tags/nightly only | Narrow triggers let packaging regressions reach `main` between releases; tags-only delays feedback. The trade-off is higher CI cost, mitigated by caching runtime/venv/Redis layers. |

## Owner-side prerequisites (required before first signed release)

These are operational setup items the owner must provide; implementation
can write and dry-run the workflows, but a real signed release cannot
publish until they exist:

1. Create a protected GitHub Environment named **`release`** with a
   required reviewer (owner) and a deployment branch/tag rule allowing
   only `v*` tags.
2. Generate the Ed25519 primary + dedicated signing subkey offline;
   back up the primary and revocation material. Store the **signing
   subkey** (armored private key) and its passphrase as secrets in the
   `release` Environment (proposed names: `GPG_SIGNING_KEY`,
   `GPG_SIGNING_PASSPHRASE`; finalize exact names in implementation).
   Never store the primary key or any secret in the repository/brain.
3. Provide/publish the public key and fingerprint in the repository and
   admin guide, and protect `v*` tags (ruleset) so only the owner can
   create/delete release tags.
4. Authenticate local `gh` for verifying attestations and configuring
   environment/secrets (`gh auth login`); currently `gh` is installed
   but not logged in.
5. After release setup, verify the documented recipes (`gpg --verify`,
   `sha256sum -c`, `rpm --checksig`, `gh attestation verify`) against a
   real release.

## Out of scope / explicitly deferred

- Static signed APT/YUM repository (`InRelease`/`Release.gpg`,
  `repomd.xml.asc`, Pages or other hosting) — later phase per 0001;
  apt metadata signing will be added then.
- arm64 packages and arm64 clean-install matrix.
- openSUSE Leap 16.x/16.1, Ubuntu 26.04 LTS, RHEL 10, or other distros
  outside the approved four; adding one requires a later owner ruling.
- cosign keyless/key-based provenance, `debsigs`, per-deb individual
  signing, nightly/snapshot releases.
- Sphinx HTML admin guide or single-file guide.
- Replacing bundled Redis or changing the runtime stack pins.
- Delivery/distribution features (Q-DIST-A…D), per-Athenaeum SEO
  controls (dedicated SEO phase), and any editorial-panel changes.
- Automatic migration at install, reverse proxy/ACME, or changes to
  0039/0040 backup/restore/TLS/ownership contracts.

## Status, pause, and resume

- **Decision status:** accepted and binding (2026-12-18). This commit
  records it and the implementation plan only; no M5 implementation
  files, package metadata, workflows, or pins have changed.
- **Why paused:** the owner wants to inspect and review the
  already-built editorial panel before authorizing M5 implementation.
  The editorial panel was completed in 0038 and extended by later
  phases; per-Athenaeum SEO editorial controls are still a separate
  future SEO phase, not part of M5.
- **Resume:** read `docs/roadmap/m5-packaging-plan.md`, confirm the
  owner-side prerequisites above, then implement the plan workstreams,
  update docs/brain/changelog with the same commit, and close out with
  local gates, CI ×3 green, and ff-only `main`.
