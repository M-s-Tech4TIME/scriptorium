# Session log — 2026-11-04 — server move/first-run + built-in TLS (0040)

## Scope

Owner-approved server move/first-run and built-in TLS phase: Q-SM-A…E and
Q-SM-G…M as recommended, revised Q-SM-F (F-A1…F-L1), and ownership ruling
O1. Binding record: `docs/decisions/0040-server-move-first-run.md`.

## Delivered

- Shared config: `app/config.py` is the one no-shell-evaluation loader for
  `/etc/scriptorium/config.env`; environment wins (including empty);
  malformed lines fail loud; existing env readers migrated.
- CLI: `setup` (read-only preflight), `migrate` (explicit, PG18-gated),
  `user create/list` (TTY prompt or `--password-stdin`, 12–1024 chars,
  Argon2id), `backup export`/`restore` sharing the 0039 core, read-only
  `verify`, and full `tls` lifecycle; CLI restricted to root or
  `scriptorium`.
- Move restore: strict public names (live name or another owner's
  tombstone fails before writes); API restore keeps 0039 auto-suffix;
  `--force` bypasses only the non-empty target guard.
- TLS: `app/tls/{state,crypto,manager,worker,redirect,middleware}.py` —
  local ECDSA P-384 CA + P-256 leaves, hardened ECDHE+AEAD TLS 1.2/1.3,
  `TlsUvicornWorker`, native HTTPS 443 + HTTP→HTTPS `308`, daily renewal
  timer, import validation/rollback, 5-version history/prune, HSTS off by
  default; CA key `root:root 0600`.
- Packaging: new redirect and TLS-renew units/timer, sandboxed read-only
  code/config, ownership `scriptorium:scriptorium` with the three O1
  exceptions, TLS config keys, `postinst` creates user/dirs/seeds config
  and enables renewal timer (never migrates or issues certs).
- Dependencies: `cryptography==50.0.2`, `uvicorn-worker==0.4.0`; regenerated
  app locks; local mypy stub for `uvicorn_worker`.
- Docs: decision 0040, approved plan, `operations/tls.md`,
  `operations/server-move.md`, rewritten `operations/install.md`,
  architecture/threat/compatibility/onboarding/structure/roadmap/changelog,
  and new `docs/history/` (project history + environment-migration.
- Tests: `test_config.py`, `test_tls.py`, `test_tls_redirect.py`,
  `test_cli.py`, TLS packaging assertions.

## Gates and fixes

- Local: backend **169 passed, 51 skipped** (`-W error`; live PG18/Redis
  unavailable), ruff/format/mypy clean; packaging 12 passed; frontend
  typecheck/lint/format/**19 Vitest**/build/audit pass; docs validator
  passes; `pip-audit --strict` clean.
- First local full-suite run found a config test bypassed by `test_auth_api`
  setting dummy `SECRET_KEY`; switched to `load_config()`.
- First CI run found a second isolation defect: live CLI tests mutated
  `os.environ` directly and CI's ambient `DATABASE_URL` leaked into config
  tests. Fixed in `09850d6` with `monkeypatch.setenv` and explicit clearing
  in config tests.
- Implementation `f7f6d06`; fix `09850d6`; CI ×3 green; `main`
  fast-forwarded to the final `dev` closeout commit.

## Next

1. Record and implement owner-approved decision 0041 (page-level path
   aliases).
2. Then M5 signed package pipeline, dedicated SEO plan/rulings, and
   distribution (Q-DIST-A…D).
