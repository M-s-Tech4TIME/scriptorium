# 0052 — Paragraph formatting toolbar and menu corrections

- **Status:** accepted and implemented (decision 0051 remains in force
  except for the toolbar-order clause explicitly superseded below)
- **Decided:** 2026-12-26 (owner approved five paragraph-formatting
  toolbar/menu corrections from editorial-panel review)
- **Scope:** frontend-only corrections to the Special Indent trigger icon
  and active-state styling, the Paragraph formatting toolbar column order,
  the Special Indent menu surface, and all four editor toolbar dropdowns'
  scrolling and outside-click behavior. No schema, conversion, backend,
  database migration, published theme, dependency, Sphinx extension,
  inline style, or CSP change. M5 implementation remains paused under
  decision 0042.

## Context

Decision 0051 introduced the Special Indent quick menu and assembled the
Paragraph formatting toolbar group. Editorial-panel review on 2026-12-26
reported five concrete issues: the Special Indent trigger used a generic
Pilcrow-left icon instead of a first-line-indent glyph, the trigger did
not reliably appear active across selection states, the Increase-indent
and Special Indent controls were in the wrong order, the Special Indent
menu surface did not match the Line and paragraph spacing menu, and
open toolbar dropdowns blocked mouse-wheel/touchpad page scrolling and
did not close cleanly on outside clicks.

This record narrowly supersedes **only** decision 0051's toolbar column
order clause and records the owner-approved visual, icon, and dropdown
interaction requirements. Every other 0051 and 0050 contract remains in
force: dynamic Add/Remove spacing semantics, Special Indent option and
magnitude behavior, Word-style line-spacing modes and CSS rendering,
schema/grid validation and 187 static classes, multi-block alignment,
dialog behavior, preserved default metrics, and the living
owner-governed defaults principle all remain unchanged.

## Owner rulings

### 1. Special Indent icon

- Replace `IconPilcrowLeft` in the Special Indent trigger with a custom
  Tabler-style first-line-indent glyph: three text lines, the first line
  offset right, the remaining lines flush left, plus a small indent
  marker.
- The local inline SVG uses the approved path geometry
  `M4 7h3`, `M9 7h11`, `M4 12h16`, `M4 17h16` on a `0 0 24 24`
  viewBox with `currentColor`, `stroke-width="2"`, round caps/joins,
  `fill="none"`, `aria-hidden="true"`, and class
  `tabler-icon tabler-icon-special-indent`. No icon-font or icon-package
  dependency is added.

### 2. Toolbar column order

- The `Paragraph formatting` toolbar group order is:
  1. `Decrease paragraph indent`
  2. `Increase paragraph indent`
  3. `Special indent` dropdown
  4. `Line and paragraph spacing` dropdown
- The rest of the toolbar order and group placement is unchanged:
  `Heading level` → `Paragraph` → `Admonition` → `Text alignment` →
  `Paragraph formatting`; the standalone `Paragraph formatting` dialog
  button remains removed and the dialog remains reachable through
  `Line Spacing Options…`.

### 3. Special Indent active state

- The Special Indent trigger uses the same active treatment as other
  active controls (`active` class, `--accent-soft` background,
  `--accent-strong` text, `#c7dccf` border) and never appears
  permanently highlighted.
- Active state reflects the actual selection state under 0051's
  uniform-only rule: active when every selected block shares `First
  Line` or shares `Hanging`; inactive for `None`, unset, invalid, or
  mixed selections. Menu radio checked states continue to use the same
  uniform-only selection state.
- A CSS parity regression test pins the Special Indent trigger's active,
  base, hover, and open-state declarations to the Line and paragraph
  spacing trigger and the shared `.tool-button.active` treatment.

### 4. Special Indent menu surface

- The Special Indent dropdown menu uses the same solid surface,
  border, border radius, shadow, padding, and layering treatment as the
  Line and paragraph spacing menu (`background: var(--surface)`,
  `1px solid var(--line)`, `8px`, `var(--shadow-md)`, and the same
  `z-index`/gap/padding declarations), retaining its approved narrower
  `160px` minimum width (vs `240px` for the spacing menu).
- A CSS parity regression test pins these declarations to the spacing
  menu so the two surfaces cannot drift.

### 5. Dropdown scrolling and outside-click behavior

- All four editor toolbar dropdowns (`Heading level`, `Admonition`,
  `Special indent`, and `Line and paragraph spacing`) are non-modal:
  opening one must not lock body scroll, set `pointer-events: none`, or
  prevent mouse-wheel/two-finger touchpad scrolling over the editorial
  page.
- Clicking elsewhere outside an open dropdown closes it while leaving
  the clicked target focused; the outside click is not swallowed.
  `Escape`, selecting a menu item, and re-clicking the open trigger
  continue to close the menu and restore editor focus.
- The dropdowns use Radix `modal={false}` with scoped
  outside-pointer-down and close-auto-focus guards so the focus
  restoration behavior above is preserved without modal scroll
  locking.

## Implementation

