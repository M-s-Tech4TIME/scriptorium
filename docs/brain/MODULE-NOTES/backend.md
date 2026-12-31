# MODULE-NOTES — backend (planned, M1)

Last updated: 2027-01-01 / Ref: list marker layout (0056); M5 paused
- Purpose: FastAPI API + SQLA models + convert/sphinx adapters + Celery worker.
- Key files: `backend/app/{routers,schemas,models,convert,sphinx,serving,worker,backup,tls}/`, `backend/alembic/`, `backend/app/config.py`, `backend/app/cli.py`, `backend/app/page_aliases.py`.
- Interfaces: REST `/api/v1/*` (RBAC per request); browser `/a/{public_slug}/...` serving; `convert.export(tiptap,format)`; `sphinx.build(snapshot)`; backup export/restore routes; CLI `setup`/`migrate`/`user`/`backup export`/`restore`/`verify`/`tls`.
- Invariants: DB drives toctree/conf.py; TipTap JSON canonical; PG18+ only; -W error.
- Config (0040 M1): `app/config.py` is the one loader for `/etc/scriptorium/config.env`; no shell evaluation, malformed lines fail loud, environment wins (including empty). All app readers migrated.
- TLS (0040): `app/tls/` owns CA/leaf generation, SAN normalization, import validation, hardened `ssl_context_factory`, versioned activation with reload rollback, HSTS, and the HTTP→HTTPS 308 app. `TlsUvicornWorker` requires certfile/keyfile and disables proxy headers. CA key is `root:root 0600`; app paths are `scriptorium:scriptorium`.
- CLI (0040): root/`scriptorium` only; `setup`/`verify` read-only; `migrate` PG18-gated; `user create` uses a TTY prompt or `--password-stdin` (12–1024, Argon2id); `restore` requires an existing importer, refuses a non-empty target unless `--force`, and passes `strict_names=True` (live name/other-owner tombstone fails; API keeps auto-suffix).
- Serving: only `ok` + valid `manifest.json` artifacts publish/serve; artifact root jail; strict manifest-derived CSP; private-default visibility; numbered builds immutable.
- URL durability (0036): `PublicName` is the single global namespace (current/alias/tombstone; slug PK; nullable FK `SET NULL`); owner-only `PATCH /athenaeums/{id}/public-slug`; old names permanent `308` aliases after auth; deletion tombstones; reversion allowed; no rebuild.
- Page-level aliases (0041): `PageAlias`/migration `0011pagealiases`; `app/serving/paths.py` mirrors sourcegen docnames (leaf `index`→`index-p`, raw ancestors, master `{book}/index`); `app/page_aliases.py` locks the grimoire, snapshots old docnames, upserts old paths on node/grimoire path changes, drops old-site aliases on cross-Athenaeum moves, resolves targets to current docnames. Serving (`site.py`) falls back only in `latest`/`stable` after auth/real-file miss and only when the target exists in the same resolved artifact; relative `308`, same channel, query preserved, 0036 headers; numbered `/b/{n}/` untouched; deletes cascade; freed paths reusable/retargetable. Backups carry optional `page_aliases` (count parity, validation, ID remap, legacy empty); CLI `verify` checks path syntax and Athenaeum ownership. No manual alias API/UI; no page tombstones.
- Media (0038): `media_assets` owns bytes under `SC_MEDIA_ROOT`; uploads
  are magic-byte sniffed (PNG/JPEG/GIF/WebP/AVIF), 10 MiB capped, atomic;
  canonical refs are `/_static/media/{uuid}.{ext}`; document saves reject
  external/foreign refs; builds stage canonical URLs by stripping the
  leading slash (Sphinx resolves `/` against the source dir) and fail
  loud on missing/unsafe paths.
- History (0038): detail + restore endpoints append a new version; restore
  re-validates media and audits `document_restored`.
- Auth: `GET /auth/me` returns the authenticated identity.
- Backup/restore (0039): `app/backup/` validates the manifest/payload
  inventory before any write; ZIP/`.tar.gz` are auto-detected; Editorial
  streams and Full runs as a Celery job (`SC_BACKUP_DISPATCH`). Restore
  creates a fresh Athenaeum, maps every row to fresh UUIDs, preserves build
  numbers/pointers, rewrites media URLs, reclaims only free/same-user-
  tombstoned public names (migration 0010 adds `public_names.owner_id` and
  `backup_jobs`), nulls unmatched identities, and stages/cleans files.
  Download tokens are HMAC-SHA256 over job id + expiry; single-use enforced
  with `UPDATE … WHERE downloaded_at IS NULL … RETURNING`. Worker app
  discovery (`app/worker/celery.py`) and `include=["app.worker.tasks"]`
  register the three task names; dispatch failure marks the job/build
  failed and returns 503.
