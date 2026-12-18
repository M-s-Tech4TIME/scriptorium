# 2026-12-18 — Page-level path aliases (0041)

Owner-approved decision 0041 implements automatic page-path history for
`latest`/`stable` serving. It amends 0036 B1 (page-path aliases were
deferred there); all other 0036 behavior is preserved. No artifact,
manifest, theme, sourcegen, CSP, or stack change is included.

## Decision and docs

- New binding record `docs/decisions/0041-page-path-aliases.md` and
  approved plan `docs/roadmap/page-aliases-plan.md`.
- Updated architecture overview/data-model/API, threat model, roadmap,
  onboarding codebase map, project history, docs index, glossary,
  brain, and this changelog.
- Approved docs-drift fixes in the same tranche: overview unit count now
  lists the six systemd units (0040), frontend module notes refresh to
  the current toolchain/tests, and missing session logs for 0039/0040
  were added.

## Backend

- New `app/serving/paths.py`: canonical docname helpers matching
  sourcegen (`index` leaf mangles to `index-p`, ancestor slugs stay raw),
  generated book master `{book_slug}/index`, and alias path validation.
- New `app/page_aliases.py`: grimoire row lock, node docname snapshot,
  automatic upsert-on-path-change recording, old-site alias drop for
  cross-Athenaeum moves, and target current-docname resolution.
- New `PageAlias` model and migration `0011pagealiases`: `page_aliases`
  with `athenaeum_id` scope, path check, target node/grimoire XOR check,
  unique `(athenaeum_id, path)`, per-target indexes, and cascading FKs.
- Node PATCH records aliases for the node and moved/re-parented
  descendants; grimoire PATCH records aliases for every node plus the
  master on slug rename, and drops old-site aliases without creating
  target aliases on a cross-Athenaeum move. Failed/no-op edits write
  nothing; deletes cascade.
- Serving (`routers/site.py`): only `latest`/`stable` after auth and
  channel build resolution; real file (and directory redirect) first;
  alias lookup on miss; target must exist in the same resolved artifact;
  relative `308` under the current canonical public slug in the same
  channel with query preserved; public `no-cache` or private
  `private, no-store` + `Vary: Cookie` + `X-Robots-Tag`;
  numbered `/b/{n}/` remains immutable and alias-free.
- Backup/restore: Editorial + Full snapshots include `page_aliases` and
  `counts.page_aliases`; restore accepts the optional additive field,
  validates paths/duplicates/target XOR/existence/count parity, remaps
  target ids, and restores legacy archives without the field as empty.
- CLI `verify` validates every alias path and target ownership; CLI
  export/restore share the core.

## Frontend

- Rename-dialog slug hint copy: “Changing this changes the page path;
  old links redirect to the new path.” No alias management UI.

## Tests and gates

- New `backend/tests/test_page_aliases.py` (path grammar/sourcegen
  parity), `test_page_aliases_live.py` (mutations), and
  `test_page_aliases_serving.py` / `test_page_aliases_backup.py` (live
  serving, backup/restore, CLI verify). Migration expected-table set now
  includes `page_aliases`.
- New `frontend/src/editor/TreePanel.test.tsx` pins the rename hint.
- Local gates with fresh schema + live PG18.6/Redis: backend **253
  passed** (`pytest -W error`), ruff check/format and mypy strict clean;
  frontend typecheck/lint/format check/**20 tests**/production build/
  audit pass; docs validator passes; `pip-audit --strict` clean.
- CI closeout: implementation `4e1bf16`; the first `lint-type-test` run
  failed `ruff format --check` on `alembic/versions/0011_page_aliases.py`,
  fixed in `0a4685f`. All three workflows are green on `0a4685f`
  (lint-type-test `50311900386`, security `50311900387`, packaging
  `50311900376`); `main` is fast-forwarded to the final `dev` closeout
  commit.

## Known limits / next

- Aliases cover `latest`/`stable` only; numbered builds keep their
  build-time paths.
- No page tombstones, manual alias management, or SEO policy.
- M5 signed packages, the dedicated SEO plan, and distribution remain
  later phases.
