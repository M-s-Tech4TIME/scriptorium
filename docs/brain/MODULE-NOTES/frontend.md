# MODULE-NOTES — frontend (V1 app)

Last updated: 2026-12-19 / Ref: editorial panel feedback batch 2 (0044)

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
    levels 1–6) + image; standalone `Paragraph` (Pilcrow) button beside
    H1–H6-only icon menu; distinct `IconCode`/`IconCodeblock` glyphs;
  - `frontend/src/editor/TreePanel.tsx` + `treeMove.ts` — tree CRUD,
    dnd-kit drag organization, keyboard move mode, optimistic moves, copy;
  - `frontend/src/styles.css` — local Inter faces + `.tiptap` published
    typography parity; back/drag/drop/overlay/keyboard/focus styles;
    `frontend/public/fonts/` — byte-identical theme Inter woff2 + OFL copies;
  - `frontend/src/pages/GrimoirePage.tsx` — editor page, icon-only
    `.back-link`, copy; `HistoryPanel.tsx`, `media.ts`.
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
- Tests (53, 8 files): `src/lib/format.test.ts`, `src/editor/media.test.ts`,
  `src/api/client.test.ts`, `src/editor/TreePanel.test.tsx`,
  `src/editor/treeMove.test.ts`, `src/editor/EditorSurface.test.tsx`,
  `src/editor/typography.test.ts`, `src/pages/GrimoirePage.test.tsx`.
- Editor toolbar/typography (0043 + 0044): inline code = `IconCode`, code
  block = `IconCodeblock`; standalone `Paragraph` (Pilcrow) button with
  `aria-pressed` immediately before the icon-only Radix `DropdownMenu`
  (`aria-label="Heading level"`; Heading 1–6 only; generic `IconHeading` in
  paragraphs; active `Hn` trigger; focus restored on close). Keep heading
  levels `[1,2,3,4,5,6]`. Inter normal/italic + OFL are vendored locally (no
  CDN) and `.tiptap` mirrors published `.sd-article` tokens;
  `typography.test.ts` pins byte-identical font/license copies and CSS
  parity. `src/test/setup.ts` polyfills jsdom Range layout methods for
  ProseMirror focus restore.
- Tree organization (0044): `@dnd-kit/core@6.3.1`, `sortable@10.0.0`,
  `utilities@3.2.2` (MIT); any chapter/folio can contain children; dragged
  node + descendants are blocked; grip handles only when `canEdit`;
  `DragOverlay`; three drop zones per row (before/inside/after) enlarged
  while dragging; root-end drop area; collapsed target auto-expands; custom
  keyboard mode (Space/Enter grab, Up/Down target, Left/Right placement,
  Enter/Space drop, Esc cancel, focus return, live region). Move contract:
  one PATCH with `parent_id` + 1-based `position`, skip no-ops, optimistic
  cache update + rollback/error banner, invalidate `["tree", grimoireId]`,
  disable overlapping moves, selected node unchanged. Pure helpers in
  `treeMove.ts` renumber source and destination siblings.
- Vocabulary (0044): UI says Athenaeum/Grimoire/chapter/folio; tree heading
  `"Contents"`; back link is icon-only `.back-link` (`aria-label`/`title`
  `"Back to athenaeum"`, href `/a/{athenaeum_id}`); copy is kind-aware in
  dialogs/confirmation/loading states. Keep `"Librarian"` wording and
  internal CSS/API/type identifiers unchanged (`book`, `library-*` classes).
- Page aliases (0041): no alias management UI; only `TreePanel.tsx` rename
  slug hint ("Changing this changes the path of this {kind}; old links
  redirect to the new path.") pinned by `TreePanel.test.tsx`.
- Unsaved changes: `useBlocker` guards SPA route changes and
  `beforeunload` guards full-page unloads.
