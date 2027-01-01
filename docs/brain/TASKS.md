# TASKS

Last updated: 2027-01-01 / Ref: native tables program (0057); M5 paused

## In progress (max 1–2)
- [x] Native tables program documentation (0057, 2027-01-01, docs-only;
      implementation not started): record the owner-approved full-stack
      native tables architecture (R1–R8 Option A, R9 owner override
      Middle; "Word is the floor, not the ceiling" principle; Phase 1
      core rectangular rich tables in RST/MyST; Phase 2 required
      theme-token advanced formatting — style library, banding, borders,
      cell margins/padding, no free colour; Phase 3 mandatory committed
      spans/merge/split with MyST research + RST grid-table fallback;
      Phase 4 colour-aware presentation pending editorial colour system),
      amend 0017's table-exclusion clause, update vision/ethos/docs/
      technology/brain, add changelog + session log. No code, schema,
      conversion, dependency, CSS, Sphinx extension, or CSP change. Open
      owner items: Q-TABLE-C (blocks Phase 1 coding), Q-TABLE-B (Phase
      2), Q-TABLE-A (Phase 3). Docs record committed `8c8302b` on `dev`;
      all three workflows green on `8c8302b` (lint-type-test
      `53095454807`, security `53095454802`, packaging `53095454744`);
      brain closeout committed and `main` fast-forwarded (ff-only) to the
      final `dev` closeout commit. M5 remains paused under 0042.
- [x] Unified list marker layout (0056, 2027-01-01): owner-approved
      unification implemented while M5 remains paused under 0042;
      narrowly supersedes only 0055's marker-layout/gutter alignment
      rules and 32px list-root inset clause. Both unordered and ordered
      lists share one per-item two-column grid with roots
      `padding-left: 0`, top-level markers flush at the editable text
      margin, each item's own `max-content` marker cell followed by a
      fixed `0.45em` gap and text column, direct children column 2 with
      `min-width: 0`, and ordered markers left-aligned growing rightward
      with explicit `counter-increment: list-item` (`reversed`
      unsupported/out of scope). In-flow `0.72em` SVG bullet masks with
      first-line centering, vector bold/italic/underline mirroring, and
      underline `left: 0`; nested `li > :is(ul, ol)` indent `32px` from
      the parent item's text column; shared trailing reset and 4px
      paragraph rhythm with 16px list bottom margin. CSS-only: no schema,
      conversion, database, migration, dependency, Sphinx extension,
      inline style, or CSP change. Tests: frontend format/lint/typecheck/
      Vitest **16 files / 203 tests**/build/audit pass; backend
      ruff/format/mypy clean, pytest `-W error` **747 passed, 66 skipped**
      with only two pre-existing environment TLS hostname failures,
      targeted theme list-style test passes; docs validator and
      `git diff --check` pass; headless Firefox static fixtures and
      geckodriver geometry checks pass (staging-app browser pass
      constrained and disclosed). Decision 0056, changelog, session log,
      living docs, and brain updated. Implementation `82e283e` on `dev`;
      all three workflows green on `82e283e` (lint-type-test
      `53025624224`, security `53025624101`, packaging `53025624233`);
      brain closeout committed and `main` fast-forwarded (ff-only) to the
      final `dev` closeout commit. M5 remains paused under 0042.
- [x] List rendering refinements (0055, 2026-12-31): owner-approved
      rendering refinements on top of 0054 implemented while M5 remains
      paused under 0042; narrowly supersedes only 0054's bullet glyph
      rendering, marker geometry/layout, and split-button styling. All 15
      bullet styles render from first-party 16×16 SVG data-URI masks
      shared by `.tiptap`, `.sd-article`, and masked gallery previews;
      uniform `0.72em` optical box/`0.45em` gap, first-line centering, and
      vector bold/italic/underline mirroring; marker layout/gutter
      alignment later superseded by 0056. Collapse-equivalent spacing is
      preserved. Split buttons render as a unified 30px bordered shell
      with transparent segments, visible 1px left divider, active root
      fill/border/color, root `active` class, and masked preview spans.
      CSS/UI-only: no schema, conversion, database, migration, dependency,
      Sphinx extension, inline style, or CSP change (existing `img-src
      'self' data:` covers SVG masks). Tests: frontend format/lint/
      typecheck/Vitest **16 files / 203 tests**/build/audit pass; backend
      ruff/format/mypy clean, pytest `-W error` **747 passed, 66 skipped**
      with only two pre-existing environment TLS hostname failures,
      targeted theme list-style test passes; docs validator and
      `git diff --check` pass; headless Firefox static fixtures and
      geckodriver checks pass (staging-app browser pass constrained and
      disclosed). Decision 0055, changelog, session log, living docs, and
      brain updated. Implementation `c8f38af` on `dev`; all three
      workflows green on `c8f38af` (lint-type-test `53001867557`, security
      `53001867432`, packaging `53001867437`); brain closeout committed
      and `main` fast-forwarded (ff-only) to the final `dev` closeout
      commit. M5 remains paused under 0042.
