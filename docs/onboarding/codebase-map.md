# Codebase map — "Where is X? Where do I change Y?"

Last updated: 2027-01-01 / Ref: list marker layout (0056)

| Want | Edit |
|---|---|
| TipTap schema / nodes | `frontend/src/editor/EditorSurface.tsx`, `backend/app/conversion/tiptap.py` |
| Editor toolbar / typography parity | `frontend/src/editor/EditorSurface.tsx`, `frontend/src/styles.css`, `frontend/public/fonts/` (0043–0045, 0047) |
| Admonitions/callouts | `frontend/src/editor/{admonitions,admonitionExtension}.ts`, `frontend/src/editor/EditorSurface.tsx`, `backend/app/conversion/{tiptap,import_doc,export_rst,export_myst}.py` (0045) |
| Code-block languages/picker/chrome | `frontend/src/editor/{codeLanguages.ts,codeBlockExtension.tsx}`, `frontend/src/editor/EditorSurface.tsx`, `frontend/src/styles.css`; `backend/app/conversion/languages.py`; theme labels `backend/app/sphinx/theme/scriptorium/static/scriptorium.js` (0046) |
| Live code-block highlighting | `backend/app/highlighting.py`, `backend/app/routers/highlight.py`, `backend/tests/test_highlighting.py`; `frontend/src/editor/codeHighlight.ts`, `frontend/src/editor/codeBlockExtension.tsx`, `frontend/src/api/{client,types}.ts`, `frontend/src/styles.css`, `frontend/src/editor/{codeHighlight,typography}.test.tsx` (0049) |
| Text alignment/classes | `frontend/src/editor/{textAlign.ts,textAlignExtension.ts}`, `frontend/src/editor/EditorSurface.tsx`, `frontend/src/styles.css`; `backend/app/conversion/{tiptap,import_doc,export_rst,export_myst}.py`; published theme `backend/app/sphinx/theme/scriptorium/static/scriptorium.css` (0047) |
| Paragraph indentation/spacing/line-height | `frontend/src/editor/{paragraphFormat.ts,paragraphFormatExtension.ts,paragraphFormatDialog.tsx,selectedBlocks.ts,EditorSurface.tsx}`, `frontend/src/components/ui.tsx`, `frontend/src/editor/{typography,paragraphFormat,EditorSurface}.test.*`, `frontend/src/styles.css`; `backend/app/conversion/{tiptap,import_doc,export_rst,export_myst}.py`; published theme `backend/app/sphinx/theme/scriptorium/static/scriptorium.css` (0050/0051; toolbar/menu corrections 0052 and Paragraph dialog presentation 0053 are editor-side only) |
| List styles (bullets/numbering/depth/markers) | `frontend/src/editor/{listStyles.ts,listStyleExtension.ts,ListStyleMenu.tsx,EditorSurface.tsx}`, `frontend/src/styles.css`; `backend/app/conversion/{tiptap,import_doc,export_rst,export_myst}.py`; `backend/app/sphinx/theme/scriptorium/lists.py` (staged as `scriptorium_lists.py`); published theme `static/scriptorium.css`; `backend/tests/test_list_styles.py` and `backend/tests/test_theme_build.py` (0054); list rendering refinements (0055) live in both stylesheets, `ListStyleMenu.tsx` (masked previews/active shell), `typography.test.ts`, and `EditorSurface.lists.test.tsx`; list marker layout (0056) lives in both stylesheets, `typography.test.ts`, and `test_theme_build.py` |
| RST/MyST export + round-trip | `backend/app/conversion/` + `backend/tests/test_roundtrip*` (M2, high coverage) |
| TOC/tree API + UI | `backend/app/routers/nodes.py`, `frontend/src/editor/TreePanel.tsx` + `treeMove.ts` (M3; DnD/keyboard organization 0044; fixed header, scrollable body, and Contents-panel collapse/expand with `PanelToggle.tsx` and persisted `GrimoirePage.tsx` state 0053) |
| `conf.py`/`toctree` generation | `backend/app/sphinx/sourcegen.py` (generated only, never hand-edit output) |
| Build worker + sandbox | `backend/app/worker/` + `backend/app/sphinx/runner.py` + `packaging/systemd/*` (M4) |
| Published theme | `backend/app/sphinx/theme/scriptorium/` — Scriptorium own theme, engine inherited (0027) |
| API endpoint | `backend/app/routers/` + tests; Pydantic request models live beside their routers |
| Publications / serving | `backend/app/routers/publications.py`, `backend/app/routers/site.py`, `backend/app/serving/` (0035) |
| Media uploads / references / build copying | `backend/app/routers/media.py`, `backend/app/media.py`, `frontend/src/editor/media.ts`, migration `0009_media_assets.py` (0038) |
| Document history / restore | `backend/app/routers/documents.py`, `frontend/src/editor/HistoryPanel.tsx` (0024/0038) |
| Public-name registry / aliases / tombstones | `backend/app/models.py` (`PublicName`), `backend/app/routers/athenaeums.py`, migration `0008_url_durability.py` (0036) |
| Page-level path aliases | `backend/app/page_aliases.py`, `backend/app/serving/paths.py`, `backend/app/models.py` (`PageAlias`), `backend/app/routers/{nodes,grimoires,site}.py`, migration `0011_page_aliases.py` (0041) |
| CLI first-run / move / verify | `backend/app/cli.py` + `backend/app/backup/` + `backend/app/config.py` (0040) |
| Built-in TLS | `backend/app/tls/` (`state`, `crypto`, `manager`, `worker`, `redirect`, `middleware`) + `packaging/systemd/scriptorium-{web,redirect,tls-renew}.*` (0040) |
| Shared config loader | `backend/app/config.py` (no shell evaluation; env wins) |
| DB schema change | `backend/alembic/versions/` + `docs/technology/` + changelog, same commit |
| Packaging/layout | `packaging/nfpm.yaml`, `packaging/systemd/*` (Q1–Q9, FHS) |
| Decision | `docs/decisions/NNNN-*.md` + `brain/DECISIONS-INDEX.md` |

Layout: `frontend/ backend/ packaging/ docs/` (monorepo Q1). Details: `docs/structure/layout.md`.
