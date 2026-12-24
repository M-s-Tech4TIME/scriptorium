# 2026-12-24 — Text indentation, paragraph spacing, and line spacing (0050)

Implements the owner-approved paragraph-formatting batch (decision 0050):
CSS-native relative indentation/spacing/line-height attributes on
paragraphs and headings, Sphinx-native static utility classes, 155
published/editor CSS rules with additive explicit spacing, RST/MyST
round-trips with fail-loud validation, and Word-like toolbar/menu/dialog
controls. No migration, no new dependency, no Sphinx extension, and no CSP
change; M5 remains paused under 0042.

## Decision and docs

- New binding record `docs/decisions/0050-text-indentation-and-spacing.md`
  (owner ruled 2026-12-24). Records schema/ranges, class/encoding contract,
  additive spacing workaround, dialog/rulings, deferred items, and future
  pagination/page-layout/print/PDF vision boundary.
- Updated `docs/vision.md` (capabilities through 0050 plus aspirational
  continuous/paginated page-layout, A4/margins/headers-footers/page-breaks,
  and print/PDF vision), `docs/README.md`,
  `docs/architecture/{overview,data-model,api}.md`,
  `docs/technology/{conversion,sphinx,tiptap,frontend,compatibility-matrix}.md`,
  `docs/roadmap/phases.md`, `docs/onboarding/codebase-map.md`,
  `docs/structure/layout.md`, `docs/security/threat-model.md`,
  `docs/history/PROJECT-HISTORY.md`, and `docs/brain/` (current state,
  handoff, tasks, open questions, module notes, decision index, project
  summary, glossary, and session log). No migration and no `NOTICE` change.

## Backend

- `app/conversion/tiptap.py`: six canonical attrs (`indentStart`,
  `indentEnd`, `textIndent`, `spaceBefore`, `spaceAfter`, `lineHeight`) on
  `paragraph`/`heading` only; `canonical_format_attr` validates finite
  numeric grids/ranges, omits null and zero indentation/text-indent, and
  retains explicit zero spacing and `lineHeight: 1`; 155-entry
  `FORMAT_CLASS_TABLE`; combined class parsing/export helpers and recursive
  `validate_paragraph_format_tree`; wrong node types and invalid/off-grid
  values raise `ConversionError` → HTTP `422`.
- `app/conversion/import_doc.py`: maps combined alignment/formatting
  classes from paragraphs, headings, section/document/subtitle heading
  containers, and line-block paragraphs into canonical attrs; conflicts and
  unknown/malformed classes fail loudly.
- `app/conversion/export_rst.py` / `export_myst.py`: emit one deterministic
  `rst-class` directive per formatted block in order alignment →
  indentStart → indentEnd → textIndent → spaceBefore → spaceAfter →
  lineHeight; recurse-validate raw trees before rendering.
- `app/sphinx/theme/scriptorium/static/scriptorium.css`: 155 scoped rules
  using logical inline margins, `text-indent` (including line-block first
  line), unitless `line-height`, and additive explicit spacing via zeroed
  base margin plus block padding; section-level classes affect only the
  heading child.

## Frontend

- `src/editor/paragraphFormat.ts`: bounded specs/grid validation, class
  table/encoding, recursive canonicalizer (omits null/default indentation
  and preserves invalid/off-grid/wrong-node values for server rejection),
  quick-indent clamping.
- `src/editor/paragraphFormatExtension.ts`: local TipTap extension
  parsing/rendering `.sd-*` formatting classes with set/reset/adjust-indent
  commands over selected paragraphs/headings, preserving nested context.
- `src/editor/paragraphFormatDialog.tsx`: Indentation/Spacing dialog with
  Before text/After text/Special/By, spacing, line presets/custom, mixed
  state, edit-only updates, Reset, atomic OK, Cancel/Escape, inline
  validation, special indent defaults, and focus restore; alignment is not
  duplicated.
- `src/editor/EditorSurface.tsx`: Paragraph formatting toolbar group after
  Text alignment with decrease/increase indent (`±0.5` rem, clamp `0–6`),
  line/paragraph spacing dropdown (`Theme default`, presets, Add Space
  Before Paragraph, Remove Space After Paragraph, `Line Spacing Options…`),
  dialog button, canonicalizer wiring in onUpdate/save, read-only hiding.
- `src/components/ui.tsx`: optional Modal focus callbacks plus ref-capable
  `Input` for dialog focus.
- `src/styles.css`: dialog/menu styles and 155 `.tiptap` formatting
  declarations matching the published theme.

## Tests and verification

- Backend targeted `pytest tests/test_roundtrip.py
  tests/test_theme_build.py tests/test_document_api.py -q -W error`:
  **283 passed, 6 skipped** (DB-gated API tests skip locally and run in
  CI); ruff check/format and mypy strict clean; full local pytest **494
  passed, 66 skipped, 2 failed** (only the two pre-existing local TLS
  redirect config failures from `/etc/scriptorium/config.env`
  `SC_TLS_REDIRECT_HOST=catalystforge`).
- Frontend typecheck, lint, format:check, Vitest **13 files / 136 tests**,
  production build, and `npm audit --audit-level=high` pass (same two
  documented dev-only moderate `minimatch` advisories; no new package).
- `bash scripts/validate-docs.sh` passes. No migration, new dependency,
  Sphinx extension, or CSP change; existing theme defaults preserved when
  new attrs are absent.
- Staging browser verified the real-converter mock and rebuilt Sphinx
  preview: increase paragraph indent set `sd-indent-start-0p5` and a
  0.5rem computed inline margin, the line/paragraph spacing menu showed
  all presets/actions/Options, the Indentation/Spacing dialog opened with
  focus on `Before text`, Hanging defaulted `By` to 0.5 without changing
  `Before text`, invalid `7` set `aria-invalid`/disabled OK, corrected
  `1.5` applied the combined class, generated RST contained the combined
  `.. rst-class::` directive, and the published theme CSS rules parsed
  and loaded (451 CSSOM rules; only pre-existing `/favicon.ico` 404 noise).
- Implementation `25f86b5` pushed to `dev`; all three workflows green on
  `25f86b5` (lint-type-test `51640730535`, security `51640730622`,
  packaging `51640730521`); brain closeout committed and `main`
  fast-forwarded (ff-only) to the final `dev` closeout commit. M5 remains
  paused under 0042.
