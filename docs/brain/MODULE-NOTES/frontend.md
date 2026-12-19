# MODULE-NOTES — frontend (V1 app)

Last updated: 2026-12-19 / Ref: editorial panel feedback batch 1 (0043)

- Purpose: React 19.3.1 + TypeScript 7.0.2 + TipTap 3.32.1 WYSIWYG,
  tree/TOC management, publishing controls, and media upload UX.
- Key files:
  - `frontend/src/main.tsx` — lazy `createBrowserRouter` routes;
  - `frontend/src/auth/AuthProvider.tsx` — memory-only access token,
    refresh-cookie bootstrap, `/auth/me`;
  - `frontend/src/api/client.ts` — typed wrapper, single-flight refresh,
    `ApiError`, authenticated media blob fetch;
  - `frontend/src/pages/` — login, dashboard, Athenaeum, grimoire editor;
  - `frontend/src/editor/EditorSurface.tsx` — TipTap starter-kit (heading
    levels 1–6) + image; icon-only Radix text-style menu; distinct
    `IconCode`/`IconCodeblock` glyphs;
  - `frontend/src/styles.css` — local Inter faces + `.tiptap` published
    typography parity; `frontend/public/fonts/` — byte-identical theme
    Inter woff2 + OFL copies;
  - `frontend/src/editor/TreePanel.tsx`, `HistoryPanel.tsx`, `media.ts`.
- Toolchain: Node 26.13.0 LTS / npm 11.20.0, Vite 8.4.4, Vitest 5.0.5,
  ESLint 10.13.0, Prettier 3.9.10, Playwright 1.64.1, Testing Library
  16.3.3, axe-core 4.14.0. Frozen stack 0037 with security-baseline
  fixes (2026-12-18: dompurify 3.5.1, Vite 8.4.4).
- Data/form layer: React Router 8.5.1, TanStack Query 5.105.0, React Hook
  Form 7.91.0, Zod 4.6.7, Radix primitives (latest, exact pins).
- Invariants: strict + `noUncheckedIndexedAccess`; schema `tiptap@1`; no
  `any` without approval; no CDN/remote assets; WCAG AA target; canonical
  media URLs are `/_static/media/{uuid}.{ext}` and saves never send
  `blob:` URLs.
- Gates: `npm run lint`, `format:check`, `typecheck`, `test`, `build`,
  and `npm audit --audit-level=high`; CI runs all six.
- Lint caveat: typescript-eslint 8.72.1 excludes TS 7, so ESLint covers
  JS/config only; `tsc --noEmit` is the type gate.
- Tests (27, 6 files): `src/lib/format.test.ts`, `src/editor/media.test.ts`,
  `src/api/client.test.ts`, `src/editor/TreePanel.test.tsx`,
  `src/editor/EditorSurface.test.tsx`, `src/editor/typography.test.ts`.
- Editor toolbar/typography (0043): inline code = `IconCode`, code block =
  `IconCodeblock`; H1–H3 buttons + native select removed, replaced by an
  icon-only Radix `DropdownMenu` (`aria-label="Text style"`; Pilcrow for
  Paragraph + H1–H6 icons; active state; focus restored on close). Keep
  heading levels `[1,2,3,4,5,6]`. Inter normal/italic + OFL are vendored
  locally (no CDN) and `.tiptap` mirrors published `.sd-article` tokens;
  `typography.test.ts` pins byte-identical font/license copies and CSS
  parity. `src/test/setup.ts` polyfills jsdom Range layout methods for
  ProseMirror focus restore.
- Page aliases (0041): no alias management UI; only `TreePanel.tsx` rename
  hint copy ("Changing this changes the page path; old links redirect to
  the new path.") pinned by `TreePanel.test.tsx`.
- Unsaved changes: `useBlocker` guards SPA route changes and
  `beforeunload` guards full-page unloads.