- `frontend/src/editor/EditorSurface.tsx`:
  - added local `SpecialIndentIcon` and replaced `IconPilcrowLeft` in
    the Special Indent trigger;
  - reordered the Paragraph formatting group to Decrease → Increase →
    Special Indent → Line and paragraph spacing;
  - set `modal={false}` on all four toolbar dropdown roots and added
    outside-pointer-down tracking plus close-auto-focus guards so
    outside clicks close the menu without stealing focus from the
    clicked target while Escape/item selection/trigger close still
    restore editor focus;
  - kept the Special Indent trigger's existing 0051 uniform-only active
    logic (`activeSpecialIndent && activeSpecialIndent !== "none"`) and
    existing Special Indent menu class names.
- `frontend/src/editor/EditorSurface.test.tsx`:
  - extended the toolbar-order test to assert the custom
    `tabler-icon-special-indent` glyph and absence of
    `tabler-icon-pilcrow-left`, the exact four-button column order, and
    active-class behavior;
  - added a regression test covering all four toolbar dropdowns for no
    body scroll lock / `pointer-events: none` / blocked wheel event,
    outside-click dismissal with clicked-target focus retention, and
    Escape dismissal with editor focus restoration;
  - stabilized async toolbar-menu close races in the test harness by
    waiting for menu removal and editor focus restoration before
    reopening triggers (the deferred FocusScope unmount auto-focus can
    otherwise move focus into the editor and dismiss a newly reopened
    menu); applied to the admonition, special-indent, and spacing menu
    tests after CI exposed the spacing race; no product behavior was
    weakened;
  - stabilized the code-block language keyboard test after post-promotion
    `main` CI exposed the same deferred FocusScope close-auto-focus race
    in the language popover: wait for combobox removal and editor focus
    restoration before reopening the language trigger after selecting
    JavaScript and C++ (test-only; no product behavior change).
- `frontend/src/editor/typography.test.ts`:
  - added a CSS parity regression test pinning Special Indent trigger
    base/hover/open/active declarations to the spacing trigger and
    `.tool-button.active`, and Special Indent menu surface declarations
    to the spacing menu.
- `frontend/src/styles.css` was not modified: source rules for the
  Special Indent active state and shared menu surface already matched
  the approved treatment. The observed mismatch came from stale Vite
  dev-server CSS; restarting the staging dev server served the current
  source rules.

## Verification

- Frontend `npm run format:check`, `npm run lint`, `npm run typecheck`,
  `npm test` (**13 files / 152 tests**), production build, and
  `npm audit --audit-level=high` pass. Audit retains only the two
  pre-existing dev-only moderate `minimatch` advisories; build emits
  only the pre-existing >500 kB chunk advisory.
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Staging browser verification with Vite + mock API after restarting
  the dev server:
  - toolbar order is Decrease paragraph indent → Increase paragraph
    indent → Special indent → Line and paragraph spacing; custom icon
    paths/class present;
  - Special Indent inactive/active/inactive computed styles match the
    spacing/other active controls (inactive surface/border, active
    green treatment, restored inactive after `None`);
  - Special Indent menu and Line/paragraph spacing menu computed
    background, border, radius, and shadow match;
  - no body scroll lock or `pointer-events: none`; mouse-wheel
    scrolling over the editor advanced `.editor-scroll.scrollTop` from
    300 to 550 while Special Indent and spacing menus were open;
  - outside clicks closed each toolbar dropdown and kept the clicked
    target focused; Escape closed the menu and restored editor focus;
    re-clicking the open Special Indent trigger closed it and restored
    editor focus;
  - published preview at port 8010 still loads cleanly with its
    CSSOM rules present; only the pre-existing `/favicon.ico` 404 noise
    was observed.
- No backend, schema, conversion, migration, published-theme,
  dependency, Sphinx-extension, inline-style, or CSP change; existing
  defaults/contracts remain preserved.
- Implementation sequence on `dev`: `f1c2193` (feature) plus
  `db802f6` and `4c56fb3` (test-only async toolbar-menu close race fixes
  after CI exposed the timing race, including focus-restoration waits
  before reopening triggers; no product behavior change). Final
  implementation `4c56fb3`; all three workflows green on `4c56fb3`
  (lint-type-test `51883879959`, security `51883879973`, packaging
  `51883880014`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. Post-promotion `main` CI
  (`51885547699` frontend job `160414758118`) then exposed the deferred
  FocusScope close-auto-focus race in the pre-existing code-block
  language keyboard test; test-only waits added on `dev`, with no product
  behavior change. M5 remains paused under 0042.

## Disclosures and limits

- The reported active-state and menu-background mismatch in the
  staging browser was caused by stale Vite dev-server CSS, not by
  missing source rules; the source `styles.css` already had the shared
  active/menu declarations. This was verified by restarting the dev
  server, and the behavior is now pinned by CSS parity plus component
  active-state tests.
- Outside-click dismissal intentionally keeps focus on the clicked
  outside target rather than restoring editor focus; keyboard Escape,
  menu item selection, and trigger toggling retain editor focus
  restoration. This applies to the four toolbar dropdowns; the
  code-block language picker popover is unchanged.
- The custom Special Indent glyph is a local inline SVG matching the
  approved first-line-indent geometry; no icon package was added.
- All pre-existing paragraph formatting, alignment, admonition,
  code-block, and theme-parity contracts remain unchanged. No default
  metrics were altered; changing them still requires an
  owner-approved decision, docs, tests, and changelog under 0051's
  living-defaults principle.
