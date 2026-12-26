# 2026-12-26 — Paragraph formatting toolbar and menu corrections (0052)

Implements the owner-approved corrections from editorial-panel review
(decision 0052): a custom Tabler-style first-line-indent glyph for the
Special Indent trigger, toolbar order `Decrease paragraph indent` →
`Increase paragraph indent` → `Special indent` → `Line and paragraph
spacing`, verified Special Indent active state matching other active
controls, matching Special Indent and Line/paragraph spacing menu
surfaces, and non-modal toolbar dropdowns that keep page scrolling
available and close on outside click while preserving clicked-target
focus. Decision 0052 narrowly supersedes only 0051's toolbar-order clause
and records the visual/dropdown requirements; all other 0051/0050/0047
contracts and default metrics remain in force. No schema, backend,
migration, dependency, published-theme, Sphinx extension, inline style,
or CSP change; M5 remains paused under 0042.

## Decision and docs

- New binding record
  `docs/decisions/0052-paragraph-formatting-toolbar-corrections.md`
  (owner approved 2026-12-26) records the five corrections, the custom
  icon geometry, the exact toolbar order, active-state and menu-surface
  parity with regression tests, and non-modal dropdown/outside-click
  behavior for all four editor toolbar dropdowns.
- Living docs updated in the same commit: `docs/README.md`,
  `docs/vision.md`, `docs/architecture/{overview,api,data-model}.md`,
  `docs/technology/{frontend,tiptap,conversion,sphinx,compatibility-matrix}.md`,
  `docs/security/threat-model.md`, `docs/structure/layout.md`,
  `docs/onboarding/codebase-map.md`, `docs/roadmap/phases.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (current state,
  handoff, tasks, open questions, module notes, decision index, project
  summary, glossary, session log). Historical 0051 records were left
  intact; new 0052 entries were added.

## Frontend

- `frontend/src/editor/EditorSurface.tsx`: replaced `IconPilcrowLeft`
  with local inline `SpecialIndentIcon` (`tabler-icon
  tabler-icon-special-indent`, paths `M4 7h3`, `M9 7h11`, `M4 12h16`,
  `M4 17h16`); reordered Paragraph formatting controls to Decrease
  paragraph indent → Increase paragraph indent → Special indent
  dropdown → Line and paragraph spacing dropdown; set Radix
  `DropdownMenu.Root modal={false}` on all four toolbar dropdowns
  (Heading level, Admonition, Special indent, Line and paragraph
  spacing) with outside-pointer-down tracking and close-auto-focus
  guards. Outside clicks close the menu and leave the clicked target
  focused; Escape, item selection, and trigger toggling still restore
  editor focus. Special Indent active logic stays uniform-only from
  0051 (`First Line`/`Hanging` active; `None`/unset/invalid/mixed
  inactive).
- `frontend/src/editor/EditorSurface.test.tsx`: extended the toolbar
  test for the custom glyph, absence of the old Pilcrow-left icon, exact
  four-button order, and trigger classes; added regression coverage for
  all four toolbar dropdowns checking no scroll lock/pointer-events
  blocking/wheel prevention, outside-click close with clicked-target
  focus retention, and Escape close with editor focus restoration;
  stabilized async toolbar-menu close races in the test harness by
  waiting for menu removal and editor focus restoration before reopening
  triggers (the deferred FocusScope unmount auto-focus can otherwise move
  focus into the editor and dismiss a newly reopened menu), applying the
  wait to warning conversion, special-indent, and spacing menu tests
  after CI exposed the spacing race (no product behavior change);
  stabilized the code-block language keyboard test after post-promotion
  `main` CI exposed the same close-auto-focus race in the language
  popover by waiting for combobox removal and editor focus restoration
  before reopening the trigger after JavaScript/C++ selection (test-only;
  no product behavior change).
- `frontend/src/editor/typography.test.ts`: added CSS parity regression
  coverage for Special Indent trigger base/hover/open/active
  declarations against the spacing trigger and `.tool-button.active`, and
  for Special Indent vs spacing menu surface declarations (background,
  border, radius, shadow, z-index, display, gap, padding) while keeping
  the 160px Special Indent minimum width distinct from 240px.
- `frontend/src/styles.css`: unchanged — source rules already matched
  the approved active state and menu surface; stale Vite dev-server CSS
  caused the observed staging mismatch and was resolved by restarting
  the dev server.

## Tests and verification

- Frontend `npm run format:check`, `npm run lint`, `npm run typecheck`,
  `npm test` (**13 files / 152 tests**), production build, and
  `npm audit --audit-level=high` pass (same two pre-existing dev-only
  moderate `minimatch` advisories; no new package; build emits only the
  pre-existing >500 kB chunk advisory).
- `bash scripts/validate-docs.sh` passes; `git diff --check` clean.
- Staging browser verification with Vite + mock API (after restarting
  the dev server) confirmed on
  `http://localhost:5173/g/g-align-myst/n/n-myst-align`:
  - exact toolbar order and custom Special Indent glyph class/paths;
  - Special Indent inactive/active/inactive computed surface/border/text
    colors matching spacing and other active controls;
  - Special Indent and spacing menu computed background/border/radius/
    shadow parity;
  - no body scroll lock or `pointer-events: none`; wheel scrolling
    advanced `.editor-scroll.scrollTop` 300 → 550 with Special Indent and
    Line and paragraph spacing menus open;
  - outside clicks dismissed each dropdown and kept the clicked target
    focused; Escape dismissed and restored editor focus; re-clicking the
    open Special Indent trigger dismissed and restored editor focus.
- Published preview at `http://localhost:8010/` still loads cleanly with
  its CSSOM rules present; only pre-existing `/favicon.ico` 404 console
  noise. No backend/theme change required a rebuild.
- Implementation sequence on `dev`: `f1c2193` (feature) plus
  `db802f6`/`4c56fb3` (test-only async toolbar-menu close race fixes
  after CI exposed the timing race, including focus-restoration waits
  before reopening triggers) and `de14766` (test-only code-block language
  popover wait fix after post-promotion `main` CI run `51885547699`
  frontend job `160414758118` exposed the same deferred FocusScope
  close-auto-focus race; no product behavior change). Final
  implementation `de14766`; all three workflows green on `de14766`
  (lint-type-test `51886254008`, security `51886253976`, packaging
  `51886254011`); brain closeout committed and `main` fast-forwarded
  (ff-only) to the final `dev` closeout commit. No schema, backend,
  migration, new dependency, published-theme, Sphinx extension, inline
  style, or CSP change; existing theme defaults and prior approved
  behavior preserved; M5 remains paused under 0042.
