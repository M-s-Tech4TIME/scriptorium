# 0043 — Editorial panel feedback batch 1: distinct code icons, icon-only H1–H6 heading menu, Inter/theme typography parity

- **Status:** accepted and implemented (implementation commit `e8773eb`)
- **Decided:** 2026-12-19 (owner feedback delivered during editorial-panel review)
- **Scope:** editorial toolbar controls and `.tiptap` document-content typography.
  M5 implementation remains paused under decision 0042; no backend, conversion,
  database, package, stack, or published-theme change is included.

## Context

The owner is reviewing the already-built editorial panel before resuming M5
implementation (0042) and delivers feedback in successive batches. The first
batch corrected two areas: repeated/mismatched toolbar controls and the
editor's typography, which still used the previous serif reading face and its
own spacing/spelling rather than previewing the published site.

## Owner feedback rulings

1. **Inline code and code blocks use two different but related icons.** The
   toolbar now uses `IconCode` for inline code and `IconCodeblock` for code
   blocks, both from the existing pinned Tabler icons package.
2. **Remove the repetitive heading buttons/functions; keep the heading
   dropdown but show heading icons only.** The H1–H3 toolbar button group
   and the native text `<select>` are removed. Text style is now an
   icon-only Radix `DropdownMenu` trigger showing the current option's
   icon (Pilcrow for Paragraph, H1–H6 for headings) and a menu of icon-only
   radio items with accessible labels/titles, checked state, and focus
   restoration to the editor on close.
3. **Expand headings to all levels Sphinx supports: H1–H6.** StarterKit
   enables heading levels `[1, 2, 3, 4, 5, 6]`; the style picker applies
   Paragraph or any heading level 1–6 and reflects the active level after
   selection. Existing RST/MyST conversion already supports 1–6.
4. **Use Inter for both the editorial panel and the published website so the
   editor previews the published experience.** The same Inter normal/italic
   variable woff2 files and `OFL-Inter.txt` from the published theme are
   vendored byte-identically in `frontend/public/fonts/`; `frontend/src/styles.css`
   declares local `@font-face` rules (weights 100–900, `font-display: swap`)
   and uses the published Inter-first sans stack and monospace stack. No
   remote/CDN font loading is added.
5. **Match the published site's typography: fonts, font weights, overall
   typography, and documentation viewing experience.** `.tiptap` mirrors the
   published `.sd-article` content tokens: 17px/1.65 Inter body ink `#14201a`;
   weight-800 headings with 48px/12px margins, 1.25 line-height, and sizes
   2.1/1.64/1.28/1/0.875/0.875rem (h1 top margin 0); 16px paragraph/list
   bottom margins, 32px list padding, 4px list-item spacing; dark-surface
   blockquotes (`#16251e` background, `#e8efe4` ink, 3px `#2e8b6a` rule,
   2px right radius, 12px/24px padding); inline-code chip `#d8e7dd`/`#2e5c43`
   at 0.85em with 2px/5px padding; dark code blocks `#0f1a15`/`#e8efe4` with
   `#24382f` 1px border, 2px radius, 16px padding, 30rem max height, and
   0.875em/1.55 leading; link colors/underline offset (`#1f6b53`/`#25795b`,
   blockquote `#4fb39a`); and 1px `#cfd8cf` horizontal rules at 32px spacing.

## Implementation

- `frontend/src/editor/EditorSurface.tsx`: distinct `IconCode` and
  `IconCodeblock` toolbar glyphs; Radix `DropdownMenu` icon-only text-style
  control with Paragraph + H1–H6 items and editor focus restore; heading
  levels 1–6.
- `frontend/public/fonts/inter-latin.woff2`,
  `frontend/public/fonts/inter-latin-italic.woff2`,
  `frontend/public/fonts/OFL-Inter.txt`: byte-identical copies of the
  published theme faces/license.
- `frontend/src/styles.css`: local Inter `@font-face` declarations, published
  sans/mono variable stacks, heading-trigger/menu styles with focus styling,
  and `.tiptap` published-typography parity rules.
- `NOTICE`: attribution covers the frontend-vendored Inter copies and license.
- Tests: `frontend/src/editor/EditorSurface.test.tsx` pins distinct code icons,
  icon-only heading menu/items, H1–H6 application, Paragraph return, and
  active trigger icon; `frontend/src/editor/typography.test.ts` pins local font
  faces, byte-identical font/license copies, published stacks/tokens, heading
  scale, and content-element parity. `frontend/src/test/setup.ts` adds jsdom
  `Range` layout polyfills required by ProseMirror focus restoration.

## Verification

- Frontend gates pass: `format:check`, `lint`, `typecheck`, Vitest **6 files /
  27 tests**, production build (fonts copied into `dist/fonts/`), and
  `npm audit --audit-level=high` (the two existing moderate `minimatch`
  advisories via pinned ESLint 10.13.0 remain documented in the security
  baseline; no dependency/lockfile change).
- `bash scripts/validate-docs.sh` passes.
- Staging browser checks: toolbar shows distinct `tabler-icon-code` and
  `tabler-icon-codeblock` glyphs; text-style trigger is icon-only; menu exposes
  Paragraph + H1–H6 icons with empty text; selecting Heading 6 renders an H6
  at Inter 14px/weight 800, updates the trigger to `tabler-icon-h-6`, restores
  editor focus, and Undo returns the document to H1. Inter normal/italic
  requests load from `/fonts/`; the only observed console error not caused by
  staging auth noise is the pre-existing missing `/favicon.ico` 404.
- CI green on `e8773eb`: lint-type-test run `50435326790`, security run
  `50435326783`, packaging run `50435326787`. `dev` was then closed out with
  the brain closeout commit and `main` fast-forwarded (ff-only) to it so both
  branches are byte-identical.

## Disclosures and limits

- Typography parity targets the published document content surface
  (`.sd-article`); the editor shell keeps its existing application chrome and
  toolbar rather than reproducing the published site's sidebar/top bar.
- The vendored Inter subset is latin; non-latin characters fall back to the
  published sans stack.
- No `.tiptap`/TipTap JSON schema, conversion, backend, database, published
  theme, dependency pin, or lockfile change.
- M5 implementation remains paused under decision 0042 until the owner resumes
  it after this review.
