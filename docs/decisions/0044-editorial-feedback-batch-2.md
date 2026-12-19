# 0044 — Editorial panel feedback batch 2: Paragraph control, drag-and-drop organization, back control, editorial vocabulary

- **Status:** accepted and implemented (implementation commit `b95c8fb`)
- **Decided:** 2026-12-19 (owner feedback delivered during editorial-panel review)
- **Scope:** editorial panel toolbar/tree/header interactions and editorial UI
  vocabulary across the frontend. M5 implementation remains paused under
  decision 0042. No backend API, schema, conversion, database, or published
  theme change is included. New frontend dependencies are pinned
  `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`, and
  `@dnd-kit/utilities@3.2.2` (MIT) with lockfile updates; a backend
  regression test covers the existing combined reparent+position PATCH.

## Context

The owner delivered a second batch of editorial-panel review feedback while
M5 remains paused. Batch 1 (0043) added distinct code icons, an icon-only
heading menu, and published typography parity. Batch 2 separates Paragraph
from the heading dropdown, adds direct manipulation for organizing the
contents tree, restyles the back control, and enforces the editorial
vocabulary (Athenaeum, Grimoire, chapters, and folios) across all
user-facing editorial copy.

## Owner feedback rulings

### 1. Paragraph is a standalone toolbar button beside the heading dropdown

- The paragraph control is a separate icon-only `Pilcrow` button labelled and
  titled `"Paragraph"`, placed immediately to the left of the heading
  dropdown in the same toolbar group.
- It shows pressed state (`aria-pressed`) while the cursor is not in a
  heading and clicking it returns the current block to a paragraph.
- The adjacent dropdown is labelled `"Heading level"` and lists only Heading
  1–6 (`menuitemradio` items). Its trigger shows the active heading's `Hn`
  icon and title (`"Heading 1"`…`"Heading 6"`), or a generic `IconHeading`
  with title `"Heading"` when the block is a paragraph.
- Selecting a heading sets that level; closing the menu keeps the existing
  focus restoration to the editor.

### 2. Drag and drop chapters and folios to organize the contents tree

- Users can drag any chapter or folio to reorder or nest it within chapters,
  folios, subchapters, and subfolios. Any chapter or folio can contain
  children; the dragged node and all of its descendants are blocked as drop
  targets client-side, and the backend cycle guard remains authoritative.
- Pointer interaction uses `@dnd-kit/core` with a visible grip handle when
  `canEdit`, a `DragOverlay`, auto-scroll, and three drop zones per row:
  top = before, middle = inside, bottom = after (with enlarged hit areas
  while dragging). A root-end drop area appends to the top level. Dropping
  inside a collapsed target auto-expands it; expansion state is lifted into
  `TreePanel`.
- Keyboard move mode uses the grip handle: Space/Enter grabs the row;
  Up/Down selects a visible target row; Left/Right selects
  before/inside/after; Enter/Space drops; Escape cancels; focus returns to
  the moved row's handle; a polite live region announces the target and
  placement.
- Move contract: compute the destination parent and 1-based insertion
  position from destination siblings excluding the dragged subtree; send one
  `PATCH /grimoires/{id}/nodes/{nodeId}` containing both `parent_id` and
  `position`; skip no-op moves; optimistically update the tree cache and
  roll back with an error banner on failure; invalidate `["tree", grimoireId]`
  on success; disable overlapping moves while pending; leave the selected
  node ID unchanged.

### 3. Back control beside the grimoire title

- Remove the `"Library"` text beside the back arrow near the grimoire title.
- Keep a compact bordered icon-only back link to `/a/{grimoire.athenaeum_id}`
  using `IconArrowLeft`, with accessible name and title
  `"Back to athenaeum"`, hover/focus styling, and no browser-history
  dependence.

### 4. Editorial vocabulary and copy

- Use **Athenaeum** (not library), **Grimoire** (not book), and organize
  pages/folios under chapters (a folio is a single page; a chapter groups
  folios/nodes) throughout editorial UI copy.
- The contents tree heading is `"Contents"`. Keep `"Librarian"` wording,
  internal CSS class names, API identifiers, and type identifiers unchanged.
- No backend API/schema/conversion/published-theme changes; add a backend
  regression test for the combined reparent+position move request.

## Approved copy

- **Shared/auth:** loading `"Opening the athenaeum…"`; login headline
  `"Write the grimoire. Publish the athenaeum."`
- **Dashboard:** `"Athenaeum desk"`; description `"Each athenaeum is one
  published documentation site; grimoires are the documentation sets inside
  it."`; athenaeum wording throughout (new/dialog/empty/loading/errors).
- **Athenaeum page:** `"Athenaeum settings"`, `"Public athenaeum"`,
  breadcrumb `"Athenaeums"`, `"Back to athenaeums"`, `"The grimoires that
  make up this athenaeum."`, `"Add a grimoire, then create its first
  folio."`, slug hint `"Used in chapter and folio paths inside the published
  site."`
- **Editor:** `"Select a chapter or folio"`; empty `"Choose a chapter or
  folio"` / `"Select a chapter or folio in Contents, or add a new one."`;
  loading `"Loading folio…"` / `"Loading chapter…"` with fallback
  `"Loading content…"`; discard message names the selected kind; load error
  `"Could not load this chapter or folio."`; error link `"Back to
  athenaeums"`; read-only placeholder `"This document has no content yet."`
