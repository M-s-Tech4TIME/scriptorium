# 2026-12-31 — List rendering refinements (0055)

Implemented the owner-approved list rendering refinements on top of decision
0054: first-party SVG masks for all 15 bullet styles shared with gallery
previews, uniform bullet optical sizing/alignment and marker-format
mirroring, in-flow ordered-list marker gutters that stay inside the
editorial area and push text right, collapse-equivalent list spacing, and
a unified bordered split-button shell with a visible divider and active
fill. Narrowly supersedes only 0054's bullet glyph rendering, marker
geometry/layout, and split-button styling clauses; all 0054 canonical,
conversion, extension, gallery, and Recent behavior is unchanged.

## Frontend

- `src/styles.css`: 15 first-party `--sd-bullet-mask-*` SVG data-URI
  variables (16×16 viewBox); shared `--sd-list-marker-gap: 0.45em` and
  `--sd-list-marker-size: 0.72em`; masked bullet markers with
  right-anchored gutter geometry and first-line vertical centering;
  depth/automatic/explicit mask selection; vector bullet
  bold/italic/underline mirroring (`drop-shadow`, `skewX(-12deg)`,
  positioned underline bar); masked gallery previews; ordered-list
  two-column grid (`max-content minmax(0, 1fr)`) with spanning
  `subgrid` items, explicit `counter-increment: list-item`, content
  column 2 with `min-width: 0`, `li` zero margin and trailing
  last-child margin reset; unified 30px bordered split-button shell,
  transparent segments joined by a `1px` left divider, active root
  border/background/color.
- `src/editor/ListStyleMenu.tsx`: bullet gallery items render empty
  masked preview spans; split-button root gets `active` when active.
- `src/editor/EditorSurface.lists.test.tsx`: assertions for active split
  root and masked preview DOM.
- `src/editor/typography.test.ts`: CSS contract/parity assertions for
  list margins/padding/li margin, marker gap/size, all 15 unique SVG
  masks shared verbatim editor↔theme, bullet geometry, ordered
  grid/subgrid/counter/content-column rules, trailing margin, marker
  formatting, split-button shell/divider/active rules, and masked
  preview geometry.

## Published theme

- `backend/app/sphinx/theme/scriptorium/static/scriptorium.css`: mirror
  of all bullet mask variables, shared list marker variables, bullet
  geometry, ordered grid/subgrid marker layout, explicit
  counter-increment, spacing/trailing-margin rules, marker-formatting
  rules, and gallery-previews parity under `.sd-article`.
- `backend/tests/test_theme_build.py`: published CSS/build assertions
  for ordered grid/subgrid, marker column, counter increment, trailing
  margin, bullet masks, and marker formatting.

## Verification and scope

- Frontend format:check, lint, typecheck, Vitest **16 files / 203
  tests**, production build, and `npm audit --audit-level=high` exit 0
  (pre-existing moderate dev-only `minimatch` advisories only).
- Backend ruff check/format, mypy (115 files), and pytest `-W error`
  **747 passed, 66 skipped**, only two pre-existing environment TLS
  hostname failures; targeted theme list-style test passes.
- Headless Firefox static-fixture verification: editor and published
  fixtures visually match for all 15 bullet masks, ordered long markers,
  nested mixed lists, marker formatting, gallery previews, and the
  split-button shell. Geckodriver geometry checks confirm ordered
  markers/content stay at/after the 32px inset with no right overflow;
  counter checks confirm plain/`start=98`/`start=0`/nested/multi-paragraph/
  sibling/`ol`-in-`ul` numbering (`reversed` unsupported and out of
  scope); old-vs-new spacing geometry matches the prior collapsed-margin
  layout exactly. Staging-app browser verification remains constrained;
  fixture verification is disclosed.
- Docs validator and `git diff --check` clean.
- Decision `0055`; decision index, README, vision, architecture,
  technology, security/structure/onboarding/roadmap, history, changelog,
  session log, and brain updated. No schema, conversion, database,
  migration, dependency, inline-style, or CSP change; M5 remains paused
  under 0042.
- Implementation `c8f38af` pushed to `dev`; all three workflows green on
  `c8f38af` (lint-type-test `53001867557`, security `53001867432`,
  packaging `53001867437`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.
