# 0053 — Editorial UI feedback corrections

- **Status:** accepted and implemented (decision 0052 remains in force
  except for the Special Indent trigger glyph clause explicitly
  superseded below; decisions 0050/0051 dialog behavior remains in
  force with the presentation refinements recorded here)
- **Decided:** 2026-12-27 (owner approved the editorial UI feedback
  batch: Special Indent icon, Contents-panel scrolling/collapse, and
  Paragraph dialog alignment/spacing)
- **Scope:** frontend-only editorial UI corrections. Replaces the local
  Special Indent glyph with the official `IconMenuDeep` Tabler icon,
  fixes Contents-panel header scrolling, adds published-sidebar-style
  Contents collapse/expand with a floating expand control and persisted
  state, and corrects the Paragraph formatting dialog's width, columns,
  stable hint/error slots, and divider spacing. No schema, backend,
  conversion, database migration, new dependency, published theme,
  Sphinx extension, inline style, or CSP change. M5 implementation
  remains paused under decision 0042.

## Context

Following the editorial-panel toolbar corrections in decision 0052, the
owner reviewed the live editor and reported UI issues: the hand-drawn
Special Indent glyph did not match the editor's Tabler icon language;
scrolling the Contents panel moved its header; the Contents panel could
not be collapsed like the published site's sidebar; and the Paragraph
formatting dialog was cramped, with field labels/messages shifting rows
as validation appeared and inconsistent spacing around the section
divider.

This record narrowly supersedes **only** decision 0052's custom
first-line-indent Special Indent trigger glyph requirement. It adds the
Contents-panel scrolling/collapse behavior and refines the Paragraph
dialog's presentation and messaging. Every other 0052, 0051, 0050, and
0047 contract remains in force: toolbar order, Special Indent active
state and menu surface, non-modal dropdown behavior, paragraph
formatting schema/classes/round-trip semantics, line-spacing modes,
alignment, dialog validation/application/reset/cancel/focus behavior,
and preserved default metrics.

## Owner rulings

### 1. Special Indent trigger icon

- Replace the local inline SVG glyph (`SpecialIndentIcon` /
  `tabler-icon-special-indent`) in the Special Indent trigger with the
  official `IconMenuDeep` component from `@tabler/icons-react` 3.50.0
  at size 18px, marked `aria-hidden="true"`.
- No custom SVG remains. Regression tests assert the official
  `.tabler-icon-menu-deep` class, its paths `M4 6h16`, `M7 12h13`, and
  `M10 18h10`, and the absence of `.tabler-icon-special-indent`.
- The existing toolbar order, active treatment, menu surface, and
  non-modal dropdown behavior from 0052 are unchanged.

### 2. Contents panel: fixed header, scrolling body

- Split the panel into a fixed `.tree-head` and a scrollable
  `.tree-body` inside `.tree-panel` (flex column, hidden overflow on the
  panel):
  - `.tree-head` has padding `0.8rem 1rem 0.55rem` and keeps the
    `Contents` heading, Add top-level action, and collapse control fixed
    while the body scrolls.
  - `.tree-body` has `overflow: auto` and padding
    `0 0.55rem 0.8rem`; it contains the tree, error banner, empty state,
    live region, and root-end drop area.
- Header geometry must not move when the tree body scrolls horizontally
  or vertically.

### 3. Contents panel collapse and expand

- Mirror the published sidebar collapse/expand interaction:
  - A collapse button in the Contents header uses
    `IconLayoutSidebarLeftCollapse` (`aria-label`/`title` `"Collapse the
    contents panel"`, `aria-expanded`, `aria-controls="editor-contents-panel"`).
    The panel `<aside>` carries `id="editor-contents-panel"`.
  - A floating expand button uses `IconLayoutSidebarLeftExpand`
    (`aria-label`/`title` `"Expand the contents panel"`,
    `aria-expanded="false"`, `aria-controls="editor-contents-panel"`). It
    is rendered only while the panel is collapsed.
- The floating expand button is a workspace overlay at the top-left of
  the editor canvas immediately below the formatting toolbar:
  - It lives inside the non-scrolling editor stage/viewport
    (`.editor-viewport`) as a sibling overlay before `.editor-scroll`,
    not inside `.editor-head` and not fixed to the browser viewport; it
    stays stationary while the document scrolls.
  - It is an inset elevated 34×34px button at `0.65rem` from the top and
    left, with the surface background, border, 9px radius, subtle shadow,
    and hover/focus-visible states. Its z-index is below toolbar dropdown
    menus and dialogs.
  - It remains available in loading, empty-editor/no-node, and document
    error states (each wrapped in `.editor-viewport` with an
    `.editor-state` content area).
  - It is hidden while the panel is expanded and at narrow widths
    (≤760px).
- Collapse/expand motion and accessibility:
  - The layout grid column animates to `0` over `0.22s ease`; the
    collapsed panel's right border is removed after collapse and
    `visibility: hidden` is delayed by `0.22s`. Reduced-motion behavior
    is handled by the global `prefers-reduced-motion` rule.
  - Focus moves to the newly visible toggle: collapsing focuses the
    floating expand button after render; expanding focuses the Contents
    collapse button.
  - History drawer behavior remains unchanged (including its existing
    ≤980px fixed-drawer treatment).