- [x] Ordered and unordered list style library (0054, 2026-12-29):
      owner-approved consolidated full-stack plan and overall-depth
      auto-cycling ruling implemented while M5 remains paused under 0042.
      Canonical optional `listStyle` on `bulletList`/`orderedList` only
      (absent = automatic cycling; explicit defaults stored); 15 bullet
      and 15 ordered family/delimiter styles with `sd-list-*` source/theme
      classes and fail-loud wrong-node/wrong-type/unknown validation.
      RST/MyST conversion covers all 15 ordered native formats,
      authoritative classes with conflicts failing loud and unrelated
      non-`sd-list-*` classes ignored per 0047, native RST `•`/`+`
      bullets and class+`-` fallback for the other 13, MyST native
      `+`/decimal-paren and fenced `{rst-class}` other styles, start
      preservation including `0`, documented alpha/roman representability
      fallbacks. Trusted first-party `scriptorium_lists` Sphinx extension
      (staged as `scriptorium_lists.py`, loaded after `myst_parser` for
      MyST) derives published classes, overall-depth cycle classes,
      uniform first-paragraph marker-formatting classes, and `role="list"`
      with shared `.tiptap`/`.sd-article` CSS parity. Editor split buttons
      with accessible Word-style gallery (`Recent`, 5-column bullet /
      3-column ordered libraries, `None`), multi-level exact application,
      `None` unwrap preserving caret/selection, Tab depth cycling,
      overall-depth auto markers (bullets disc→circle→square; ordered
      decimal→lower-alpha→lower-roman), marker bold/italic/underline
      mirroring, and browser-local Recent storage
      (`scriptorium-editor-recent-list-styles`). Tests: backend
      `test_list_styles.py` + theme/sourcegen builds, frontend list
      catalog/extension/component/menu/CSS parity suites. Local gates:
      backend mypy/ruff/format clean; pytest `-W error` **747 passed, 66
      skipped**, only two pre-existing environment TLS hostname failures;
      frontend format/lint/typecheck/Vitest **16 files / 202 tests**/build/
      audit pass; docs validator and `git diff --check` pass; browser
      verification unavailable in this environment (disclosed). No
      database migration, new dependency, inline style, or CSP change.
      Decision 0054, changelog, session log, living docs, and brain
      updated. Implementation `aa8fef5` on `dev`; all three workflows
      green on `aa8fef5` (lint-type-test `52546899744`, security
      `52546899602`, packaging `52546899596`); brain closeout committed
      and `main` fast-forwarded (ff-only) to the final `dev` closeout
      commit. M5 remains paused under 0042.
- [x] Craft ethos documentation (2026-12-28, docs-only): added
      `docs/ethos.md` recording the owner's companion craft ethos beside
      `docs/vision.md` — unique, niche usability/accessibility/feature
      enrichment as real bridges, no shortcuts, built perfectly, natively,
      efficiently, and robustly. Explicitly not a Standing Rule, numbered
      principle, or gate and grants no approvals; linked from vision,
      docs index, `project-details.md`, and roadmap; changelog, session
      log, history, and brain updated. Docs-only; no code/dependency/
      schema/migration/workflow/published-theme/Sphinx-extension/M5
      change; M5 remains paused under 0042.
- [x] Editorial UI feedback corrections (0053, 2026-12-27): owner-approved
      editorial UI feedback while M5 remains paused under 0042. Narrowly
      supersedes only 0052's custom Special Indent glyph clause and refines
      0050/0051 Paragraph dialog presentation; preserves all other
      0052/0051/0050/0047 contracts and default metrics. Official Tabler
      `IconMenuDeep` 18px (`.tabler-icon-menu-deep`, paths
      `M4 6h16`/`M7 12h13`/`M10 18h10`) replaces local
      `SpecialIndentIcon`/`tabler-icon-special-indent`; Contents panel
      fixed `.tree-head` + scrollable `.tree-body`; published-sidebar-style
      collapse/expand with `PanelToggle.tsx` ARIA/icons, focus handoff,
      editor-scoped `localStorage` key `scriptorium-editor-panel-open`
      (fail-open), `0.22s ease` grid transition/delayed visibility,
      floating 34×34 expand overlay in `.editor-viewport` before
      `.editor-scroll` below menu/dialog z-index and available in loading/
      empty/document-error states, ≤760px stacked panel preserved with
      hidden toggles, History drawer unchanged; Paragraph dialog ~720px
      two-column desktop/single narrow with fixed hint/message slots
      (`aria-describedby`) showing approved persistent hints or exact
      existing validation errors as `role="alert"` without layout shift,
      symmetric `1rem` divider spacing. Local gates: frontend format/lint/
      typecheck/Vitest **13 files / 167 tests**/build/high audit pass; docs
      validator and `git diff --check` pass; staging browser verification
      pass (published preview unchanged; only pre-existing `/favicon.ico`
      404 noise). Frontend-only/UI-only; no schema/backend/conversion/
      migration/dependency/published-theme/Sphinx extension/inline
      style/CSP change. Decision 0053, changelog, session log, living docs,
      and brain updated. Implementation `308cf7c` on `dev`; all three
      workflows green on `308cf7c` (lint-type-test `52124113801`, security
      `52124113789`, packaging `52124113779`); brain closeout committed
      and `main` fast-forwarded (ff-only) to the final `dev` closeout
      commit.
