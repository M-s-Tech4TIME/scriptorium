# 2026-12-19 — Editorial panel feedback batch 1 (0043)

The owner is reviewing the built editorial panel before resuming M5
implementation (decision 0042). This first feedback batch changes only the
editor toolbar controls and editor document typography; M5 implementation
remains paused.

## Decision and docs

- New binding record
  `docs/decisions/0043-editorial-feedback-batch-1.md` records the five owner
  feedback rulings and the parity contract.
- Updated `NOTICE` (frontend Inter/OFL copies), `docs/technology/frontend.md`,
  `docs/structure/layout.md`, `docs/onboarding/codebase-map.md`,
  `docs/roadmap/phases.md`, `docs/README.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (module notes,
  decision index, project summary, current state, handoff, tasks, session
  log).

## Frontend

- Inline code uses `IconCode`; code blocks use the related but distinct
  `IconCodeblock` glyph.
- Removed the repetitive H1–H3 toolbar button group and native text-style
  `<select>`. Text style is now an icon-only Radix `DropdownMenu` trigger
  showing the current style's icon (Pilcrow for Paragraph, H1–H6 for
  headings) and an icon-only radio menu for Paragraph + H1–H6. Accessible
  labels/titles/checked state are retained and closing the menu restores
  editor focus.
- Enabled heading levels 1–6 in StarterKit (Sphinx's supported range;
  conversion already handles 1–6).
- Vendored byte-identical copies of the published theme's Inter normal and
  italic woff2 subsets plus `OFL-Inter.txt` under `frontend/public/fonts/`
  and declared local `@font-face` rules; updated `--font-sans` and
  `--font-mono` to the published stacks.
- Mirrored the published `.sd-article` typography in `.tiptap`: Inter 17px /
  1.65 body ink, weight-800 heading scale/margins, paragraph/list spacing,
  dark blockquote surface, inline-code chips, bordered dark code blocks with
  max height, link/blockquote-link colors, and horizontal-rule color/spacing.
- New regression tests: `frontend/src/editor/EditorSurface.test.tsx` and
  `frontend/src/editor/typography.test.ts`; `frontend/src/test/setup.ts` adds
  jsdom Range layout polyfills for ProseMirror focus restoration.

## Tests and gates

- Frontend `format:check`, `lint`, `typecheck`, Vitest **6 files / 27 tests**,
  production build (fonts copied to `dist/fonts/`), and
  `npm audit --audit-level=high` pass. The two documented moderate `minimatch`
  advisories via pinned ESLint 10.13.0 remain unchanged; no dependency or
  lockfile change.
- `bash scripts/validate-docs.sh` passes.
- Staging browser verification: distinct code icons, icon-only heading menu
  with Paragraph + H1–H6, Heading 6 application and trigger update, focus
  restore, Undo back to H1, and local Inter normal/italic loading. The only
  non-auth console error observed is the pre-existing missing `/favicon.ico`
  404.
- CI green on implementation commit `e8773eb`: lint-type-test
  `50435326790`, security `50435326783`, packaging `50435326787`. Brain
  closeout was committed on `dev` and `main` was fast-forwarded (ff-only) to
  the final closeout commit so both branches are byte-identical.

## Known limits / next

- Typography parity applies to the published document content surface, not
  the surrounding published shell; the vendored Inter subset is latin only
  with fallback to the published stack.
- No backend, conversion, schema, package, stack, dependency pin, or published
  theme change.
- Staging seeding also noted two pre-existing, out-of-batch observations:
  saving a document whose first heading is H2+ returned HTTP 500, and RST
  builds failed when an image carried a `title` attribute. They are not
  changed in this batch.
- Next: continue the owner's editorial-panel review feedback batches; M5
  implementation remains paused until the owner explicitly resumes it.