- Persistence:
  - Use editor-scoped `localStorage` key
    `scriptorium-editor-panel-open` with values `"open"` / `"closed"`.
  - Initial state is read synchronously (`"closed"` means collapsed);
    reads and writes are wrapped in `try/catch`, failing open to expanded
    when storage is unavailable, and toggling still works ephemerally.
- Narrow layout (≤760px):
  - Preserve the current stacked panel in its expanded state.
  - Hide both collapse and expand controls and ignore a persisted closed
    state for layout (the panel remains visible; the stored value is not
    erased).

### 4. Paragraph formatting dialog

- Widen the dialog to approximately `720px`
  (`min(720px, calc(100vw - 2rem))`), with two equal columns on desktop
  and a single column at `≤720px`.
- Under every field, reserve a fixed hint/message slot
  (`.paragraph-dialog-message`): one line on desktop, two lines at
  narrow widths, with fixed height and hidden overflow so validation
  messages never expand or shift rows. Each label uses an explicit
  `htmlFor` matching the control `id`, and the control's
  `aria-describedby` points to its message slot.
- Normally the slot shows a concise persistent range/step hint; on error
  it shows the exact existing validation message as a red `role="alert"`
  without changing the field or dialog layout:
  - Hints: `0–6 rem · 0.25 steps` (Before text, After text);
    `0.25–4 rem · 0.25 steps` (By);
    `0–4 rem · 0.25 steps · blank = theme` (spacing Before/After);
    `None, first line, or hanging` (Special);
    `Theme default, preset, or custom` (Line spacing);
    `1–3 · 0.05 steps` (At for Multiple);
    `0.25–4 rem · 0.25 steps` (At for At least/Exactly);
    `Available for custom line spacing` (At when disabled).
  - Existing validation messages are unchanged, including
    `Enter a value from 0 to 6 rem in 0.25 rem steps.`,
    `Enter a value from 0.25 to 4 rem in 0.25 rem steps.`,
    `Enter a value from 0 to 4 rem in 0.25 rem steps.`, and
    `Enter a value from 1 to 3 in 0.05 steps.`.
- Between the Indentation and Spacing sections, center the divider with
  equal `1rem` spacing above and below (`margin-top: 1rem;
  padding-top: 1rem; border-top: 1px solid var(--line)`; first section
  `margin-top: 0`).
- Preserve all existing dialog behavior: mixed selection display,
  edit-only application, blank-vs-zero spacing, Special/By defaults, line
  modes and `At` enable/default rules, Reset/OK/Cancel/Escape, inline
  validation disabling OK while errors exist, focus restoration, and
  read-only formatting controls.

### 5. Preserved scope and boundaries

- Frontend-only. No backend, schema, conversion, migration, dependency,
  published-theme, Sphinx-extension, inline-style, or CSP change;
  `@tabler/icons-react` 3.50.0 was already an approved direct pin.
- All previously approved editor, published-theme, tree, history,
  paragraph-formatting, alignment, admonition, code-block, and import
  behavior remains preserved. M5 remains paused under decision 0042.
- No open owner question results from this batch.

## Implementation

- `frontend/src/editor/PanelToggle.tsx` (new): exports
  `CONTENTS_PANEL_ID`, `PanelCollapseButton`, and `PanelExpandButton`
  using the official Tabler sidebar collapse/expand icons and the
  approved accessible labels/ARIA wiring.
- `frontend/src/editor/TreePanel.tsx`: adds `id={CONTENTS_PANEL_ID}` to
  the panel, moves Add/collapse actions into fixed `.tree-head` with
  `.tree-head-actions`, moves tree/errors/empty/live-region/root-drop into
  scrollable `.tree-body`, and accepts `panelCollapsed`,
  `onCollapsePanel`, and `collapseButtonRef`.
- `frontend/src/editor/EditorSurface.tsx`: removes local
  `SpecialIndentIcon`, renders `IconMenuDeep` size 18 in the Special
  Indent trigger, adds optional `floatingPanelControl` prop, and wraps
  the scroll area in `.editor-viewport` with the floating control as a
  sibling overlay before `.editor-scroll`.
- `frontend/src/pages/GrimoirePage.tsx`: adds synchronous persisted
  collapsed state (`scriptorium-editor-panel-open`, fail-open
  `try/catch`), collapse/expand handlers and focus-handoff refs/effect,
  `panel-collapsed` layout class, floating expand control passed to
  `EditorSurface` and all `.editor-viewport` state branches (loading,
  empty, document error with error precedence preserved), and keeps the
  History drawer unchanged.
- `frontend/src/editor/paragraphFormatDialog.tsx`: adds `DialogField`
  with explicit label/control ids, fixed `.paragraph-dialog-message`
  slot, `aria-describedby`, persistent approved hints, exact validation
  messages with `role="alert"` only on error, dynamic `At` hints, and
  `className="paragraph-dialog"` on the modal.
