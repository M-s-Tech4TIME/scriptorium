# 0041 — Page-level path aliases

- **Status:** accepted and implemented
- **Decided:** 2026-12-18 (owner approved the page-level path-alias contract)
- **Amends:** 0036 B1 (page-level path aliases are now implemented; all
  other 0036 rulings are unchanged)
- **Scope:** automatic history and serving of path changes inside an
  Athenaeum's `latest`/`stable` channels. Manual alias management, page
  tombstones, SEO policy, M5 packaging, and distribution remain out of
  scope.

## Why

Before this decision, `latest`/`stable` page paths followed the current
editor tree (0036 B1). Renaming a chapter/folio, re-parenting a node, or
renaming a grimoire silently changed every affected page URL, so old
bookmarks and external links broke even though the content still
existed. Numbered `/b/{n}/` builds already preserved old paths; this
decision adds durable path history for the mutable channels without
changing build artifacts or the URL scheme.

## Owner-approved contract

| Area | Ruling |
|---|---|
| Path changes recorded | Node slug rename, node re-parent within a grimoire (the node and every moved descendant), grimoire slug rename (every node plus the generated book master). A cross-Athenaeum grimoire move drops all old-site aliases for that grimoire and creates none on the target. |
| Recording mechanism | Automatic and transactional only. Path-changing edits write history rows in the same transaction; there is no manual alias create/delete API and no alias UI. |
| Serving channels | Only `latest` and `stable`. Numbered `/b/{n}/` artifacts stay immutable and are never rewritten or alias-redirected. |
| Serving algorithm | Authorize, resolve the channel build, check the real file first. Only when the real file is absent, look up an alias for the requested docname; redirect only if the target page currently exists in that same resolved build artifact. |
| Redirect response | Relative `308` under the current canonical public slug, same channel, preserving the query string and the requested canonical URL form. Chains flatten directly to the target's current path. |
| Headers | Public alias redirects: `Cache-Control: no-cache`. Private alias redirects: `Cache-Control: private, no-store`, `Vary: Cookie`, `X-Robots-Tag: noindex, nofollow`. |
| Authorization | The same access check as normal serving runs before any alias redirect; outsiders receive a uniform `404`. |
| Chains and retired names | Alias targets are resolved to their current path at request time, so repeated renames flatten. Retired public-name `308`s (0036) compose with page-alias redirects as normal hops. |
| Removed pages | No page tombstones. Deleting a node or grimoire cascades aliases through foreign keys. An emptied/unpublished target is not in the build artifact, so its alias returns `404` until the target exists again. |
| Freed paths | Live files always beat aliases. A freed path can be reused by a new page; if that replacement page later moves, the existing alias row is retargeted to the replacement. |
| Backup / restore / move | Editorial and Full archives carry an optional additive `page_aliases` field (with matching count). Restore validates paths, duplicates, target shape/existence, and counts, remaps node/grimoire ids, and accepts legacy archives without the field as an empty alias table. CLI export/restore share the core; read-only `verify` validates every alias path and target ownership. |
| Visibility | No read-only or management UI. The only frontend change is the rename-dialog hint copy explaining that old links redirect. |
| Unchanged | Manifest format, theme, sourcegen, CSP, build artifacts, numbered URLs, and stack pins. |

Out of scope: manual SEO/canonical/robots/sitemap controls, page
tombstones, M5 packaging, distribution, and stack changes.

## Data model (migration `0011pagealiases`)

New table `page_aliases`:

- `id UUID PK` (database default `gen_random_uuid()`);
- `athenaeum_id UUID NOT NULL FK athenaeums(id) ON DELETE CASCADE` —
  aliases are scoped to one site;
- `path TEXT NOT NULL CHECK (path ~ '^[a-z0-9-]+(/[a-z0-9-]+)+$')` —
  canonical docname without `.html`, always at least book + leaf;
- `target_node_id UUID NULL FK nodes(id) ON DELETE CASCADE`;
- `target_grimoire_id UUID NULL FK grimoires(id) ON DELETE CASCADE`;
- check constraint: exactly one of `target_node_id` /
  `target_grimoire_id` is set;
- `UNIQUE (athenaeum_id, path)`;
- `created_at`, `updated_at`.

Indexes cover `athenaeum_id`, `target_node_id`, and
`target_grimoire_id`. Deletion cascades remove aliases; there is no
tombstone state. Existing data is untouched because old paths cannot be
reconstructed from current paths.

### Canonical path rules

`backend/app/serving/paths.py` mirrors the sourcegen docname rules
(decision 0026) exactly:

- a node docname is `{book_slug}/{ancestor slugs...}/{leaf}` where
  **only the leaf slug** `index` is mangled to `index-p`; ancestor slugs
  remain raw (matching `sourcegen._emit_page`);
- every grimoire also has a generated master document at
  `{book_slug}/index`;
- alias paths are docnames with at least two slug segments; no leading
  slash, extension, traversal, uppercase, or empty segment is accepted.

The alias table stores old docnames. The lookup from serving URL path to
docname accepts `.html`, a trailing slash (directory-style), and the
bare top-level master segment; the authoritative build/artifact still
determines whether a real file exists.

### Recording transactions

`backend/app/page_aliases.py` provides `lock_grimoire` (row lock
`FOR UPDATE`), `docnames_for` (shared path rules; rejects cycles and
orphans), `record_path_aliases`, `drop_grimoire_aliases`, and
`resolve_alias_docname`.