- [x] Paragraph formatting toolbar corrections (0052, 2026-12-26):
      owner-approved editorial-panel corrections while M5 remains paused
      under 0042. Narrowly supersedes only 0051's toolbar-order clause and
      preserves all other 0051/0050/0047 contracts and default metrics.
      Custom Tabler-style first-line-indent Special Indent trigger glyph
      (local inline SVG paths `M4 7h3`/`M9 7h11`/`M4 12h16`/`M4 17h16`,
      class `tabler-icon-special-indent`, replacing `IconPilcrowLeft`);
      Paragraph formatting order `Decrease paragraph indent` → `Increase
      paragraph indent` → `Special indent` → `Line and paragraph
      spacing`; Special Indent trigger active styling matches other active
      controls and actual uniform selection state (`First Line`/`Hanging`
      active; `None`/unset/invalid/mixed inactive); Special Indent menu
      surface matches spacing menu (background/border/radius/shadow;
      narrower 160px width retained); all four toolbar dropdowns non-modal
      (no body scroll lock/`pointer-events: none`; page wheel/touchpad
      scrolling works while open; outside click closes retaining
      clicked-target focus; Escape/item selection/trigger close restore
      editor focus). CSS parity regression test added; source `styles.css`
      already matched (stale Vite dev-server CSS resolved by restart).
      Local gates: frontend format/lint/typecheck/Vitest **13 files / 152
      tests**/build/high audit pass; docs validator and `git diff --check`
      pass; staging browser verification and published preview pass with
      only pre-existing `/favicon.ico` 404 noise. UI-only; no schema/
      backend/conversion/migration/dependency/stylesheet/published-theme/
      Sphinx extension/inline style/CSP change. Decision 0052, changelog,
      session log, living docs, and brain updated. Implementation
      sequence `f1c2193` (feature) + `db802f6`/`4c56fb3` (test-only async
      toolbar-menu close race fixes) + `de14766` (test-only code-block
      language popover wait fix after post-promotion `main` CI exposed
      the race; no product behavior change) on `dev`; all three
      workflows green on `de14766` (lint-type-test `51886254008`,
      security `51886253976`, packaging `51886254011`); brain closeout
      committed and `main` fast-forwarded (ff-only) to the final `dev`
      closeout commit.
- [x] Paragraph formatting refinements (0051, 2026-12-25): owner-approved
      editorial feedback 1–5 while M5 remains paused under 0042. Supersedes
      only 0050's deferred Exactly/At least clauses and toolbar/menu/dialog
      clauses; preserves all other 0047/0050 contracts and default metrics.
      Dynamic Add/Remove Space Before/After Paragraph toggles (Remove only
      when every selected block has explicit positive spacing; Add=1rem,
      Remove=explicit 0; mixed normalizes Add then Remove); toolbar order
      Decrease paragraph indent → Special indent quick menu (`None`/`First
      Line`/`Hanging`; None clears, First↔Hanging flips sign preserving
      valid per-block magnitude, absent/invalid defaults 0.5rem, mixed
      inactive) → Increase paragraph indent → Line and paragraph spacing
      menu; standalone dialog button removed (dialog via `Line Spacing
      Options…`); ribbon line menu keeps Theme default + presets
      1/1.15/1.5/2/2.5/3 and clears all three line attrs; Word-style dialog
      modes Theme default/Single/1.5 lines/Double/At least/Exactly/Multiple
      with At enabled for At least/Exactly/Multiple (defaults 1.5rem/
      1.5rem/1) and disabled/implied for fixed presets; canonical
      `lineHeight` kept + mutually exclusive `lineHeightAtLeast`/
      `lineHeightExact` 0.25–4 rem (0.25 steps, 16 classes each; 187 total
      static classes) with fail-loud conflicts/off-grid/wrong-node
      `ConversionError`/422 across canonicalize/import/export/tree
      validation; CSS `Exactly` rem line-height and documented `At least`
      `max(<value>rem, 1.2em)` approximation; alignment applies to all
      selected nested paragraphs/headings in one undoable transaction with
      uniform-only active state/none for mixed; shared `selectedBlocks.ts`.
      Living owner-governed defaults principle in 0051/vision preserving
      body 17px/1.65, headings 1.25/existing margins, paragraph/list/quote
      margins, zero default indent/text-indent, left alignment, Special
      Indent None, theme-default line spacing; new controls opt-in only;
      defaults change only via owner-approved decision/docs/tests/changelog.
      Local gates: backend targeted **350 passed, 6 skipped** with `-W
      error`, ruff/format/mypy strict clean, full local pytest only two
      pre-existing TLS redirect failures; frontend format/lint/typecheck/
      Vitest **13 files / 150 tests**/build/high audit pass; docs validator
      and staging browser pass. Implementation `9e2afa9`; all three
      workflows green on `9e2afa9` (lint-type-test `51742524169`, security
      `51742524173`, packaging `51742524199`); brain closeout committed
      and `main` fast-forwarded (ff-only) to the final `dev` closeout
      commit. No migration/new
      dependency/Sphinx extension/inline style/CSP change. Decision 0051,
      changelog, session log, vision, architecture/technology/threat/
      structure/onboarding/roadmap/history/docs index and brain updated.
