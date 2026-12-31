# Threat model (initial, Q22 / §10)

Last updated: 2027-01-01 / Ref: list marker layout (0056)

## Primary risk: untrusted content → Sphinx code exec
- Generated-only `conf.py`; extension allowlist (any addition = Rule 4 +
  record). Decision 0054 approves one trusted first-party extension,
  `scriptorium_lists` (source `theme/scriptorium/lists.py`, staged as
  `scriptorium_lists.py`), alongside `myst_parser` for MyST projects;
  it accepts no user-supplied configuration or source code, adds no
  dependency, and runs inside the existing sandboxed `-W` build.
- Isolated build venv (M4-C4: 27-pin engine-only lock, `--no-deps`, app-dep
  absence asserted; `/opt/scriptorium/build-venv`); sandbox:
  `NoNewPrivileges`, `PrivateTmp`, CPU/mem/time limits, per-job temp dir;
  single-build-per-project; timeouts. Egress isolation is by construction
  of the pinned stack (no credentials/proxy in the whitelisted env), not
  a kernel namespace — disclosed P3 limitation.
- No remote fetch at build; link-check opt-in with allowlist (SSRF guard).
- Package install: bundled Python 3.14.10 + Redis 8.10.2 are built and
  verified at package-build time; the target host never runs pip or
  fetches code. `config.env`/`redis.conf` are seeded only when absent;
  `postinst` never migrates; worker/web `Requires=scriptorium-redis.service`.

## Serving risks → mitigations (0035)
- **Private artifact disclosure / IDOR:** per-Athenaeum `is_public`
  (private default); serving checks owner or any grimoire membership;
  outsiders get uniform `404`; private responses `private, no-store`,
  `Vary: Cookie`, `X-Robots-Tag: noindex, nofollow`.
- **Browser navigation auth:** a 15-minute HttpOnly `scriptorium_access`
  cookie scoped to `/a` (SameSite=Lax; Secure in production) supplements
  bearer auth for document navigations; API routes still require bearer.
- **Path traversal / symlink escape:** artifact root jail, resolved-path
  containment, published-only numbered lookup, no artifact without a valid
  manifest, missing/traversal → `404`.
- **CSP / inline injection:** strict `default-src 'none'` policy built from
  exact SHA-256 inline-script hashes; `style-src 'self'`, no inline
  `style=`/event handlers/`<style>` blocks; manifest fails the build on
  violations; no remote origins, frames, objects, or workers.
- **Custom CSS as an attack surface:** 64 KiB cap, flat rules only,
  namespaced under `html[data-sd-athenaeum]`, no at-rules/`url()`/`data:`/
  backslash escapes/`expression()`/`behavior`/`position: fixed`; custom CSS
  is an external file, not a template or script hook; changes require a
  rebuild and published artifacts stay immutable.
- **Export portability:** `manifest.json` is the authoritative inventory,
  CSP hash list, and custom-CSS record for a copied artifact; static hosts
  must apply the documented headers themselves.
- **Caching disclosure:** public numbered builds are immutable-cached;
  making a site private later cannot recall copies already cached at
  public numbered URLs (disclosed in 0035). Alias/private responses are
  not cacheable.
- **Alias takeover / namespace confusion (0036):** `public_names` is one
  global namespace keyed by slug; canonical names, aliases, and tombstones
  all occupy it. Old names never become reusable, including after deletion.
  Rename/create/delete serialize on a transaction-scoped advisory lock and
  still rely on the slug PK/unique indexes as the hard guard; collisions
  are `409`, never an implicit takeover. Private aliases authorize the
  current site before redirecting, so an old name cannot leak a private
  site's existence; tombstoned names are uniform `404`.
- **Open redirect / cache poisoning:** alias `Location` values are relative
  and built from the validated canonical slug; path suffix and query are
  preserved, never echoed into a scheme/host. Alias redirects are `308`
  with `no-cache` (public) or `private, no-store` + `Vary: Cookie` +
  `X-Robots-Tag` (private).
