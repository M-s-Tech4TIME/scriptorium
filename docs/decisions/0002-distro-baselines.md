# 0002 — Distro baselines

Status: accepted | Date: 2026-10-16 | Approver: owner
Context: Rule 5.3 requires verifying against target distros' system libs.
Options: (A) Ubuntu 24.04 LTS + Debian 12 + RHEL 9 + Fedora 41/43-44 + openSUSE Leap 15.6 vs (B) narrower (Ubuntu-only).
Decision: (A). Consequences: Python 3.12 max-common; PG18 via PGDG where needed; CI matrix covers deb+.rpm families.

## Amendment — 2026-12-18 (decision 0042, M5)

The M5 owner ruling Q-M5-G refreshed this baseline after the 2026-12-16
EOL checks (see decision 0042 §"Distro baseline refresh"):

- **Current gate baseline:**
  - Ubuntu 24.04 LTS (`ubuntu:24.04`, `.deb`, PGDG apt `noble`) —
    supported to 2029-05-31
  - Debian 13 trixie (`debian:13`, `.deb`, PGDG apt `trixie`) —
    supported to 2030-06-30 (replaces Debian 12)
  - Rocky Linux 9 (`rockylinux:9`, `.rpm`, PGDG yum EL9) as the
    subscription-free binary-compatible RHEL 9 proxy — RHEL 9 supported
    to 2032-05-31
  - Fedora 45 (`fedora:45`, `.rpm`, PGDG yum Fedora 45) — supported to
    2027-12-08 (replaces Fedora 41/43)
- **Dropped from the original baseline:** openSUSE Leap 15.6 (EOL
  2026-04-30; no PGDG repository), Fedora 41 (EOL 2025-12-15), Fedora
  43 (EOL 2026-12-02), Debian 12 (oldstable, replaced by Debian 13).
- **Unchanged:** Python 3.14.10 and Redis 8.10.2 stay bundled in the
  packages (0037); target hosts need only glibc/libgcc plus the
  PostgreSQL 18 client/tools, with PG18 from PGDG for all four gate
  distros; the clean-install matrix covers the `.deb` and `.rpm`
  families across the four distros above.
- **Other distros:** Ubuntu 26.04 LTS, RHEL 10, openSUSE Leap 16.0/16.1
  and any fifth distro are not part of the approved M5 gate; adding one
  needs a later owner ruling.

Approved by owner 2026-12-18 as part of Q-M5-G; full contract in
`docs/decisions/0042-m5-signed-packages.md`.