- [x] Paragraph formatting (0050, 2026-12-24): owner-approved editorial
      batch for text/paragraph indentation, paragraph spacing, and line
      spacing while M5 remains paused under 0042. Six CSS-native relative
      attrs on `paragraph`/`heading` only (including nested blocks):
      `indentStart`/`indentEnd` 0–6 rem, `textIndent` ±0.25–4 rem,
      `spaceBefore`/`spaceAfter` 0–4 rem (0.25 steps), `lineHeight` 1–3
      (0.05 steps); null/absent normalizes, zero indentation/text-indent
      omitted, explicit zero spacing/`lineHeight: 1` retained; wrong node
      types/invalid values fail loudly `ConversionError`/422 while editor
      preserves invalid values for server rejection. 155 bounded static
      `rst-class` utilities (`p`/`h` encoding) with deterministic combined
      RST/MyST export order (alignment → indentStart → indentEnd →
      textIndent → spaceBefore → spaceAfter → lineHeight), order-independent
      import, section heading classes heading-only, line-block paragraph
      mapping/first-line indent, fail-loud unknown/conflicting/malformed/
      off-grid classes. Published/editor CSS parity for all 155 rules with
      logical inline margins, `text-indent`, unitless line-height, additive
      explicit spacing workaround (zero base margin + block padding;
      explicit 0 clears side; unset keeps theme defaults). Word-like UX:
      Paragraph formatting toolbar group after Text alignment (quick
      decrease/increase indent ±0.5 clamp 0–6, line/paragraph spacing menu
      with theme/presets/Add Space Before/Remove Space After/Options,
      dialog button), Indentation/Spacing dialog with mixed/edit-only/
      blank-vs-zero/Reset/OK/Cancel/Escape/inline-validation/focus/special
      defaults/no alignment duplication, read-only hiding. Vision adds
      aspirational continuous-vs-paginated/page-layout/A4/margins/headers-
      footers/page-breaks/print/PDF direction (not implemented). Local
      gates: backend targeted **283 passed, 6 skipped** with `-W error`,
      ruff/format/mypy strict clean, full local pytest 494 passed/66
      skipped with only the two pre-existing TLS redirect failures;
      frontend format/lint/typecheck/Vitest **13 files / 136 tests**/build/
      high audit pass; docs validator passes; staging browser verified
      quick indent computed style, spacing menu, dialog focus/Hanging
      default/inline error/OK disable, combined RST directive, and
      published CSS parsing (only pre-existing favicon 404 noise).
      Decision 0050, changelog, session log, vision,
      architecture/technology/threat/structure/
      onboarding/roadmap/history/docs index and brain updated. No
      migration/new dependency/Sphinx extension/inline style/CSP change.
      Implementation `25f86b5`; all three workflows green on `25f86b5`
      (lint-type-test `51640730535`, security `51640730622`, packaging
      `51640730521`); brain closeout committed and `main` fast-forwarded
      (ff-only) to the final `dev` closeout commit. M5 remains paused
      under 0042.
- [x] Live code-block highlighting (0049, 2026-12-24; owner ruled
      2026-12-23): server-side Pygments + frontend ProseMirror decorations,
      superseding only 0046's no-live-editor-coloring clause; direct exact
      `Pygments==2.21.0` backend pin (already in locks; no other package
      change); authenticated no-DB `POST /api/v1/highlight` returning inert
      JSON `{text, class}` token segments (exact canonical 41-language
      allowlist, lexer flags preserve source, `ScriptoriumStyle` classes,
      100k cap, 422 rejects, no detection); frontend plugin with 120 ms
      debounce, stale/out-of-order ignore, plain-text fallback,
      language/text/class validation, no request for Code/empty/oversize,
      load/typing/language-change/read-only highlighting, meta-only
      decoration transactions preserving canonical JSON/selection/copy/
      undo-redo/dirty/save, cleanup on destroy; 56 published Pygments
      token selectors mirrored under `.tiptap .sd-cb` with exact
      palette/declaration parity test; published artifacts remain static
      with no API dependency. Local gates: backend targeted **70 passed**
      with `-W error`, ruff/format/mypy strict clean, full local pytest
      427 passed/65 skipped with only the two pre-existing TLS redirect
      failures; frontend **12 files / 111 tests**, format/lint/typecheck/
      build/high audit pass; docs validator passes; staging browser
      verified live highlighted spans/colors match the real published
      Sphinx preview. Decision 0049, changelog, technology/architecture/
      threat/structure/onboarding/roadmap/vision/history/docs index and
      brain updated. No migration/new frontend package; M5 remains paused
      under 0042. Implementation `4baa28f`; all three workflows green on
      `4baa28f` (lint-type-test `51403269016`, security `51403269135`,
      packaging `51403269042`); brain closeout committed and `main`
      fast-forwarded (ff-only) to the final `dev` closeout commit.
