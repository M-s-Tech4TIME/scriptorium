# 2026-12-19 — Editorial panel feedback batch 2 (0044)

The owner delivered a second feedback batch during editorial-panel review
while M5 implementation remains paused under decision 0042. This batch
separates Paragraph from the heading dropdown, adds drag-and-drop and
keyboard organization to the contents tree, replaces the back control with
an icon-only link, and enforces Athenaeum/Grimoire/chapter/folio vocabulary
across editorial copy.

## Decision and docs

- New binding record
  `docs/decisions/0044-editorial-feedback-batch-2.md` records the four owner
  feedback rulings, the approved copy, the dnd-kit pins, and the move
  contract.
- Updated `docs/technology/frontend.md`, `docs/structure/layout.md`,
  `docs/onboarding/codebase-map.md`, `docs/roadmap/phases.md`,
  `docs/README.md`, `docs/history/PROJECT-HISTORY.md`, and `docs/brain/`
  (glossary, module notes, decision index, project summary, current state,
  handoff, tasks, open questions, session log). No `NOTICE` change (dnd-kit
  is MIT and not vendored).

## Frontend

- **Toolbar:** `EditorSurface.tsx` adds a standalone icon-only `Paragraph`
  (Pilcrow) button immediately beside the icon-only heading dropdown. The
  button exposes `"Paragraph"` label/title and `aria-pressed`; the dropdown
  is labelled `"Heading level"` and lists only Heading 1–6. In paragraphs the
  trigger shows generic `IconHeading`/`"Heading"`; in headings it shows the
  active `Hn` icon and title; selecting a heading or Paragraph applies the
  level/paragraph and keeps editor focus restoration.
- **Tree drag-and-drop:** added exact pins `@dnd-kit/core@6.3.1`,
  `@dnd-kit/sortable@10.0.0`, and `@dnd-kit/utilities@3.2.2` (MIT) with
  lockfile. `TreePanel.tsx` now supports organizing chapters and folios
  within chapters, folios, subchapters, and subfolios: visible grip handles
  when editing, `DragOverlay`, auto-scroll, three drop zones per row
  (before/inside/after) with enlarged hit areas while dragging, a root-end
  drop area, collapsed-target auto-expand, and subtree/self drop blocking.
  Keyboard move mode supports Space/Enter grab, Up/Down target selection,
  Left/Right placement selection, Enter/Space drop, Escape cancel, focus
  return, and live-region announcements. New `src/editor/treeMove.ts` holds
  pure tree helpers.
- **Move contract:** destination parent and 1-based position are computed
  from destination siblings excluding the dragged subtree; one
  `PATCH /grimoires/{id}/nodes/{nodeId}` sends both `parent_id` and
  `position`; no-op moves are skipped; the tree cache is updated
  optimistically with rollback + error banner on failure and invalidated on
  success; overlapping moves are disabled while pending; selected node ID is
  unchanged.
- **Back control:** the grimoire editor header now shows only a compact
  bordered icon button (`IconArrowLeft`, `.back-link`) linking to
  `/a/{grimoire.athenaeum_id}`, with accessible name/title
  `"Back to athenaeum"`. The old text `"Library"` is gone.
- **Vocabulary/copy:** enforced Athenaeum, Grimoire, chapter, and folio
  wording across login/loading, dashboard, Athenaeum settings/builds/backup,
  editor loading/empty/error/discard states, and tree add/rename/delete
  dialogs; tree heading is `"Contents"`; `"Librarian"` and internal CSS/API/
  type identifiers are preserved. New and edited copy matches decision 0044.

## Tests and gates

- Added `frontend/src/editor/treeMove.test.ts`; expanded
  `TreePanel.test.tsx` with vocabulary, move handles, keyboard move mode,
  no-op skip, subtree protection, auto-expand, optimistic rollback, and
  Escape-cancel coverage; updated `EditorSurface.test.tsx` for the standalone
  Paragraph button and H1–H6 heading-only menu; added
  `frontend/src/pages/GrimoirePage.test.tsx` for the icon back link and
  dynamic loading copy.
- Added backend regression test
  `test_node_patch_combined_reparent_and_position` in
  `backend/tests/test_tree_api.py` (no backend implementation change).
- Frontend `format:check`, `lint`, `typecheck`, Vitest **8 files / 53
  tests**, production build, and `npm audit --audit-level=high` pass. Only
  the two existing moderate `minimatch` advisories via pinned ESLint 10.13.0
  remain; no new high/critical advisory.
- Backend `ruff check`, `ruff format --check`, and
  `mypy --config-file backend/pyproject.toml backend/` pass;
  `pytest tests/test_tree_api.py -q` passed 5 tests against the live review
  environment with a `SECRET_KEY` test value.
- `bash scripts/validate-docs.sh` passes.
- Staging browser verification: vocabulary across dashboard, Athenaeum
  settings/backup, and editor; icon-only back navigation to
  `/a/<athenaeum_id>`; Paragraph button and H1–H6 heading menu states;
  pointer drag reorder/nest/before/after/root-end with overlay, hit zones and
  auto-expand; keyboard move mode with live announcements/drop/cancel/focus
  return; PATCH bodies carried both `parent_id` and `position`; scratch test
  athenaeums were deleted after verification.
- Implementation commit `b95c8fb` pushed to `dev`; all three workflows
  green on `b95c8fb` (lint-type-test `50443638111`, security
  `50443638824`, packaging `50443638184`); brain closeout committed and
  `main` fast-forwarded (ff-only) to the final closeout commit.

## Known limits / next

- No backend API, schema, conversion, migration, published-theme, or
  packaging change; M5 implementation remains paused until the owner
  explicitly resumes it.
- Drag-and-drop is pointer/touch plus the approved explicit keyboard move
  mode; dnd-kit's built-in keyboard sensor is not registered.
- Next: await the owner's next editorial-panel feedback batch.
