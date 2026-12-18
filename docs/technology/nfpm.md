# Technology — nfpm 2.x (packaging)

- Version: 2.x; the 2026-10-30 validation build used **nfpm 2.48.0**.
  Decision 0042 (M5, 2026-12-18) approved **2.49.2** as the release-pipeline
  target (Rule 5.2); not yet applied — implementation paused pending
  owner editorial-panel review, validate compatibility before committing.
- Why: single YAML → `.deb` + `.rpm`, zero-dep Go binary, CI-friendly (decision 0001/Q2).
  `lintian` + `rpmlint` gates catch non-compliance.
- Used: `packaging/nfpm.yaml` + `systemd/` + `scripts/` (postinst/prerm never touch DB).
- **Bundled runtime contract:** `nfpm.yaml` packages the application code,
  the Python 3.14.10 runtime (`fetch-python.sh`), the app venv from
  `backend/requirements.prod.lock` (`build-app-venv.sh`), the isolated
  `/opt/scriptorium/build-venv`
  (`build-venv.sh`), the Redis 8.10.2 runtime (`build-redis.sh`), the
  `config.env.example`, `redis.conf.example`, and all three systemd units.
  `postinst` seeds both configs only when absent, creates `artifacts/` and
  the Redis data dir, and fails loud if any runtime is missing. The package
  no longer depends on distro Python or Redis packages.
- CI: the `packaging` workflow pins the new scripts, runtime versions,
  checksums, nfpm contents, Redis ordering and compose image. The actual
  signed package build (GitHub Releases only; `.deb`/`.rpm`, detached GPG
  signature over `SHA256SUMS`, `rpmsign` RPM headers, CycloneDX 1.6 SBOMs
  + blocking license gate, GitHub attestations, lintian 2.122.0+deb13u1 /
  rpmlint 2.10.0 error+warning gates, self-built systemd-container
  clean-install matrix on Ubuntu 24.04 LTS/Debian 13/Rocky Linux 9/Fedora
  45, admin guide at `/usr/share/doc/scriptorium/admin/`) is approved in
  decision 0042 + `docs/roadmap/m5-packaging-plan.md`, but **not yet
  implemented** (paused for owner editorial-panel review).
- Verified: 2026-10-30 (goreleaser/nfpm; runtime build scripts exercised
  locally). Exact M5 nfpm pin 2.49.2 approved 0042; apply + matrix entry
  during implementation.