- **Page-path alias abuse / leakage (0041):** alias rows are automatic
  history only (no manual create/delete API or UI); paths are validated
  docnames (`[a-z0-9-]+` segments, at least book+leaf) and upserts happen
  inside locked mutating transactions. Serving authorizes the current
  Athenaeum before alias resolution and only redirects after confirming
  the target's current docname exists in the same resolved `latest`/
  `stable` artifact; `Location` is relative under the validated canonical
  public slug and never echoes user input. Private alias responses keep
  `private, no-store` + `Vary: Cookie` + `X-Robots-Tag`, public ones
  `no-cache`. Real files win, numbered `/b/{n}/` builds never consult
  aliases, deletion cascades aliases (no page tombstones), and
  cross-Athenaeum moves drop old-site aliases. Restore validates alias
  path syntax, duplicates, XOR target shape, target existence, and
  data/count parity before writes and remaps target ids; CLI verify
  re-checks path syntax and Athenaeum ownership.

## Transport risks → built-in TLS (0040)
- **Plaintext exposure:** there is no plaintext application listener. The
  web tier serves HTTPS only on `SC_TLS_BIND` (default 443); the separate
  port-80 service only returns `308` to HTTPS. Both use
  `CAP_NET_BIND_SERVICE` and run as `scriptorium`, not root.
- **Weak protocol/cipher downgrade:** TLS 1.2 minimum and TLS 1.3 only;
  TLS 1.2 is ECDHE + AEAD (AES-GCM/ChaCha20-Poly1305). CBC, RSA key
  exchange, 3DES, RC4, NULL, compression, renegotiation, and session
  tickets are disabled. SHA-256 or stronger signatures are required.
- **Certificate/key compromise:** the local CA key is `root:root 0600`
  and never leaves the host in normal operation; leaf keys are `0600`;
  fullchains are `0644`; version directories are `0750`. The service
  cannot read the CA key. Back it up only as a root secret.
- **Untrusted imported material:** import validates PEM shape, dates,
  key strength/match, signature hash, `serverAuth` EKU, SAN presence, and
  internal chain links before an atomic install. An imported external
  root is not added to the system trust store; trust remains the
  operator's responsibility.
- **Failed rotation / lockout:** activation reloads `scriptorium-web` and
  restores the previous certificate/state if the reload fails. Rollback
  validates the target version first. Pruning protects the active
  version.
- **Redirect Host injection / open redirect:** the port-80 service never
  reflects an arbitrary `Host`. It honors the header only when it matches
  a current certificate SAN, otherwise `SC_TLS_REDIRECT_HOST`, otherwise
  a certificate SAN, otherwise returns `400`.
- **HSTS lock-in:** HSTS is off by default, has no preload, and should be
  enabled only after clients trust the CA. `tls hsts` reverts state if
  the live reload fails.
- **Proxy-header spoofing:** Uvicorn proxy headers are disabled and
  `X-Forwarded-For` is untrusted; rate limiting keys on the socket peer.
  Do not place an untrusted proxy in front of the app (F-L1).

## Provisioning and move risks (0040)
- **Privilege boundary:** `scriptorium-admin` refuses to run as any user
  other than root or `scriptorium`. `setup`/`verify` are read-only;
  `migrate` is explicit and refuses PG < 18; `postinst` never touches the
  database or generates certificates.
- **Ownership drift:** every Scriptorium-managed path is
  `scriptorium:scriptorium`; the accepted exceptions are systemd unit
  files/package metadata (root), the external PostgreSQL data directory
  (`postgres`), and `ca.key` (`root:root 0600`). `postinst` reapplies the
  recursive ownership and then forces the CA key back to root.
- **First-account bootstrap abuse:** there is no open registration and no
  environment-secret bootstrap. `user create` is a privileged CLI action;
  passwords come from a TTY prompt or `--password-stdin`, never argv;
  hashes are Argon2id; policy is 12–1024 characters with no composition
  rules (B1). `user list` never prints hashes.
- **Move archive exposure:** archives contain all content and media.
  Transfer only over SSH/HTTPS, keep them `0600`, verify SHA-256 on the
  destination, and delete temporary copies. The supported move is
  content-only; users, memberships, refresh tokens, and audit rows are
  never exported. Raw `pg_dump` + filesystem copy is the documented
  ops-only full-fidelity fallback and is treated as a root secret.
- **URL/name integrity on move:** CLI restore is strict: any live name or
  another owner's tombstone that conflicts with the archive fails before
  writes. `--force` bypasses only the empty-target guard, never name
  strictness. The API owner restore retains 0039 auto-suffix behaviour.