- `frontend/src/components/ui.tsx`: adds optional `className` prop to
  `Modal` (applied after `dialog-content`/`dialog-wide`).
- `frontend/src/styles.css`: fixes panel head/body layout, adds
  collapse grid transition/visibility/border rules, floating expand
  button positioning and states, `.editor-viewport`/`.editor-state`
  wrappers, wider `.paragraph-dialog`, stable message slot heights,
  symmetric section divider spacing, narrow single-column dialog and
  two-line message slot, and ≤760px rules hiding panel toggles while
  keeping the stacked panel visible. Reduced motion continues through
  the existing global rule.
- Tests:
  - `EditorSurface.test.tsx`: floating control overlay placement;
    official `.tabler-icon-menu-deep` glyph/paths and absence of
    `.tabler-icon-special-indent`; dialog stable hint/message slots,
    dynamic `At` hints, exact error text with `role="alert"`, field and
    section structure, and message-slot identity.
  - `TreePanel.test.tsx`: fixed head/scroll body structure, collapse
    button ARIA/icon/callback/state, read-only availability, and
    collapsed `aria-expanded` state.
  - `GrimoirePage.test.tsx`: collapse/expand state, persistence, focus
    handoff, floating control placement, restored closed state, expand
    availability in loading/empty/document-error states, and storage
    failure fail-open/ephemeral toggling.
  - `typography.test.ts`: CSS contract regressions for panel split and
    collapse animation/visibility, floating expand styling/layering and
    focus, ≤760px stacked behavior, and dialog width/columns/message
    slots/divider/narrow rules.

## Verification

- Frontend `npm run format:check`, `npm run lint`, `npm run
  typecheck`, `npm test` (**13 files / 167 tests**), production build,
  and `npm audit --audit-level=high` pass (same two pre-existing
  dev-only moderate `minimatch` advisories; no new package; build emits
  only the pre-existing >500 kB chunk advisory).
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Staging browser verification with Vite + mock API on
  `http://localhost:5173/g/g-align-myst/n/n-myst-align`:
  - Special Indent trigger renders the official
    `.tabler-icon-menu-deep` 18px icon with paths `M4 6h16`,
    `M7 12h13`, `M10 18h10`; no old custom glyph exists.
  - `.tree-head` rect is unchanged while `.tree-body` scrolls
    horizontally and vertically; `.tree-body` has `overflow: auto`.
  - Collapse sets `panel-collapsed`, grid column `0` with `0.22s`
    transition, panel `visibility: hidden` and zero right border after
    the transition, persists `"closed"`, and moves focus to the
    floating expand button; expand restores the 260px column, removes
    the floating control, persists `"open"`, and focuses the collapse
    button.
  - Floating expand button is absolutely positioned in
    `.editor-viewport` before `.editor-scroll` (not in `.editor-head`),
    is 34×34px at 10.4px inset, has the approved surface/border/radius/
    shadow/hover/focus styles, stays fixed relative to the viewport
    while `.editor-scroll` scrolls to 400px, and its z-index 5 sits
    below toolbar dropdowns (z-index 70) and dialogs (z-index 61).
  - Reload preserves persisted closed state immediately; storage
    `"closed"` at 700px still renders the stacked panel visible with
    both toggles `display: none` and a single-column layout.
  - Paragraph dialog renders at 720px with a two-column grid, all eight
    fields, fixed-height hint slots, and symmetric 1rem divider spacing;
    entering invalid `Before text` replaces the hint with the exact
    error and `role="alert"` while dialog and field rects remain
    unchanged, and correcting it restores the hint/removes the alert;
    `At` hints switch correctly across Multiple, Exactly, and disabled
    modes; at 700px the dialog is one column with two-line message
    slots.
  - Console shows only the pre-existing `/favicon.ico` 404 noise.
- No backend, schema, conversion, migration, dependency, published
  theme, Sphinx extension, inline-style, or CSP change; all prior
  approved behavior remains preserved. Implementation `308cf7c` on
  `dev`; all three workflows green on `308cf7c` (lint-type-test
  `52124113801`, security `52124113789`, packaging `52124113779`);
  brain closeout committed and `main` fast-forwarded (ff-only) to the
  final `dev` closeout commit.

## Disclosures and limits

- The floating expand overlay intentionally exists only while the
  Contents panel is collapsed and only above 760px; at narrow widths the
  existing stacked panel remains expanded and both toggles are hidden.
- Panel collapse persistence is browser-local (`localStorage`) and
  editor-scoped to this UI preference; it is not server state and
  fails open to expanded if storage is unavailable.
- The 0052 Special Indent icon ruling is superseded only for the icon
  geometry/package source; the approved toolbar order, active styling,
  menu surface, and non-modal dropdown behavior remain unchanged.
- Validation rules, canonical document schema, static CSS classes,
  RST/MyST conversion, published theme, and default metrics are
  unchanged.
