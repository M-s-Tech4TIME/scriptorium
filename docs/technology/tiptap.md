# Technology — TipTap 3.32.1 (+ Vite, ESLint, Vitest)

Last updated: 2026-12-21 / Ref: editorial panel feedback batch 3 (0045)

- Versions (locked): `@tiptap/core` + `starter-kit` + `extension-image`
  **3.32.1**; Vite
  **8.4.4**, ESLint **10.13.0** (flat config), Prettier **3.9.10**,
  Vitest **5.0.5**, jsdom **30.1.3**, MSW **3.0.3**. No new dependency
  was added in 0045.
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
- **Toolbar/menu:** `EditorSurface.tsx` orders the icon-only `Heading
  level` H1–H6 dropdown, standalone `Paragraph` button, then icon-only
  `Admonition` dropdown. Inside a callout the menu reflects the active
  kind, converts in place preserving the body, and offers `Remove
  admonition` (unwrapping the body, including nested/sole callouts).
- **Theme parity:** `.tiptap` callout CSS mirrors the current published
  `scriptorium.css` for all 11 kinds and structure; `typography.test.ts`
  parses both stylesheets and pins the palette, mask icons, spacing,
  title, and link rules.
- Verified: 2026-12-18 (npm/tiptap.dev; lock resolved 2026-12-18); 2026-12-20
  batch 3: ESLint, Prettier check, `tsc --noEmit`, Vitest **9 files / 69
  tests**, production build, and `npm audit --audit-level=high` pass.