- **Restore jail:** the move path reuses the 0039 validation-before-write
  core (manifest/inventory/hashes/sizes, fresh UUIDs, artifact/media
  jails, cleanup on failure); there is no second restore implementation.
- **New-host secret:** generate a new `SECRET_KEY` on the destination;
  refresh tokens are not exported and users re-authenticate. Config is
  one no-shell-evaluation loader shared by CLI and services, with a real
  environment variable winning over the file.

## App risks → mitigations
- XSS (built HTML + editor): output encoding, strict served-artifact CSP
  (0035 E2), editor CSP unchanged, SVG sanitize, upload allowlist + size
  caps. V1 media accepts PNG/JPEG/GIF/WebP/AVIF only; the type is decided
  from magic bytes (never `Content-Type` or the filename), SVG is refused,
  and remote/data image sources are rejected at document save.
- **Media IDOR / storage abuse:** every upload, list, and content read
  re-checks grimoire membership; a media row is owned by exactly one
  grimoire and document saves reject cross-grimoire references. Bytes live
  outside the web root under `SC_MEDIA_ROOT` with generated paths; uploads
  stream with a 10 MiB cap, write atomically, and roll back the file when
  the DB insert fails. Content responses are `nosniff` and private-cached.
- **Build-time media integrity:** referenced assets are resolved from DB
  rows (not user paths), the runner normalizes the canonical leading `/`
  then refuses non-`_static/media/`, traversal, or backslash paths, and
  missing files fail the build loudly.
- **Untrusted source import (0045):** RST/MyST import disables docutils
  file insertion and raw directives (`file_insertion_enabled=False`,
  `raw_enabled=False`), rejects MyST `{eval-rst}`, and treats warning-level
  and above system messages (`level >= 2`) as failures, so `.. include::`,
  `.. raw::`, and unsupported directives cannot silently read files,
  inject raw HTML, or degrade. Admonition directive overrides are scoped to
  one parse and docutils' global registry is restored; generic/typed
  directives reject unsupported `:class:`/`:name:` options and
  inline-markup titles. Canonical `admonition` nodes are re-validated on
  save/restore and invalid shapes return `422`.
- **Code-block language boundary (0046):** canonical `codeBlock.attrs.language`
  accepts only the exact curated 41-language allowlist (absent/null/empty is
  omitted); unknown, non-string, alias, uppercase, or `default`/`none`
  values fail with `ConversionError`/`422`. Source import normalizes only
  approved aliases/case and `text`→Code and rejects unknown tokens, extra
  classes, or non-`code` leading classes; exporters re-validate canonical
  values. There is no language-detection endpoint or heuristic guessing.
- **Text-alignment boundary (0047):** canonical `textAlign` is accepted
  only on `paragraph` and `heading` with exact values
  `left|center|right|justify`; absent, `null`, and `left` are omitted, and
  any other value or `textAlign` on another node (including `doc`/
  `listItem`) fails with `ConversionError`/`422`. Exporters recursively
  validate the raw tree. Source import accepts only `sd-align-*` classes;
  conflicting alignment classes or unknown classes on paragraphs, headings,
  or heading containers fail loudly instead of being silently dropped,
  while unrelated node types keep existing import behavior. Heading
  container classes attach only to the heading node, and published CSS
  scopes section-level rules to the heading child so body content is never
  aligned.