- [x] Text alignment (0047, 2026-12-22): owner-approved editorial batch
      (paragraphs/headings incl. nested; four icon-only toolbar buttons
      `Left align`, `Center align`, `Right align`, `Justify` with
      `aria-pressed`/keyboard/focus; local TipTap extension, no new
      dependency); canonical `textAlign` `left|center|right|justify` on
      paragraph/heading only with `left`/null/absent omitted and
      fail-loud `ConversionError`/422 otherwise; exporters recursively
      validate; RST `.. rst-class:: sd-align-*` and MyST fenced
      `{rst-class}` round-trip; `sd-align-left` normalizes to default;
      unknown/conflicting paragraph/heading classes fail loudly while
      unrelated node types keep prior behavior; heading classes from
      section/document/subtitle containers attach to heading only;
      published/editor CSS scoped heading-child-only for section classes;
      disclosed heading-level importer fix beneath document title/
      subtitle. Local gates: backend targeted **216 passed, 5 skipped**,
      ruff/format/mypy strict clean, full local pytest 365 passed/65
      skipped with only the two pre-existing TLS redirect failures;
      frontend format/lint/typecheck/test **11 files / 99 tests**, build,
      high audit pass; browser verified toolbar/aria/active/keyboard/
      focus/nested blocks/Ctrl+S/RST+MyST previews/imports/invalid-class
      422/reload; published artifact computed styles verified scoped
      alignment; docs validator passes. No migration/new package; M5
      remains paused under 0042. Implementation `b47a107` plus test-only CI
      fixes `39c866e` and `abf8ef5`; all three workflows green on
      `abf8ef5` (lint-type-test `51095719004`, security `51095719122`,
      packaging `51095719273`); brain closeout committed and `main`
      fast-forwarded (ff-only) to the final `dev` closeout commit.
- [x] Security dependency update (0048, 2026-12-22): owner-approved full
      parse5 lock bump (8.0.1→8.1.1, entities 9.0.0) and engine set
      update (docutils 0.23.2, myst-parser 5.2.1, markdown-it-py 4.4.0,
      mdit-py-plugins 0.8.0 across app/prod/build locks); build-venv
      proof/tests/probe updated to 0.23.2; audits clean with no
      suppressions; manual probe and local gates pass. Decision 0048,
      changelog, docs/brain updated. Implementation commit `ee29627`; all
      three workflows green on `ee29627` (lint-type-test `51090304709`,
      security `51090304612`, packaging `51090304473`); brain closeout
      committed and `main` fast-forwarded (ff-only) to the final `dev`
      closeout commit. No migration/new direct package; M5 remains paused
      under 0042.
- [x] Code-block language selection (0046, 2026-12-21): curated 41-language
      allowlist + Code with approved labels; 15 source aliases, canonical
      case-insensitive source accept, `text`→Code, `default`/`none`
      rejected, legacy theme `myst` kept; strict canonical/import/export
      validation with fail-loud `422`; central `conversion/languages.py`;
      searchable manual-only editor combobox (`Search languages…`,
      42 options, Code clears, keyboard/focus/read-only) in mirrored
      published `.sd-cb` chrome with copy button and no live syntax
      coloring; theme 41-label parity; direct exact pin of existing
      `@tiptap/extension-code-block@3.32.1`; no migration/new package.
      Local gates: backend targeted **183 passed**, ruff/format/mypy
      clean, full local pytest only two pre-existing TLS redirect
      failures; frontend **10 files / 83 tests** plus format/lint/
      typecheck/build/high audit pass; docs validator passes; browser
      verified chrome/combobox/keyboard/focus/filtering/Code clear/copy/
      read-only/no syntax spans/RST+MyST save with mocked API + real
      converters. Implementation commit `192ae17`; all three workflows
      green on `192ae17` (lint-type-test `50856701860`, security
      `50856701843`, packaging `50856701848`); brain closeout committed
      and `main` fast-forwarded (ff-only) to the final `dev` closeout
      commit. M5 remains paused under 0042.
- [x] Vision documentation (2026-12-21, docs-only): `docs/vision.md`
      recording Microsoft Word-native authoring with Sphinx as the engine,
      translation contract, capabilities through 0045, approved next
      batches (code language, alignment), future directions, guardrails;
      linked from docs index/roadmap/project-details §1/brain; changelog
      + session log. Docs validator passes. Implementation commit
      `5e01385`; all three workflows green on `5e01385` (lint-type-test
      `50847045948`, security `50847045519`, packaging `50847045495`);
      brain closeout committed and `main` fast-forwarded (ff-only) to the
      final `dev` closeout commit. M5 remains paused under 0042.
- [x] Editorial panel feedback batch 3 (0045, 2026-12-20): toolbar order
      Heading level → Paragraph → Admonition; 11 published callout kinds
      with one canonical `admonition` node, editor insert/convert/remove,
      generic title validation, read-only static titles, published-theme
      CSS parity, RST/MyST round-trip incl. nested/list/quote/code/image/
      CJK, import hardening (disabled file insertion/raw, `{eval-rst}`
      rejection, warning-level `>=2` failure, scoped directives), HTTP
      422 canonical/restore errors; no new dependency/migration. Local
      gates: backend targeted **99 passed**, frontend **9 files / 69
      tests**, docs validator passes, browser verified with mocked API +
      real converters. Implementation commit `278b76d`; all three
      workflows green on `278b76d` (lint-type-test `50714172535`,
      security `50714172613`, packaging `50714172529`); brain closeout
      committed and `main` fast-forwarded (ff-only) to the final `dev`
      closeout commit. M5 remains paused under 0042.
