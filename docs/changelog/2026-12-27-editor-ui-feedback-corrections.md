# 2026-12-27 — Editorial UI feedback corrections (0053)

Implements the owner-approved editorial UI feedback batch (decision
0053): replaces the local Special Indent glyph with official Tabler
`IconMenuDeep`, fixes Contents-panel header scrolling, adds
published-sidebar-style Contents collapse/expand with a floating expand
control and persisted state, and corrects the Paragraph formatting
dialog's width, columns, stable hint/error slots, and divider spacing.
Decision 0053 narrowly supersedes only 0052's custom Special Indent
trigger glyph clause and acknowledges the 0050/0051 dialog presentation
refinements; all other prior contracts and default metrics remain in
force. Frontend-only; no schema, backend, conversion, migration, new
dependency, published-theme, Sphinx-extension, inline-style, or CSP
change; M5 remains paused under 0042.

## Decision and docs

- New binding record
  `docs/decisions/0053-editor-ui-feedback-corrections.md` (owner
  approved 2026-12-27) records the official Special Indent icon,
  Contents-panel fixed header/scroll body and collapse/expand behavior
  (focus, persistence, narrow layout, overlay placement), Paragraph
  dialog layout/hint/error/divider requirements, and preserved scope.
- Living docs updated in the same commit: `docs/README.md`,
  `docs/vision.md`, `docs/architecture/{overview,api,data-model}.md`,
  `docs/technology/{frontend,tiptap,compatibility-matrix,conversion,sphinx}.md`,
  `docs/security/threat-model.md`, `docs/structure/layout.md`,
  `docs/onboarding/codebase-map.md`, `docs/roadmap/phases.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (current state,
  handoff, tasks, open questions, module notes, decision index, project
  summary, glossary, session log). Historical 0050–0052 records were
  left intact; new 0053 entries were added.

## Frontend

- `frontend/src/editor/PanelToggle.tsx` (new): exports
  `CONTENTS_PANEL_ID` (`editor-contents-panel`) plus
  `PanelCollapseButton` and `PanelExpandButton`, using
  `IconLayoutSidebarLeftCollapse`/`IconLayoutSidebarLeftExpand` with the
  approved labels, `aria-expanded`, `aria-controls`, and refs.
- `frontend/src/editor/EditorSurface.tsx`: removed the local
  `SpecialIndentIcon`; Special Indent trigger now renders official
  `IconMenuDeep` size 18 (`aria-hidden="true"`); added optional
  `floatingPanelControl` prop rendered inside a new `.editor-viewport`
  wrapper as a sibling overlay before `.editor-scroll`.
- `frontend/src/editor/TreePanel.tsx`: panel split into fixed
  `.tree-head` (Contents heading, Add action, collapse control) and
  scrollable `.tree-body` (tree/error/empty/live-region/root drop);
  `<aside>` carries `id="editor-contents-panel"`; added
  `panelCollapsed`, `onCollapsePanel`, `collapseButtonRef` props.
- `frontend/src/pages/GrimoirePage.tsx`: collapse state initialized
  synchronously from `localStorage` key `scriptorium-editor-panel-open`
  (`"closed"` = collapsed) with fail-open `try/catch` reads/writes;
  collapse/expand handlers persist state and hand focus to the newly
  visible toggle via refs/effect; `panel-collapsed` layout class; floating
  expand control supplied only while collapsed; loading, empty, and
  document-error branches wrapped in `.editor-viewport`/`.editor-state`
  with the same floating control (document error checked before
  loading/empty); History drawer behavior untouched.
- `frontend/src/editor/paragraphFormatDialog.tsx`: added `DialogField`
  with explicit `htmlFor`/control `id`, fixed `.paragraph-dialog-message`
  slot, `aria-describedby`, approved concise persistent hints, exact
  existing validation messages with `role="alert"` only on error,
  dynamic `At` hints for Multiple/At least/Exactly/disabled; modal gets
  `className="paragraph-dialog"`.
- `frontend/src/components/ui.tsx`: `Modal` accepts optional
  `className`, applied cleanly after `dialog-content`/`dialog-wide`.
- `frontend/src/styles.css`: panel head/body flex and scroll rules,
  collapse grid transition (`0.22s ease`) with delayed visibility and
  border removal, `panel-toggle`/floating `panel-expand-toggle` styling
  and focus ring, `.editor-viewport`/`.editor-state` wrappers, 720px
  dialog width, message slot fixed heights (one line desktop/two lines
  ≤720px), symmetric 1rem divider spacing, narrow single-column dialog,
  and ≤760px rules keeping stacked panel visible while hiding toggles.
- Tests:
  - `EditorSurface.test.tsx`: floating overlay placement; official
    `.tabler-icon-menu-deep` paths and absence of
    `.tabler-icon-special-indent`; stable dialog slots, dynamic `At`
    hints, exact errors with `role="alert"`, field/section structure and
    slot identity.
  - `TreePanel.test.tsx`: fixed head/scroll body structure, collapse
    ARIA/icon/callback, collapsed `aria-expanded`, read-only
    availability.
  - `GrimoirePage.test.tsx`: collapse/expand persistence/focus/overlay
    placement, persisted closed restore, loading/empty/document-error
    expand availability, storage failure fail-open/ephemeral toggling.
  - `typography.test.ts`: CSS contract regressions for panel
    split/animation/visibility, floating expand styling/z-index/focus,
    ≤760px behavior, and dialog width/columns/slots/divider/narrow rules.

## Tests and verification

- Frontend `npm run format:check`, `npm run lint`, `npm run
  typecheck`, `npm test` (**13 files / 167 tests**), production build,
  and `npm audit --audit-level=high` pass (same two pre-existing
  dev-only moderate `minimatch` advisories; no new package; build emits
  only the pre-existing >500 kB chunk advisory).
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Staging browser verification with Vite + mock API on
  `http://localhost:5173/g/g-align-myst/n/n-myst-align`:
  - official `.tabler-icon-menu-deep` 18px glyph with paths
    `M4 6h16`/`M7 12h13`/`M10 18h10`; old custom glyph absent;
  - `.tree-head` rect remains fixed while `.tree-body` scrolls
    horizontally/vertically (`overflow: auto`);
  - collapse/expand transitions layout column to 0/restores 260px,
    persists `"closed"`/`"open"`, hides/shows floating expand control,
    and focuses the opposite toggle; expand control is an absolute
    34×34px overlay at `0.65rem` inset inside `.editor-viewport` before
    `.editor-scroll`, stationary while document scrolls, z-index 5 below
    toolbar dropdowns (70) and dialogs (61), with approved outer surface,
    border, radius, subtle shadow, hover, and focus-visible styles;
  - reload restores collapsed state immediately; 700px narrow check
    shows stacked visible panel, single column, toggles `display: none`
    even with `"closed"` storage;
  - Paragraph dialog 720px two-column grid with fixed message-slot
    heights and symmetric 1rem divider spacing; invalid value replaces
    hint with exact error and `role="alert"` without moving dialog/field
    rects, correction restores hint; `At` hints switch correctly for
    Multiple/Exactly/disabled; 700px dialog is single column with
    two-line message slots; only pre-existing `/favicon.ico` 404
    console noise.
- Published theme unchanged (no rebuild required). Implementation
  `308cf7c` on `dev`; all three workflows green on `308cf7c`
  (lint-type-test `52124113801`, security `52124113789`, packaging
  `52124113779`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. No schema, backend,
  migration, new dependency, published-theme, Sphinx extension, inline
  style, or CSP change; existing defaults and prior approved behavior
  preserved; M5 remains paused under 0042.