- **Paragraph-formatting boundary (0050, refined by 0051; 0052 and 0053
  are UI-only):** canonical
  `indentStart`, `indentEnd`, `textIndent`, `spaceBefore`, `spaceAfter`,
  `lineHeight`, `lineHeightAtLeast`, and `lineHeightExact` are accepted
  only on `paragraph`/`heading` (including nested blocks) and validated
  against bounded grids/ranges (`0–6` rem, `±0.25–4` rem, `0–4` rem,
  `1–3` multiplier in `0.05` steps, and `0.25–4` rem for the two
  line-length attrs); `null`/absent normalizes to unset, zero indentation/
  text-indent is omitted, and explicit zero spacing/`lineHeight: 1` are
  retained. `lineHeight`, `lineHeightAtLeast`, and `lineHeightExact` are
  mutually exclusive per block; conflicts, wrong node types, booleans,
  non-numeric/non-finite/off-grid/out-of-range values, and malformed/
  unknown/conflicting/off-grid formatting classes fail loudly with
  `ConversionError`/`422` on save, restore, import, and export. Source
  representation is a closed 187-class static `rst-class` allowlist; CSS
  values are literal bounded declarations maintained in the theme/editor,
  including `Exactly` rem line-height and the documented `At least`
  `max(<value>rem, 1.2em)` approximation, never author-supplied CSS,
  inline `style`, or raw HTML, so the strict manifest-derived CSP is
  unchanged. The additive spacing workaround (`margin-*: 0` + bounded
  block `padding-*`) is deliberate and documented; it adds no
  script/network/database surface. Default metrics remain owner-governed
  living defaults (0051); absent attrs keep current Scriptorium defaults
  and explicit attrs remain bounded user overrides. Decision 0052's
  toolbar/menu corrections are client-side presentation and dropdown
  interaction only (official already-pinned Tabler icons, non-modal Radix
  menus): no schema, backend, database, network, dependency, inline-style,
  or CSP boundary changes. Decision 0053's editorial UI feedback fixes are
  also client-side presentation/state only (official already-pinned
  Tabler `IconMenuDeep` trigger, fixed Contents header with scrollable
  body, Contents collapse/expand persisted as an editor-scoped
  `localStorage` UI preference with fail-open `try/catch`, floating
  expand overlay in the editor viewport, and Paragraph dialog
  layout/hints/validation slots): no schema, backend, database, network,
  dependency, auth/secret storage, inline-style, or CSP boundary change.
  Editor browser-persisted layout preference is `"open"`/`"closed"` for
  the Contents panel. Decision 0054's list-style boundary is likewise
  closed and validated: canonical `listStyle` is accepted only on
  `bulletList`/`orderedList` with exact tokens matching the node family
  (15 bullet + 15 ordered family/delimiter tokens; `null`/absent omitted;
  invalid/wrong-node values fail loudly with `ConversionError`/`422`).
  Source import accepts only the closed `sd-list-<token>` class set with
  authoritative classes, fails loudly on conflicting class versus native
  marker style, unknown `sd-list-*` tokens, or wrong-type tokens, and
  keeps unrelated non-`sd-list-*` classes ignored per 0047. Decision
  0055's list rendering refinements and 0056's shared per-item list marker
  layout are CSS/UI-only: bullet masks are static first-party data-URI SVGs
  already permitted by the existing CSP `img-src 'self' data:`, with no
  inline style, script, dependency, network, or CSP boundary change. Exporters
  emit only bounded static classes/native markers and never raw CSS or
  inline styles. The first-party `scriptorium_lists` extension only
  derives closed classes, depth/marker-formatting classes, and
  `role="list"` from the doctree; it reads no files, makes no network or
  database calls, and injects no script. Recent list styles are an
  editor-scoped `localStorage` UI preference containing only validated
  style tokens (separate families, max 5, deduped), with invalid contents
  ignored and storage failures non-fatal; they are not server state.
- **Live-highlighting boundary (0049):** `POST /api/v1/highlight` requires
  bearer auth, touches no database, and accepts only exact canonical ids
  from the 0046 41-language allowlist (aliases, uppercase, `text`, unknown,
  non-string, and Code → `422`) plus `code` ≤ 100,000 characters (oversize
  → `422`). It returns inert JSON `{text, class}` token segments only, never
  raw HTML; lexer flags preserve source and the response is verified
  round-trip before returning. The frontend independently validates response
  language, exact token text concatenation against the current block code,
  and safe CSS class tokens (`^[A-Za-z0-9_-]+(?: [A-Za-z0-9_-]+)*$`, which
  permits Pygments multi-class strings), applies them only as ProseMirror
  metadata decorations (never document mutations/raw HTML), falls back to
  plain text on failure/mismatch/oversize, and ignores stale responses. Code
  content is not logged; published artifacts stay static and have no API
  dependency.
