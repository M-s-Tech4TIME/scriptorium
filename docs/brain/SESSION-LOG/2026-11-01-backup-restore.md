# Session log — 2026-11-01 — backup/restore (0039)

## Scope

Owner-approved backup/restore phase: rulings A1 (modes), B3 (ZIP +
`.tar.gz`), C1 (on-demand/no retention; Full async), D1 (importer owns;
unmatched identities nulled), E1 (fresh Athenaeum; reclaim free/own-
tombstoned public names, otherwise auto-suffix). Server move/first-run,
page aliases, M5, and SEO stayed later.

## Delivered

- Backend: `app/backup/` (`manifest`, `archive`, `snapshot`, `export`,
  `restore`, `execute`, `tokens`), `app/routers/backups.py`, shared
  `app/serving/names.py`, migration `0010backup` (`public_names.owner_id`
  + `backup_jobs`).
- Editorial export streams a ZIP/`.tar.gz` with `X-Backup-SHA256`/size;
  Full export is a Celery job with a 15-minute single-use HMAC download
  and file deletion after send/expiry.
- Restore validates manifest/inventory/hashes/sizes, paths, rows, FKs,
  and cycles before any write; creates a fresh Athenaeum with fresh UUIDs,
  preserves build numbers/pointers and numbered `/b/{n}/` URLs, rewrites
  media URLs, nulls unmatched identities, reclaims free or same-user-
  tombstoned public names, and stages/cleans files on failure.
- Worker: `app/worker/celery.py` discovery, `include=["app.worker.tasks"]`,
  shared task names; fixed latent production-only defects in app
  resolution, task registration, and celery-mode build dispatch.
- Frontend: `BackupPanel` (Editorial/Full, ZIP/`.tar.gz`, streamed
  download, Full job polling + single-use download, restore upload/result/
  warnings, cache invalidation), shared `authorizedFetch`, `lib/download`.
- Packaging: `SC_BACKUP_DISPATCH`, `SC_BACKUP_ROOT`, commented overrides,
  `postinst` creates `backups/`.
- Docs: decision 0039, architecture/API/data-model/overview/security/
  operations/roadmap/changelog/brain updates, `docs/history/` decision
  ledger entries.

## Gates and fixes

- Local: backend **141 passed, 48 skipped** (`-W error`; live PG18/Redis
  unavailable), ruff/format/mypy clean; frontend typecheck/lint/format/
  **19 Vitest**/build/audit pass; archive tests 23 passed.
- First CI run found a live round-trip build defect: `runner._materialize`
  required a `_static/media/` prefix while content stores canonical
  `/_static/media/...` URLs. Fixed in `55276ff` (strip leading slash while
  keeping traversal/backslash jail) with regression tests.
- Pushed `31ac99d` + `55276ff`; CI ×3 green; `main` fast-forwarded.

## Next

1. Present Q-SM-A…M for server move/first-run provisioning (0040).
2. Then page aliases, M5, the dedicated SEO plan, and distribution.