- **Tree:** `"Contents"`; `"Add top-level chapter or folio"`; `"Add chapter or
  folio inside {title}"`; empty `"No chapters or folios yet. Add a chapter or
  folio to start writing."`; New/Rename/Delete/Create wording follows the
  chapter/folio kind; kind hint `"Folios are single pages; chapters group
  them. Either can contain nested chapters or folios."`; slug hint
  `"Changing this changes the path of this {kind}; old links redirect to the
  new path."`; delete confirmation uses chapter/folio (`title="Delete
  {kind}"`, `confirmLabel="Delete {kind}"`, message `Delete “{title}”? A
  {kind} cannot be deleted while it still contains nested nodes or a saved
  document.`).
- **Backup:** `"Could not export the athenaeum."`; intro/restore descriptions
  use athenaeum; `"Open the restored athenaeum"`; `"as a new athenaeum."`

## Implementation

- `frontend/src/editor/EditorSurface.tsx`: standalone `"Paragraph"` button
  beside the H1–H6-only `"Heading level"` menu; generic `IconHeading` trigger
  state in paragraphs.
- `frontend/src/editor/treeMove.ts` + `treeMove.test.ts`: pure tree
  search/subtree/visible-flatten helpers and move computation/application
  (destination siblings exclude the dragged subtree; position is 1-based;
  no-op detection; source and destination siblings renumber consistently).
- `frontend/src/editor/TreePanel.tsx`: dnd-kit pointer/touch sensors, drag
  handles, `DragOverlay`, three-zone row drop targets, root-end drop area,
  collapsed-target auto-expansion, pointer/keyboard move modes, live-region
  announcements, optimistic move mutation with rollback/error banner and
  cache invalidation, and chapter/folio dialog and confirmation copy.
- `frontend/src/pages/GrimoirePage.tsx`: icon-only `.back-link` to the parent
  athenaeum (`aria-label`/`title` `"Back to athenaeum"`), dynamic
  loading/discard/error copy, and back-to-athenaeums error link.
- `frontend/src/pages/{DashboardPage,AthenaeumPage,LoginPage}.tsx`,
  `frontend/src/components/{BackupPanel,RequireAuth}.tsx`,
  `frontend/src/main.tsx`: approved editorial vocabulary and copy.
- `frontend/src/styles.css`: `.back-link` compact button styles, drag handle
  and overlay styles, drop-zone hit areas (rows enlarge to 40px while
  dragging), drop indicators, root-end drop area, keyboard-source styling,
  `.sr-only`, and focus-visible styles.
- `frontend/package.json` + `package-lock.json`: exact dnd-kit pins above
  (MIT; no `NOTICE` change required).
- Tests: `frontend/src/editor/treeMove.test.ts`,
  `frontend/src/editor/TreePanel.test.tsx` (vocabulary, handles, keyboard
  move mode, no-op skip, subtree protection, collapsed-target auto-expand,
  optimistic rollback/error banner, Escape cancel),
  `frontend/src/editor/EditorSurface.test.tsx`,
  `frontend/src/pages/GrimoirePage.test.tsx` (back control, loading copy,
  fallback), and `backend/tests/test_tree_api.py`
  (`test_node_patch_combined_reparent_and_position`).

## Verification

- Frontend gates pass: `format:check`, `lint`, `typecheck`, Vitest **8 files
  / 53 tests**, production build, and `npm audit --audit-level=high` (only
  the two existing moderate `minimatch` advisories via pinned ESLint
  10.13.0 remain; no new high/critical finding).
- Backend: `ruff check` and `ruff format --check` clean on
  `backend/tests/test_tree_api.py`; `mypy --config-file
  backend/pyproject.toml backend/` clean; `pytest tests/test_tree_api.py -q`
  passed 5 tests against the live review environment with a test
  `SECRET_KEY`.
- `bash scripts/validate-docs.sh` passes.
- Staging browser checks: dashboard/athenaeum/settings/backup/editor copy;
  icon-only back link navigates to `/a/<athenaeum_id>`; Paragraph button and
  H1–H6-only heading menu with active/pressed/icon states; pointer drag
  (handle, overlay, before/after/inside zones, root-end area, auto-expand,
  focus return, PATCH with both `parent_id` and `position`, optimistic row
  move); keyboard move mode (Space grab, arrow target/placement selection,
  live-region messages, drop inside, Escape cancel, focus return); two
  scratch athenaeums created for verification were removed afterward.
- Implementation commit `b95c8fb` pushed to `dev`; all three workflows
  are green on `b95c8fb` (lint-type-test `50443638111`, security
  `50443638824`, packaging `50443638184`); brain closeout committed on
  `dev` and `main` fast-forwarded (ff-only) to the final closeout commit.

## Disclosures and limits

- The drag-and-drop interaction is pointer/touch + explicit keyboard mode
  only; dnd-kit's built-in keyboard sensor is not registered because the
  approved three-zone keyboard model is implemented in `TreePanel`.
- No backend API, schema, conversion, migration, published-theme, or
  packaging change; M5 implementation remains paused under 0042.
- Pre-existing moderate `minimatch` advisories remain via pinned ESLint
  10.13.0; no new dependency advisory appeared with the dnd-kit pins.