- **Backup archive attacks (0039):** restore treats every archive as
  untrusted. It rejects absolute/traversal/backslash paths, symlinks,
  hardlinks, devices, duplicate or file/directory-colliding entries,
  encrypted ZIP entries, undeclared/missing entries, hash or size
  mismatches, invalid JSON/rows/FKs/cycles, and media/build payloads that
  do not match their rows. Optional `page_aliases` rows are validated for
  path grammar, duplicate paths, target shape/existence, and count
  parity before writes. Limits: 8 GiB archive, 16 GiB expanded, 200,000
  entries, 512 MiB per entry. Validation/extraction completes before any
  DB write; filesystem staging is cleaned on failure and the import is one
  transaction. Full archives live outside the web root and download only
  through an owner-scoped job plus a 15-minute HMAC single-use token; files
  are deleted after send/expiry. Export is owner-only; restore always
  creates a fresh site owned by the importer and never exports users,
  memberships, refresh tokens, or audit rows.
- Path traversal: slug allowlist `[a-z0-9-]+`, jail to project dir, no `..`.
- IDOR/tenancy: membership check on every project request + tests (M1 gate).
- Auth: Argon2id, lockout, short JWT + rotating refresh (HttpOnly/Secure/SameSite), audit log.
- Secrets: env/file 0600 only; gitleaks blocking; none in repo/brain/logs.
- DoS: queue limits, rate limits, artifact quotas; journald + `/var/log/scriptorium`.
- Supply chain: GPG + SHA256 + CycloneDX SBOM + provenance (Q8); pinned locks; `pip-audit`/`npm audit` + SAST blocking.
- Error handling: no internals to clients; structured logs without sensitive data.

## Packaging/release supply chain (0042, approved 2026-12-18; not implemented, paused)
- **Signing key custody (Q-M5-A/K):** offline Ed25519 GPG primary never
  stored in GitHub/repo/brain; dedicated Ed25519 signing subkey and
  passphrase exist only as secrets in the protected GitHub `release`
  Environment (required reviewer, `v*` tag-only deployment rule); release
  signing imports the subkey into an ephemeral `GNUPGHOME` after
  environment approval and never logs secret material. Subkey rotation
  uses the offline primary and records a new key-rotation entry.
- **Release integrity gate (Q-M5-B/M):** the annotated `vX.Y.Z` tag must
  match the repo-root `VERSION` synced to `pyproject.toml` and
  `package.json`; the full build/SBOM/lint/clean-install matrix must be
  green on the exact commit before signing/publishing; manual re-runs of
  an existing tag are allowed only through the same gates.
- **Artifact verification (Q-M5-K):** detached armored GPG signature
  `SHA256SUMS.asc` covers `SHA256SUMS` over every release artifact; RPMs
  carry `rpmsign --addsign` OpenPGP header signatures (`rpm --checksig`);
  `.deb` provenance uses signed checksums + attestation until apt
  repository metadata signing lands; `debsigs` rejected.
- **Provenance (Q-M5-E):** GitHub OIDC SLSA v1 attestations via pinned
  `actions/attest-build-provenance` v4.2.2 and `actions/attest-sbom`
  v4.1.0; verified with `gh attestation verify --repo
  M-s-Tech4TIME/scriptorium`; no long-lived provenance key or cosign in
  M5.
- **SBOM/license gate (Q-M5-C/D):** pinned `cyclonedx-py` 9.0.2,
  `cyclonedx-npm` 7.0.1, `syft` 1.58.0 merged by `cyclonedx-cli` 0.33.1
  into CycloneDX 1.6 JSON per package; blocking allowlist (MIT, BSD-2/3,
  Apache-2.0, ISC, PSF-2.0, Python-2.0, MPL-2.0, OFL-1.1, Public Domain)
  plus explicit Redis RSALv2 exception; missing/unlisted license blocks
  release pending owner ruling; Redis license/NOTICE shipped.
- **Lint/CI integrity (Q-M5-F/M/L):** pinned lintian 2.122.0+deb13u1 and
  rpmlint 2.10.0 fail CI on errors and warnings, info/pedantic logged;
  allowlist entries require justification, owner approval, and expiry
  enforced by test/CI. Clean-install matrix uses self-built systemd
  containers from official base images (Ubuntu 24.04 LTS, Debian 13,
  Rocky Linux 9 proxy, Fedora 45; PGDG PG18; amd64) with lock/pin-tied
  caching so stale caches cannot bypass pins; all GitHub Actions pinned
  by full commit SHA. No M5 code, workflow, or pin is applied yet.

Risks tracked per milestone; M4 gate: malicious-input build stays jailed;
M5 packaging/release threat review is recorded in decision 0042 and
implementation is paused pending owner editorial-panel review.