- Conversion/admonitions (0045): `app/conversion/tiptap.py` owns
  `ConversionError` and canonical validation of one `admonition` node
  `{kind,title?}` for 11 kinds (typed omits title; generic requires
  trimmed single-line non-empty plain-text title; headings rejected at any
  depth; empty dropped; nesting allowed). `import_doc.py` imports RST +
  MyST with `colon_fence`, scoped `admonition`/`seealso` registrations,
  explicit MyST renderer/parser pipeline rejecting `{eval-rst}`, disabled
  docutils file insertion/raw (`.. include::`/`.. raw::` fail), warning
  level `>=2` failure, and rubric/heading rejection. `export_rst.py`/
  `export_myst.py` round-trip all 11 kinds incl. nested/list/quote/code/
  image/CJK with escaping, dynamic fences, indentation, and RST
  blockquote `..` markers. Version-change/collapsible admonitions,
  `:class:`/`:name:`, and markup titles fail loudly. `documents.py` maps
  invalid canonical TipTap and save/import/restore `ConversionError` to
  HTTP `422`; `sourcegen.py` imports `ConversionError` from `tiptap`.
- Conversion/code languages (0046): `app/conversion/languages.py` owns
  the 41 canonical labels, approved source aliases (`text`→Code),
  `LanguageError`, and canonical/source/export validation helpers.
  `tiptap.py` validates exact canonical `codeBlock.attrs.language` (omits
  absent/null/empty); `import_doc.py` accepts only `[]`/`['code']` or
  `['code', token]` with alias/case normalization and rejects unknown
  tokens/extra classes; `export_rst.py`/`export_myst.py` fail loudly on
  noncanonical language input. Invalid values return `422` through
  `documents.py`. `sphinx/theme/scriptorium/static/scriptorium.js`
  `LANG_NAMES` maps all 41 labels plus legacy `myst`; published Pygments
  output remains unchanged.
- Conversion/text alignment (0047): `tiptap.py` adds `TEXT_ALIGN_VALUES`,
  canonical helpers (`canonical_text_align`, `text_align_from_classes`,
  `text_align_export_class`, `validate_text_align_tree`) and canonical
  validation: `textAlign` only on `paragraph`/`heading`
  (`left|center|right|justify`), `left`/null/absent omitted, invalid
  values or other node types raise `ConversionError`; exporters
  recursively validate the raw tree before rendering. `import_doc.py`
  maps paragraph classes and heading classes from section/document/
  subtitle containers (heading-only), normalizes `sd-align-left` to
  default, fails loudly on conflicting/unknown paragraph/heading classes,
  keeps unrelated node types unchanged, and offsets section depth beneath
  document-level title/subtitle so heading levels stay correct.
  `export_rst.py`/`export_myst.py` emit `rst-class` alignment directives
  at proper indentation (MyST fenced block, never `{class}`) and never
  emit left. Published `scriptorium.css` scopes `.sd-align-*` rules
  including heading-child-only section selectors.
- Live code-block highlighting (0049): direct exact `Pygments==2.21.0`
  dependency in `pyproject.toml` (already pinned in all locks).
  `app/highlighting.py` owns `MAX_HIGHLIGHT_CODE_CHARS=100_000`,
  `HighlightError`, and `highlight_segments`: exact canonical 0046 language
  validation, lexer flags `stripnl=False`/`stripall=False`/`ensurenl=False`,
  `HtmlFormatter(nowrap=True, style=ScriptoriumStyle)._get_css_classes`
  class mapping, exact source round-trip check, and inert `{text, class}`
  segments. `routers/highlight.py` exposes bearer-authenticated no-DB
  `POST /api/v1/highlight` returning `{language, tokens}`; noncanonical/
  unknown languages and oversize code return `422`, missing auth `401`.
  Published Sphinx build output is unchanged/static; `test_theme_build.py`
  asserts per-character class parity with `highlight_segments` after
  normalizing unspanned published newlines. No migration.
