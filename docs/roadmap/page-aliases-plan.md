# Page-level path aliases — approved plan

Last updated: 2026-12-18 / Ref: decision 0041; implemented and gated

Status: **approved and implemented.** The binding record is
`docs/decisions/0041-page-path-aliases.md`; it amends 0036 B1 (which had
deferred page-level aliases). All other 0035/0036 URL, auth, header, and
numbered-build contracts remain unchanged.

## Goal

Keep links working when editor edits change `latest`/`stable` page paths
— without changing artifacts, numbered URLs, or adding manual alias
management.

## Approved scope

In scope:

- automatic, transactional page-path history for node slug rename,
  node re-parent inside a grimoire, and grimoire slug rename (including
  the generated book master);
- dropping old-site aliases with no target aliases on a cross-Athenaeum
  grimoire move;
- migration `0011pagealiases` with the `page_aliases` table;
- `latest`/`stable` serving fallback with relative `308`, query
  preservation, auth-before-redirect, 0036 public/private headers,
  real-file-first ordering, same-artifact target existence check, and
  flattened chains;
- unchanged immutable numbered `/b/{n}/` builds;
- backup/restore inclusion in Editorial and Full archives (optional
  additive field, legacy-compatible), CLI export/restore/verify support;
- rename-dialog hint copy only;
- tests, docs, and brain updates.

Out of scope (unchanged):

- manual alias create/delete API or management UI;
- page tombstones or path reservations;
- SEO/canonical/robots/sitemap/structured data/social metadata;
- manifest, theme, sourcegen, CSP, or artifact format changes;
- M5 packaging, distribution, stack changes, or unrelated Dependabot PRs.

## Contract summary

| Concern | Behavior |
|---|---|
| Recorded edits | Path-changing owner edits write aliases in the same transaction; no-op/failed edits write nothing. |
| Alias shape | Old canonical docname (≥2 slug segments) → node or grimoire master; unique per Athenaeum; cascades on delete. |
| Links | Live file wins; alias only on miss; target must exist in the same resolved channel artifact; relative `308` under the current canonical public name in the same channel with query preserved. |
| Chains | Resolve the target's current docname at request time so chains flatten to the current path. |
| Auth and cache | Authorize first; private alias responses carry `private, no-store`, `Vary: Cookie`, `X-Robots-Tag: noindex, nofollow`; public alias responses are `no-cache`. |
| Removed/reused paths | No tombstones; deleting nodes/grimoires cascades aliases; freed paths are reusable; a replacement page moving later retargets the alias. |
| Backups/CLI | Editorial + Full include `page_aliases` (count-matched); restore validates and remaps IDs, legacy archives restore empty; CLI verify checks paths and ownership. |
| Numbered builds | Untouched; no aliases, no rewrites, immutable cache. |

## Implementation slices

1. Shared path rules in `backend/app/serving/paths.py` with sourcegen
   parity tests.
2. `PageAlias` model + migration `0011pagealiases`; deletion cascades and
   target XOR check.
3. `backend/app/page_aliases.py` recording/lock/upsert/drop/resolve
   helpers wired into node and grimoire mutations.
4. Serving fallback in `backend/app/routers/site.py` for `latest`/`stable`
   only.
5. Backup snapshot inclusion, restore validation/remapping/legacy
   compatibility, and CLI `verify` alias checks.
6. Rename-dialog hint copy in `frontend/src/editor/TreePanel.tsx` plus
   component test.
7. Docs/brain/changelog and decision record 0041.

## Acceptance tests

- Pure path grammar and sourcegen parity.
- Live mutation history: all recorded edits, subtree moves, master
  aliases, no-ops, failed conflicts, cross-Athenaeum move, delete
  cascades, freed-path retarget.
- Live serving: channels, headers, auth before redirect, query/relative
  location, master URL forms, retired-name composition, numbered
  immutability, stable lag, emptied target, real file precedence,
  cross-Athenaeum drop.
- Backup/round-trip/legacy/tamper matrix and CLI verify.
- Migration upgrade/downgrade/upgrade round-trip with `page_aliases`.
- Frontend rename hint test.
- Full local gates plus CI ×3 green, then ff-only `main`.

## Risks and limits

- Aliases never apply to numbered builds and never rewrite artifacts.
- A target missing from the resolved channel artifact yields `404` for
  that request; it can resolve again if the target returns to the
  artifact.
- Cross-Athenaeum moves intentionally lose old path aliases on both
  sides.
- No SEO/canonical policy is added; deferred to its own phase.