- `PATCH /grimoires/{gid}/nodes/{nid}` locks the grimoire, snapshots old
  docnames, applies the edit, and when the path actually changes upserts
  an alias for every node whose old path differs from its new path
  (including descendants of a re-parented node). Title-only, same-slug,
  same-parent no-ops, and failed/conflicting edits write no aliases.
- `PATCH /grimoires/{id}` locks the grimoire. A slug rename records old
  paths for every node plus `{old_book_slug}/index` → the grimoire's
  generated master. A cross-Athenaeum move deletes aliases targeting the
  grimoire or its nodes on the old site and records none on the target.
- `DELETE` of a node or grimoire relies on the foreign-key cascades.
- Upsert is `ON CONFLICT (athenaeum_id, path) DO UPDATE` retargeting the
  existing row; this is how a replacement page moving away takes over a
  freed path's alias.

## Serving semantics

`backend/app/routers/site.py` adds alias fallback only inside
`_serve_channel` for `latest`/`stable`:

1. Resolve current name or retired public name and authorize the current
   Athenaeum (0036 behavior unchanged).
2. Resolve the channel build (must be `ok`, manifest-backed, published).
3. Serve the real artifact file if it exists (directory redirects still
   win before any alias lookup).
4. Otherwise map the requested path to a docname, load the matching
   `page_aliases` row for the Athenaeum, compute the target's **current**
   docname, confirm `safe_file(html_root, f"/{resolved}.html")` exists in
   this build artifact, and return a relative `308` to
   `/a/{athenaeum.public_slug}/{channel}/{resolved}.html`.
5. Query strings are preserved by the shared `_redirect` helper; private
   redirects add the 0036 private headers.

Numbered `/b/{n}/` serving calls `_serve` without session/channel alias
context, so numbered builds are untouched and `immutable` headers are
preserved. Build artifacts and manifests are unchanged; no theme,
sourcegen, or CSP change is required.

## Backup / restore / CLI

- `snapshot.py` includes all `page_aliases` rows for the Athenaeum in
  both Editorial and Full snapshots and adds `counts.page_aliases`.
- `restore.py` accepts `page_aliases` as an optional additive top-level
  key (format remains `scriptorium-backup@1`). Validation happens before
  any database write and rejects: invalid path syntax, duplicate paths,
  missing/ambiguous target shape, unknown node/grimoire targets, and any
  data/count mismatch (including one present without the other).
  Restored rows get fresh alias ids and remapped node/grimoire target
  ids. Archives without the field and count restore with an empty alias
  table and no `page_aliases` count.
- CLI `scriptorium-admin backup export` / `restore` share the same core,
  so aliases move with the site. `verify` validates every alias path and
  confirms each target node/grimoire exists and belongs to the alias's
  Athenaeum.

## Frontend

Only `frontend/src/editor/TreePanel.tsx` changes: the rename dialog slug
hint reads “Changing this changes the page path; old links redirect to
the new path.” A new component regression pins the copy. No alias
management UI is added.

## Verification

- Pure path/sourcegen-parity tests: `backend/tests/test_page_aliases.py`
  (accept/reject path grammar, leaf `index` mangle vs raw ancestors,
  master path, cycle/orphan rejection, order independence).
- API mutation tests: `backend/tests/test_page_aliases_live.py`
  (node/leaf/index rename, no-ops, failed conflict writes nothing,
  re-parent subtree, grimoire slug rename + master, freed-path retarget,
  cross-Athenaeum move drop/no target with sibling aliases preserved,
  delete cascades).
- Live serving tests: `backend/tests/test_page_aliases_serving.py`
  (latest/stable redirects, auth before redirect, private/public 0036
  headers, relative location + query, master URL forms, retired
  public-name composition, numbered immutability, stable artifact lag,
  emptied target 404, real file beats alias, replacement retargeting,
  cross-Athenaeum serving drop).
- Backup/CLI tests: `backend/tests/test_page_aliases_backup.py`
  (Editorial + Full round trips with remapped IDs, legacy archive empty
  restore, tampered archive validation matrix, CLI export/restore,
  `verify` clean and cross-Athenaeum target detection).
- Migration test includes `page_aliases` in the upgrade/head table check
  and the existing downgrade/upgrade round-trip; frontend adds
  `TreePanel.test.tsx`.
- Local fresh-schema run: backend **253 passed** (`pytest -W error`,
  live PG18.6/Redis); ruff check/format and mypy strict clean; frontend
  typecheck/lint/format check/**20 tests**/production build/audit pass;
  docs validator and `pip-audit --strict` pass.
- **CI and closeout:** implementation `4e1bf16`; first CI run failed
  `lint-type-test` on the backend ruff format check for
  `alembic/versions/0011_page_aliases.py`; fixed in `0a4685f`. All three
  workflows are green on `0a4685f` (lint-type-test `50311900386`,
  security `50311900387`, packaging `50311900376`) and `main` is
  fast-forwarded to the final `dev` closeout commit.

## Disclosures and limits

- Aliases apply only to `latest`/`stable`; numbered builds always serve
  their build-time paths (unchanged from 0035/0036).
- An alias whose target is empty/unpublished in the resolved artifact
  returns `404` for that request; if the target later exists in the
  resolved artifact, the same alias works again.
- No page tombstones: once a page or grimoire is deleted its aliases
  cascade away and the freed aliases do not block reuse of paths.
- No canonical/robots/sitemap policy is added; the same content can
  still appear at old (redirecting) and current paths, channels, and
  numbered builds. SEO remains a dedicated later phase.
- Aliases do not survive a cross-Athenaeum move by design; old-site
  links stop working and no target-site aliases are created.