- Paragraph formatting (0050, refined by 0051; 0052 and 0053 are UI-only
  and add no backend change): `app/conversion/tiptap.py`
  adds `FORMAT_ATTRS` (`indentStart`, `indentEnd`, `textIndent`,
  `spaceBefore`, `spaceAfter`, `lineHeight`, `lineHeightAtLeast`,
  `lineHeightExact`), `canonical_format_attr` grid/range checks (wrong
  node types invalid too), 187-entry `FORMAT_CLASS_TABLE`,
  alignment/formatting class encoding/decoding, line-spacing attr
  mutual-exclusion validation (`lineHeight`/`lineHeightAtLeast`/
  `lineHeightExact`; conflicts fail loudly in canonicalization, class
  parsing, export, and recursive tree validation), and recursive
  `validate_paragraph_format_tree`; paragraph/heading only incl. nested
  blocks. `import_doc.py` parses combined order-independent classes
  (heading-container classes heading-only, line-block paragraph classes to
  paragraph, fail-loud unknown/conflicting/malformed/off-grid).
  `export_rst.py`/`export_myst.py` emit one deterministic combined
  `rst-class` directive (alignment → indentStart → indentEnd → textIndent →
  spaceBefore → spaceAfter → lineHeight → lineHeightAtLeast →
  lineHeightExact). `scriptorium.css` publishes all 187 scoped rules with
  logical inline margins, `text-indent` incl. line-block first line,
  unitless line-height, `line-height: <value>rem` for `Exactly`,
  documented `line-height: max(<value>rem, 1.2em)` approximation for
  `At least`, and additive explicit spacing (zero base margin + block
  padding on explicit side; explicit 0 clears; unset keeps theme
  defaults). No migration/new dependency/extension/CSP change; defaults
  are living owner-governed values (0051).
- List styles (0054): `conversion/tiptap.py` owns 15 bullet tokens +
  15 ordered `ordered-<family>-<delimiter>` tokens,
  `canonical_list_style`, `list_style_class`, `list_style_from_classes`,
  `validate_list_style_tree`, and canonical `listStyle` validation
  (`bulletList`/`orderedList` only; null/absent omitted; wrong-node,
  wrong-family, unknown, or non-string `ConversionError`/422).
  `import_doc.py` maps native RST/MyST ordered markers (all 15 formats;
  plain `1.` → auto; `1)` → `ordered-decimal-paren`), native bullets
  (`•` → `bullet-disc`, `+` → `bullet-plus`; `-`/`*`/`‣`/`⁃` auto), with
  authoritative `sd-list-*` classes, fail-loud class-vs-native conflict/
  unknown/wrong-type tokens, unrelated non-`sd-list-*` classes ignored per
  0047, explicit-default vs auto distinction, and starts preserved
  including `0`. `export_rst.py` emits native ordered markers when
  docutils represents style+start (decimal `start>=0`; alpha/roman
  `start>=1`; alpha 1–26 excluding start 9; roman 1–4999 excluding
  ambiguous starts `{5,10,50,100,500,1000}`) else class + numeric
  fallback; explicit `ordered-decimal-period` uses class + numeric,
  auto emits no class; bullets emit `•`/`+` natively for `bullet-disc`/
  `bullet-plus`, `-` for auto, class + `-` for other 13. `export_myst.py`
  emits native `1.` auto, native `N)` for `ordered-decimal-paren`, native
  `+` for `bullet-plus`, and fenced `{rst-class}` for other explicit
  styles, preserving starts. `app/sphinx/theme/scriptorium/lists.py`
  (staged as `scriptorium_lists.py`, loaded after `myst_parser` when
  MyST) is the trusted first-party `scriptorium_lists` extension:
  on `doctree-read` derives `sd-list-*` from native attrs when absent,
  `sd-depth-1..3` from overall list ancestors (mixed types count), and
  `sd-list-marker-bold/italic/underline` for uniformly marked first
  paragraphs (raw inline HTML tags handled); its `HTML5Translator`
  subclass restores `role="list"`. Parallel-safe; no dependency/CSP/
  inline style. `scriptorium.css` renders all 30 styles, depth cycling,
  marker formatting, first-party SVG bullet masks, and collapse-equivalent
  spacing (0054/0055); 0056 replaces the marker layout with one shared
  per-item grid (flush roots, fixed `0.45em` gap, left-aligned in-flow
  markers, nested 32px indent, shared trailing/4px rhythm, explicit
  `counter-increment: list-item` on ordered `li`, underline `left: 0`, no
  `subgrid`/list-level `ol` grid). Tests cover published
  styles/classes/roles, the 0055 mask/spacing/split-button CSS contract,
  and the 0056 shared per-item layout/nested-indent/marker-geometry
  contract.
- Tests: `backend/tests/` (IDOR, round-trip incl. admonitions/security/
  all 41 code languages/aliases/alignment/paragraph-formatting grids/
  classes/line-block/section-scoping/heading-level fix/line-spacing
  conflicts/At least+Exactly, list styles catalog/classes/validation/
  conflicts/all 15 ordered markers/starts/fallbacks/bullet mappings,
  live-highlighting segments/API/parity, theme
  label/build/alignment/187-formatting-rule/list markers-depth-roles/
  0055 bullet-mask/spacing/API and 0056 shared-layout assertions,
  build-jailed,
  serving aliases/tombstones, page-alias
  path/mutation/serving/backup/CLI, media upload/ownership, history
  restore, backup archive hardening, live-DB backup round-trips).
