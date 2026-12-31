# Layout + naming (monorepo under scriptorium/, decision 0012)

Last updated: 2027-01-01 / Ref: list marker layout (0056); M5 paused

Repo root contains only `scriptorium/` (+ `.git`). All work happens under `scriptorium/`.

```
project-scriptorium/
└── scriptorium/
    ├── AGENTS.md  project-details.md  docker-compose.yml
    ├── backend/ (FastAPI: app/{routers,schemas,models,convert,sphinx,serving,worker,backup,tls}/ alembic/ tests/ pyproject.toml typings/)
    ├── frontend/ (React+TS+TipTap: src/{editor,components,pages}/ public/fonts/ package.json tsconfig.json)
    ├── packaging/ (nfpm.yaml; build-requirements.{in,lock}; config.env.example;
    │   systemd/scriptorium-{web,worker,redis,redirect,tls-renew}.service + scriptorium-tls-renew.timer;
    │   scripts/{build-app-venv,build-venv,postinst,prerm})
    ├── docs/  scripts/  dist/ (gitignored)
    └── .github/workflows/ (NOTE: GitHub requires workflows at repo-root .github/ — see OPEN-QUESTIONS.md)
```

Naming: `scriptorium-web/worker/redis/redirect` units, `scriptorium` user,
`/opt/scriptorium`, `/etc/scriptorium/config.env` (0600),
`/etc/scriptorium/tls/` (local CA + versioned leaves; `ca.key` is
`root:root 0600`), `/var/lib/scriptorium/{artifacts,media,backups}`
(0026/0038/0039), tables (0012-era list; renames since:
`projects`→`grimoires` 0003, plus athenaeums/grimoire_categories/
refresh_tokens/public_names/media_assets/backup_jobs/page_aliases — current model in
data-model.md). API prefix `/api/v1/*`. Any rename = Rule 4 decision.
Editor callouts live in `frontend/src/editor/admonitions.ts` +
`admonitionExtension.ts`; code-block language metadata/NodeView live in
`frontend/src/editor/{codeLanguages.ts,codeBlockExtension.tsx}`; live
code-block highlighting plugin lives in
`frontend/src/editor/codeHighlight.ts` with backend
`app/highlighting.py` + `app/routers/highlight.py` (0049); text alignment
helpers/extension live in
`frontend/src/editor/{textAlign.ts,textAlignExtension.ts}`; paragraph
formatting model/extension/dialog plus shared selected-block collector live in
`frontend/src/editor/{paragraphFormat.ts,paragraphFormatExtension.ts,paragraphFormatDialog.tsx,selectedBlocks.ts}`;
editor toolbar presentation and non-modal dropdown interaction live in
`frontend/src/editor/EditorSurface.tsx` (0052); Contents-panel collapse/expand
controls live in `frontend/src/editor/PanelToggle.tsx` with persisted collapse,
focus, and overlay wiring in `frontend/src/pages/GrimoirePage.tsx` (0053);
list-style catalogs/extension/menu live in
`frontend/src/editor/{listStyles.ts,listStyleExtension.ts,ListStyleMenu.tsx}`
with the trusted first-party published extension at
`backend/app/sphinx/theme/scriptorium/lists.py` (0054);
conversion/validation lives in
`backend/app/conversion/{languages,tiptap,import_doc,export_rst,export_myst}.py`;
alignment, paragraph-formatting, and list-marker CSS lives in
`frontend/src/styles.css`
and the published theme's `static/scriptorium.css` (0045–0047, 0050–0056;
list rendering refinements 0055 cover SVG bullet masks, collapse-equivalent
spacing, and split-button shell CSS; list marker layout 0056 covers the
shared per-item marker/text grid, flush top-level markers, fixed `0.45em`
gap, nested 32px indent, and shared spacing; editor token parity per 0049).
