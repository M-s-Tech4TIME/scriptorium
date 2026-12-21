# Technology — TipTap 3.32.1 (+ Vite, ESLint, Vitest)

Last updated: 2026-12-21 / Ref: code-block language selection (0046)

- Versions (locked): `@tiptap/core` + `starter-kit` + `extension-image` +
  `extension-code-block` **3.32.1**; Vite
  **8.4.4**, ESLint **10.13.0** (flat config), Prettier **3.9.10**,
  Vitest **5.0.5**, jsdom **30.1.3**, MSW **3.0.3**. Decision 0045 added no
  dependency; decision 0046 promoted the already-installed
  `@tiptap/extension-code-block@3.32.1` to a direct exact pin.
- Why: v3 stable headless editor; custom nodes map to Sphinx directives (M2);
  JSON canonical `tiptap@1` is Yjs-compatible for Phase B (decision 0010).
- Used: `frontend/src/editor/`; extensions allowlisted per directive (Rule 4).
  Starter-kit covers the approved text/structure set; `extension-image` adds
  the V1 image node. Images must use canonical uploaded-media URLs; the
  editor resolves them to authenticated blob URLs for display and maps
  them back before saving.
- **Admonition node (0045):** one custom `admonition` node
  (`{type:"admonition", attrs:{kind,title?}, content:[…]}`) backs the 11
  published callout kinds (`note`, `seealso`, `tip`, `hint`, `important`,
  `attention`, `caution`, `warning`, `danger`, `error`, generic
  `admonition`). Typed kinds omit `title`; the generic kind requires a
  trimmed, single-line, non-empty plain-text title. Empty callouts are
  dropped and headings are rejected anywhere inside a callout; nested
  callouts/lists/quotes/code/images are allowed. `admonitions.ts` holds
  kind metadata, fixed Sphinx titles, defaults, and the canonical JSON
  serializer; `admonitionExtension.ts` supplies the custom node and DOM
  NodeView (static typed/read-only titles; inline auto-focused/selected
  generic title input with empty validation and blur restore).
- **Code-block node (0046):** StarterKit's stock code block is disabled and
  `ScriptoriumCodeBlock` extends `@tiptap/extension-code-block@3.32.1` with a
  custom NodeView. `codeLanguages.ts` owns the approved 41 language ids +
  labels, source aliases, filter/label helpers, source normalization, and
  canonical JSON serializer (omits `null`/empty language without rewriting
  unknown values). The NodeView mirrors the published `.sd-cb` chrome (code
  icon, language button/badge, copy button, non-editable header), opens a
  Radix popover searchable combobox (`Search languages…`, 42 options
  including `Code`, manual selection only, keyboard navigation and focus
  restoration), shows a static badge and copy button in read-only mode, and
  normalizes fence input-rule aliases while preserving unknown tokens for
  fail-loud save. There is no live syntax coloring in the editor.
- **Toolbar/menu:** `EditorSurface.tsx` orders the icon-only `Heading
  level` H1–H6 dropdown, standalone `Paragraph` button, then icon-only
  `Admonition` dropdown. Inside a callout the menu reflects the active
  kind, converts in place preserving the body, and offers `Remove
  admonition` (unwrapping the body, including nested/sole callouts). The
  code-block language picker lives in each code block's header, not the
  main toolbar.
- **Theme parity:** `.tiptap` callout CSS mirrors the current published
  `scriptorium.css` for all 11 kinds and structure, and code-block chrome
  CSS mirrors `.sd-cb`/head/language/icon/copy rules with no editor
  `.sd-syn-` token styling; `typography.test.ts` parses both stylesheets
  and pins the palette, mask icons, spacing, title, link, and code-chrome
  rules.
- Verified: 2026-12-18 (npm/tiptap.dev; lock resolved 2026-12-18); 2026-12-20
  batch 3: ESLint, Prettier check, `tsc --noEmit`, Vitest **9 files / 69
  tests**, production build, and `npm audit --audit-level=high` pass;
  2026-12-21 batch 0046: format:check, lint, typecheck, Vitest **10 files /
  83 tests**, production build, and `npm audit --audit-level=high` pass
  (same two moderate `minimatch` advisories; direct exact pin only).