- [x] Editorial panel feedback batch 2 (0044, 2026-12-19): standalone
      Paragraph (Pilcrow, `aria-pressed`) button beside icon-only
      `Heading level` H1–H6 menu; dnd-kit pointer/touch tree drag +
      explicit keyboard move mode for chapters/folios with optimistic
      single-PATCH moves/rollback; icon-only `Back to athenaeum` link;
      Athenaeum/Grimoire/chapter/folio vocabulary and approved copy;
      pins `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`,
      `@dnd-kit/utilities@3.2.2`; tests `treeMove.test.ts`,
      `GrimoirePage.test.tsx`, expanded `TreePanel.test.tsx` /
      `EditorSurface.test.tsx`, backend combined reparent+position
      regression. Local gates: frontend **8 files / 53 tests** etc. pass,
      backend ruff/format/mypy + tree tests pass, staging browser
      verified; docs validator passes. M5 remains paused; implementation
      commit `b95c8fb`, all three workflows green on `b95c8fb` (lint-type-test
      `50443638111`, security `50443638824`, packaging `50443638184`);
      brain closeout committed and `main` fast-forwarded (ff-only) to
      final `dev` closeout commit.
- [x] Editorial panel feedback batch 1 (0043, 2026-12-19): distinct inline
      code/code block icons; removed repetitive H1–H3 buttons/native select
      for an icon-only Radix Paragraph + H1–H6 dropdown; heading levels
      1–6; frontend-local byte-identical Inter woff2 + OFL and `.tiptap`
      typography parity with published `.sd-article`; tests
      `EditorSurface.test.tsx` + `typography.test.ts`; local frontend gates
      pass (6 files / 27 tests), staging browser verified, docs validator
      passes. M5 remains paused; implementation commit `e8773eb`, all three
      workflows green on `e8773eb` (lint-type-test `50435326790`, security
      `50435326783`, packaging `50435326787`); brain closeout committed and
      `main` fast-forwarded (ff-only) to final `dev` closeout commit.
- [x] M5 planning/decisions (0042, 2026-12-18): owner approved Q-M5-A…M
      as recommended (Ed25519 offline primary + protected `release`
      Environment signing subkey; `VERSION` + annotated `vX.Y.Z` tags
      with tag==VERSION + env approval, first `v0.1.0`; CycloneDX 1.6
      SBOMs via cyclonedx-py/npm + syft + cyclonedx-cli; Redis RSALv2 +
      blocking license allowlist; GitHub SLSA attestations;
      lintian/rpmlint fail on errors+warnings + expiring allowlist;
      distro baseline amend 0002 → Ubuntu 24.04 LTS, Debian 13, Rocky
      Linux 9/RHEL 9 proxy, Fedora 45 with self-built systemd containers
      + PGDG PG18; GitHub Releases only; amd64 only; `docs/admin/*.md`
      packaged guide; signed `SHA256SUMS` + RPM headers; pinned tools/
      SHA-pinned actions; full matrix every push/PR with caching).
      Recorded in `docs/decisions/0042-m5-signed-packages.md`,
      `docs/roadmap/m5-packaging-plan.md`, 0002 amendment, brain,
      changelog. Docs-only closeout; no code/workflow/pin changes.
      Recorded in commit `557d889`; CI ×3 green on `557d889` (lint-type-test
      `50332503518`, security `50332503382`, packaging `50332503484`);
      `main` fast-forwarded to final `dev` closeout commit.
- [ ] **M5 implementation — PAUSED** (not blocked by a question; owner
      paused to review the already-built editorial panel; feedback
      batches 1–3 (0043–0045), code-block selection (0046), security
      update (0048), text alignment (0047), live code-block highlighting
      (0049), paragraph formatting (0050), paragraph formatting
      refinements (0051), paragraph formatting toolbar corrections
      (0052), and editorial UI feedback corrections (0053) are complete;
      await explicit
      owner resume). Resume
      from `docs/roadmap/m5-packaging-plan.md` + decision 0042 after
      owner-side GitHub `release` Environment, signing subkey, public
      key/fingerprint, and `v*` tag protection are confirmed. Then:
      implement workstreams 1–9 (version/trigger, package build,
      signing/release, SBOM+license gate, provenance, lintian/rpmlint,
      clean-install matrix, admin guide, tests/docs), update brain/
      changelog same commit, local gates + CI ×3 green, ff-only `main`.
- [x] Page-level path aliases (0041, 2026-12-18): automatic transactional
      alias history for node/grimoire path edits, `latest`/`stable`
      relative `308` fallback with real-file priority/auth/same-artifact
      target checks/0036 headers, immutable numbered builds, backup/restore/
      CLI verify support, rename hint copy only; migration `0011pagealiases`;
      decision 0041 + plan + docs/brain/tests. Local fresh-schema gates
      green (backend 253 passed, frontend 20 tests); implementation
      `4e1bf16`, CI-discovered ruff-format fix `0a4685f`; CI ×3 green on
      `0a4685f` (lint `50311900386`, security `50311900387`, packaging
      `50311900376`); `main` fast-forwarded to final `dev` closeout.
- [x] Security baseline lock fixes (2026-12-18): owner approved minimal
      backend dev-lock and frontend audit fixes; frozen stack unchanged;
      remaining moderate minimatch advisory documented.
- [x] Server move/first-run provisioning + built-in TLS (0040): owner
      rulings A1–M1 + revised F + O1; shared config loader, full CLI
      (`setup`, `migrate`, `user create/list`, `backup export`,
      `restore`, `verify`, `tls …`), strict-name move restore, native
      HTTPS + HTTP→HTTPS 308, local CA lifecycle/import/renew/rollback/
      prune/HSTS, ownership/sandbox packaging, tests, runbooks, decision
      0040, and `docs/history/`. Implementation `f7f6d06`; first CI run
      found a test-isolation defect, fixed in `09850d6`; CI ×3 green and
      `main` fast-forwarded to the final `dev` closeout commit.
- [ ] M5 implementation — approved in 0042, paused (see above); do not
      implement before owner resumes after the editorial-panel review.
- Dedicated SEO phase plan (owner-requested; per-Athenaeum editorial
  controls; no implementation before plan + rulings). Q-EDITOR-1 remains
  open/non-blocking. The editorial panel UI itself was built in 0038;
  only the per-Athenaeum SEO controls are future.

## Todo (next phases)
- [ ] Native tables Phase 1 (decision 0057, approved architecture;
      BLOCKED on Q-TABLE-C owner approval of exact sizing
      grids/bounds, caption limit, metadata keys/grammar, static `sd-*`
      class tokens, alignment domain): implement core rectangular rich
      tables in slices — canonical schema/validation + RST/MyST
      `list-table` conversion and reserved `sd-cell` metadata comments;
      consolidated `scriptorium_theme` Sphinx extension/one HTML5
      translator (preserve list contracts) with semantic accessible
      CSP-safe static HTML/CSS and D14 `baseline` → `middle`; official
      TipTap table packages 3.32.1 + local canonical extension/NodeView/
      resizing/cell-shift deletion; Word-like insert picker/contextual
      toolbar/context menu/hover handles/properties+delete dialogs/
      keyboard/accessibility; full tests/Playwright/axe/docs/CI. Full
      plan: `docs/roadmap/native-tables-plan.md`.
- [ ] Native tables Phase 2 (decision 0057, REQUIRED; BLOCKED on
      Q-TABLE-B owner approval): named/previewed table-style library
      with style options, row/column banding, table/cell border
      presets/controls, cell margins/padding — theme-token driven, no
      free colour choice; exact catalog/presets/grids/source encoding/UI
      must be approved before implementation.
- [ ] Native tables Phase 3 (decision 0057, MANDATORY committed
      follow-on; BLOCKED on Q-TABLE-A owner ruling): spans (`colspan`/
      `rowspan` mechanism) and merge/split user operations. Open MyST
      span adaptation research immediately after Phase 1 is green;
      options include RST-only spans via grid tables
      (`morecols`/`morerows`), Scriptorium-specific MyST encoding/
      directive, or valid-but-non-portable metadata; RST must have
      merge/split if MyST is not viable. Cannot be silently dropped.
- [ ] Native tables Phase 4 (decision 0057; BLOCKED on a separate
      owner-approved editorial colour system): cell shading/backgrounds,
      user-selected text colours, border colours, palette selection.
      Do not invent a table-specific colour system.
- [ ] No other editorial feedback batch beyond 0056 (batches 0043–0047,
      security update 0048, live code-block highlighting 0049, paragraph
      formatting 0050, refinements 0051, toolbar corrections 0052,
      editorial UI feedback corrections 0053, ordered/unordered list
      style library 0054, list rendering refinements 0055, and unified
      list marker layout 0056 implemented; 0057 native tables is
      docs-only approval awaiting Q-TABLE-C) is approved; await owner
      direction. Keep M5 paused until the owner explicitly resumes it.
- [ ] M5 implementation (approved 0042; paused pending editorial-panel
      review): signed package pipeline + hardening + admin guide per
      `docs/roadmap/m5-packaging-plan.md`.
- [ ] Dedicated SEO phase: owner requested a structured, detailed plan;
      every SEO feature/attribute must be per-Athenaeum editorial-panel
      controllable. Do not implement before plan + owner rulings.
- [ ] Distribution phase (Q-DIST-A…D) + React shell format — concepts
      ratified in 0026, presented before implementation. Sequencing after
      URL durability/SEO not yet ruled.

- [x] Backup/restore phase (0039): owner rulings A1/B3/C1/D1/E1;
      Editorial + Full export (ZIP/`.tar.gz`), validation-before-write
      restore, numbered `/b/{n}/` durability, name reclaim/suffix,
      media URL rewrite, Full Celery jobs + single-use download, worker
      dispatch repair, frontend panel, migration 0010, docs/brain.
      Pushed `31ac99d`; CI-discovered media-build fix `55276ff`; CI ×3
      green.
- [x] Server move/first-run provisioning + built-in TLS (0040): see
      above. Implementation `f7f6d06` + CI-isolation fix `09850d6`;
      CI ×3 green; `main` identical at the final closeout commit.

- [x] M4-C3.5 code tranche: theme package + sourcegen + runner +
      loader (75/36 before feedback pass) + offline-but-real
      regression + AA contrast tests — committed in the `b15446f` stack
- [x] 0032 third feedback batch (2026-10-23/24): unified first-party
      search (phrase-first/all-word/full-page), dialog centring + x,
      clear-only field, weight 800, `#D8E7DD` inline, split toggles,
      scrollspy title, island contract, link crawl, h2 `base_level`
      fix — committed/pushed in `b15446f`; suite 80/36 at that point;
      preview #5 approved
- [x] M4-C3.5 preview #1 owner review + seven rulings (decision 0029,
      2026-10-22): all approved; Tabler kept ("Tabler it is"); credit
      holder = librarian display name; date = engine last-updated
- [x] Owner ruled the theme 2026-10-21 (decision 0027): Scriptorium's
      own from-scratch theme, full engine inheritance, engine-JS
      vendoring + pinned DOM contracts — record tranche committed
      (OPEN-QUESTIONS Q-C3.5-A resolved; brief delivered for the
      external design consult)
- [x] Design consult received 2026-10-21/22; owner approved the full
      design-baseline sheet 2026-10-22 (decision 0028): Tabler inline
      sprite, custom Pygments style, first-party copy script (0027 JS
      clause amended), zero extensions v1, fixed scheme, no logo v1;
      exceptions ruled: 11-anchor per-type callout palette (blue/violet,
      body ink uniform) + all-caps bold verdigris category labels —
      record tranche committed
- [x] Owner ruled M4 C2/C3 edge cases A/A/A 2026-10-21 (E1 422-empty,
      E2 skip+note, E3 409-serialization) — recorded 0026 §Edge rulings
- [x] Owner ruled typography 2026-10-23 (decision 0030): vendored
      Inter (Option B, sans "Notion look", Google Fonts source),
      fallback = ruled UI sans stack; RTD chain considered + dropped —
      record tranche committed with this sync
- [x] M4-C2: deterministic sourcegen + 14 offline tests (3a15b52, ×3)
- [x] M4-C3: runner + Celery + build endpoints (c6c407d → fadef93 →
      1e1637e, ×3): E1/E3 live, numbering, artifact bytes, visibility,
      failed-run crash log, migration roundtrip vs library-era rows

## Done
- [x] M4-C1: decision 0026 + migration 0006 (build_number per-athenaeum,
      athenaeum FK, grimoire_key relaxed; legacy rows untouched) — staged
- [x] M0 locks + technology/*.md (requirements.lock, package-lock.json)
- [x] M1 migrations + RBAC + IDOR tests (2539391)
- [x] M2: 0017 record (ba153e9), refresh store (d5fb5cc), conversion (be1a220)
- [x] M3 C1: 0018 record + grimoire rename + categories schema (c26cd7e)
- [x] M3 C2: auth/session endpoints + live API tests (aee1872)
- [x] M3 C2.5: decision 0019 + login rate limiter (a6c17bb, green ×3)
- [x] M3 C3: categories/grimoires/members endpoints + audit (d62784e)
- [x] Owner call: 0020 athenaeum layer (Q-M3-9…13=A) approved 2026-10-21
- [x] M3 C3.5: migration 0004 + athenaeum router + re-homing + move + tests
      (4b57c82 + CI fixes 30dd8b4/b6a453d — green ×3)
- [x] M3 C3.6: renamable slugs everywhere (0021; 9fe1280 green ×3)
- [x] M3 C3.7: folio/chapter vocabulary + migration 0005 (0022; ab688dc green ×3)
- [x] M3 C4: tree endpoints, D1/D2 rulings (0023; 3fbe4f8 + fix-ups, green ×3)
- [x] M3 C5: folio documents, concurrency/import/history (0024; green ×3)
- [x] Owner ruled Q-M3-16a–e 2026-10-21 (duplication design)
- [x] M3 C6: grimoire duplication (0025) — staged with this sync
- [x] M3 COMPLETE 2026-10-21: C1–C6 green ×3; duplication fix-ups landed
      (owner membership + copy's own v1 history trace); Q-M3-16a–e closed
- [x] Owner rulings 2026-10-21: D0=B renamable slugs (0021), grimoire-slug
      0018-amendment, single section membership confirmed, chapters (0022),
      duplication phase (Q-M3-16 later), D1=A/D2=A tree semantics
- [x] Q1–Q23 (2026-10-16); Q-M2-1/2 (2026-10-19); Q-M3-1…8 + Q-002 (2026-10-20);
      Q-M3-9…13 (2026-10-21)

## Blocked
- Native tables Phase 1: blocked on owner approval of Q-TABLE-C (Phase 1
  concrete contract values/names); no Phase 1 code before approval.
- Native tables Phase 2: blocked on owner approval of Q-TABLE-B (style/
  banding/border/padding specification).
- Native tables Phase 3: blocked on Q-TABLE-A (MyST span adaptation
  research + owner ruling); RST grid tables proven viable as floor;
  research opens after Phase 1 green.
- Native tables Phase 4: blocked on a deliberate owner-approved editorial
  colour system.
- M5 implementation remains paused under decision 0042 pending owner
  resumption.
