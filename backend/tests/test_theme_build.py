"""M4-C3.5 theme regression tests (decisions 0027/0028, amended 0029–0032).

The runner test executes the actual sandboxed build (subprocess, `-W`,
RLIMITs, whitelisted env) with the test interpreter as build python —
no DB, no network. It pins the artifact physiology:

- the own from-scratch theme (no parent-theme leakage in `_static`),
- vendored engine JS (byte-identical to the pinned engine, 0027),
- engine-generated `pygments.css` from the custom style module (0028 ②A),
- the first-party search page/dialog contract (0032), genindex, sidebar
  tree, and **every internal link resolves to a real file** (the 0032
  link-integrity crawl — the batch-#1 404/directory-listing class of bug
  can never ship silently again).
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import uuid
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, ClassVar
from urllib.parse import unquote, urlsplit

import pytest
import sphinx

from app.conversion.tiptap import BULLET_LIST_STYLES, FORMAT_CLASS_TABLE
from app.highlighting import highlight_segments
from app.sphinx.runner import RunnerConfigError, _materialize, run_build
from app.sphinx.sourcegen import SitePlan, SnapshotNode, StagedBook, plan_site


class _LinkCollector(HTMLParser):
    """Collect every href/src in one artifact page (link-integrity crawl)."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.targets: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for name, value in attrs:
            if name in {"href", "src"} and value:
                self.targets.append(value)


class _PagerPlacement(HTMLParser):
    """0034: prove the pager is a child of the article column, not the page."""

    _VOID: ClassVar[set[str]] = {
        "area",
        "base",
        "br",
        "col",
        "embed",
        "hr",
        "img",
        "input",
        "link",
        "meta",
        "param",
        "source",
        "track",
        "wbr",
    }

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.main_depth: int | None = None
        self.pager_found = False
        self.pager_in_main = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        classes = (dict(attrs).get("class") or "").split()
        if "sd-reading-main" in classes:
            self.main_depth = len(self.stack)
        if "sd-pager" in classes:
            self.pager_found = True
            self.pager_in_main = self.main_depth is not None
        if tag not in self._VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag: str) -> None:
        if tag in self._VOID:
            return
        if self.stack and self.stack[-1] == tag:
            self.stack.pop()
        if self.main_depth is not None and len(self.stack) == self.main_depth:
            self.main_depth = None


class _PublishedTokenChars(HTMLParser):
    """Collect per-character CSS classes from published highlight HTML."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._stack: list[tuple[str, ...]] = []
        self.chars: list[tuple[str, tuple[str, ...]]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "span":
            classes = tuple(sorted((dict(attrs).get("class") or "").split()))
            self._stack.append(classes)

    def handle_endtag(self, tag: str) -> None:
        if tag == "span" and self._stack:
            self._stack.pop()

    def handle_data(self, data: str) -> None:
        classes = self._stack[-1] if self._stack else ()
        for ch in data:
            self.chars.append((ch, () if ch == "\n" else classes))


def _highlight_chars(
    tokens: list[dict[str, str | None]],
) -> list[tuple[str, tuple[str, ...]]]:
    chars: list[tuple[str, tuple[str, ...]]] = []
    for token in tokens:
        classes = tuple(sorted((token["class"] or "").split()))
        for ch in token["text"] or "":
            chars.append((ch, () if ch == "\n" else classes))
    return chars


def _broken_internal_links(artifact: Path) -> list[str]:
    """Resolve every artifact-local href/src; return the dangling ones.

    0032 ⑤: the crawler is deliberately dumb and total — any internal
    link that does not land on a FILE fails the build test. That covers
    the old suffix-less grimoire href (404) and a chapter href that the
    dev server answered with a directory listing.
    """
    broken: list[str] = []
    for page in sorted(artifact.rglob("*.html")):
        collector = _LinkCollector()
        collector.feed(page.read_text())
        for raw in collector.targets:
            parts = urlsplit(raw)
            if parts.scheme or parts.netloc or not parts.path:
                continue  # external, mailto:, data:, fragment-only
            target = (page.parent / unquote(parts.path)).resolve()
            if (
                artifact.resolve() not in target.parents
                and target != artifact.resolve()
            ):
                broken.append(
                    f"{page.relative_to(artifact)} -> {raw} (escapes artifact)"
                )
            elif not target.is_file():
                kind = "directory" if target.is_dir() else "missing"
                broken.append(f"{page.relative_to(artifact)} -> {raw} ({kind})")
    return broken


def para(text: str) -> dict[str, Any]:
    return {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": text}],
            }
        ],
    }


def code_doc() -> dict[str, Any]:
    return {
        "type": "doc",
        "content": [
            {
                "type": "codeBlock",
                "attrs": {"language": "python"},
                "content": [
                    {"type": "text", "text": "def flame(x):\n    return x + 1\n"}
                ],
            }
        ],
    }


def _plan(*, site_id: str = "athos", custom_css: str | None = None) -> SitePlan:
    letters = StagedBook(
        slug="letters",
        title="Letters",
        source_format="rst",
        nodes=(
            SnapshotNode(
                id="one", kind="folio", slug="one", title="One", tiptap=code_doc()
            ),
        ),
        category_label="Correspondence",
    )
    inquiry = StagedBook(
        slug="inquiry",
        title="Inquiry",
        source_format="myst",
        nodes=(
            SnapshotNode(
                id="hd",
                kind="folio",
                slug="hd",
                title="Hypothesis",
                tiptap=para("claims"),
            ),
        ),
        category_label=None,
    )
    return plan_site(
        "Athos",
        [letters, inquiry],
        site_credit="Alsechemist",
        site_id=site_id,
        custom_css=custom_css,
    )


def test_materialize_stages_theme_style_and_engine_js(tmp_path: Path) -> None:
    """The staged workspace carries the theme, the style module, vendored JS."""
    ws = tmp_path / "ws"
    _materialize(ws, _plan(), Path(sys.executable))

    theme = ws / "theme" / "scriptorium"
    for name in (
        "theme.conf",
        "layout.html",
        "page.html",
        "search.html",
        "genindex.html",
    ):
        assert (theme / name).is_file()
    static = theme / "static"
    assert (static / "scriptorium.css").is_file()
    assert (static / "scriptorium.js").is_file()
    fonts = static / "fonts"  # 0030: vendored Inter faces + their OFL text
    assert (fonts / "inter-latin.woff2").is_file()
    assert (fonts / "inter-latin-italic.woff2").is_file()
    assert (fonts / "OFL-Inter.txt").is_file()

    # Pygments style module beside conf.py (`scriptorium_style.ScriptoriumStyle`)
    style = ws / "scriptorium_style.py"
    assert style.is_file()
    assert "class ScriptoriumStyle" in style.read_text()

    # First-party list extension materialized beside conf.py (0054)
    lists = ws / "scriptorium_lists.py"
    assert lists.is_file()
    assert "def setup" in lists.read_text()

    # vendored engine assets: byte-identical to the build interpreter's engine
    engine_static = (
        Path(sphinx.__file__).resolve().parent / "themes" / "basic" / "static"
    )
    for name in (
        "doctools.js",
        "searchtools.js",
        "sphinx_highlight.js",
        "documentation_options.js.jinja",
        "language_data.js.jinja",
    ):
        assert (static / name).read_bytes() == (engine_static / name).read_bytes()


def test_materialize_copies_media_and_rejects_unsafe_paths(
    tmp_path: Path,
) -> None:
    source = tmp_path / "dot.png"
    source.write_bytes(b"\x89PNG\r\n\x1a\n")
    ws = tmp_path / "ws"
    _materialize(
        ws,
        _plan(),
        Path(sys.executable),
        # Content stores the canonical site-root URL; Sphinx resolves the
        # leading slash against the source dir (the live build path).
        {"/_static/media/asset.png": source},
    )
    assert (ws / "_static" / "media" / "asset.png").read_bytes() == (
        source.read_bytes()
    )

    with pytest.raises(RunnerConfigError, match="unsafe media path"):
        _materialize(
            tmp_path / "unsafe",
            _plan(),
            Path(sys.executable),
            {"../escape.png": source},
        )
    with pytest.raises(RunnerConfigError, match="unsafe media path"):
        _materialize(
            tmp_path / "unsafe-root",
            _plan(),
            Path(sys.executable),
            {"/_static/media/../../escape.png": source},
        )
    with pytest.raises(RunnerConfigError, match="media file missing"):
        _materialize(
            tmp_path / "missing",
            _plan(),
            Path(sys.executable),
            {"/_static/media/asset.png": tmp_path / "nope.png"},
        )


def test_materialize_engine_missing_fail_loud(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A wrong/absent engine location fails loud (contracts bump together)."""
    plan = _plan()

    fake = tmp_path / "fakepy"
    fake.write_text("#!/bin/sh\necho /tmp/opencode/theme-test/nowhere\n")
    fake.chmod(0o755)
    with pytest.raises(RunnerConfigError, match="is missing"):
        _materialize(tmp_path / "ws", plan, fake)

    broken = tmp_path / "brokenpy"
    broken.write_text("#!/bin/sh\necho cannot import >&2\nexit 3\n")
    broken.chmod(0o755)
    with pytest.raises(RunnerConfigError, match="cannot import Sphinx"):
        _materialize(tmp_path / "ws2", plan, broken)


def test_run_build_with_canonical_media_url(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A canonical ``/_static/media/...`` image builds and lands in the artifact."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))

    media_id = uuid.uuid4()
    url = f"/_static/media/{media_id}.png"
    source = tmp_path / "dot.png"
    source.write_bytes(b"\x89PNG\r\n\x1a\n")
    book = StagedBook(
        slug="media-book",
        title="Media book",
        source_format="rst",
        nodes=(
            SnapshotNode(
                id="one",
                kind="folio",
                slug="one",
                title="One",
                tiptap={
                    "type": "doc",
                    "content": [
                        {"type": "image", "attrs": {"src": url, "alt": "dot"}},
                    ],
                },
            ),
        ),
        category_label=None,
    )
    plan = plan_site("Athos", [book], site_id="athos")
    outcome = run_build(
        plan, uuid.uuid4(), uuid.uuid4(), 1, site_id="athos", media={url: source}
    )
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )

    artifact = Path(str(outcome.artifact_path)) / "html"
    page = (artifact / "media-book" / "one.html").read_text(encoding="utf-8")
    assert "<img" in page
    assert list(artifact.rglob("*.png")), "media bytes are missing from the artifact"


def test_run_build_theme_artifact(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Offline-but-real: one sandboxed build; the artifact physiology."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))

    outcome = run_build(_plan(), uuid.uuid4(), uuid.uuid4(), 1, site_id="athos")
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )

    artifact_dir = Path(str(outcome.artifact_path))
    manifest = json.loads((artifact_dir / "manifest.json").read_text())
    assert manifest["format"] == "scriptorium-artifact@1"
    assert manifest["site_id"] == "athos"
    assert manifest["custom_css"] is None
    assert len(manifest["csp"]["script_hashes"]) == 2
    assert "index.html" in manifest["files"]

    artifact = artifact_dir / "html"
    static = artifact / "_static"

    # own theme + engine-emitted assets; no parent CSS sneaks in
    assert {p.name for p in static.glob("*")} == {
        "scriptorium.css",
        "scriptorium.js",
        "fonts",  # 0030 — vendored Inter woff2 files live under this dir
        "doctools.js",
        "searchtools.js",
        "sphinx_highlight.js",
        "documentation_options.js",  # rendered from the vendored .jinja
        "language_data.js",  # rendered from the vendored .jinja
        "base-stemmer.js",  # emitted by the search module
        "english-stemmer.js",
        "pygments.css",
    }
    fonts = static / "fonts"
    assert {p.name for p in fonts.glob("*")} == {
        "inter-latin.woff2",
        "inter-latin-italic.woff2",
        "OFL-Inter.txt",  # full OFL text vendored beside the faces
    }
    theme_css = (static / "scriptorium.css").read_text()
    assert "@font-face" in theme_css
    assert "fonts/inter-latin.woff2" in theme_css
    assert '--sd-font-body: "Inter", system-ui' in theme_css  # 0030 override
    # 0031/0032 rulings, pinned at the stylesheet level:
    assert "--sd-col-wide" not in theme_css  # fluid width (no column cap)
    assert "font-weight: 800" in theme_css  # content headings (0032 ⑦)
    assert "--sd-code-inline-bg: #D8E7DD" in theme_css  # darker inline (0032 ⑥)
    assert "--sd-adm-rule: #6E2142" in theme_css  # wine/plum danger
    assert "a.reference.download" in theme_css  # the download chip
    assert "sd-dlg" in theme_css  # the search dialog surface
    assert ".sd-reading-main { min-width: 0; }" in theme_css  # 0034 pager column
    assert "html.sd-panel-pending-off .sd-shell" in theme_css  # pre-paint collapse
    assert "top: 50%;" in theme_css and "translate(-50%, -50%)" in theme_css
    assert "sd-res-book" in theme_css  # shared chip, dialog + page (0032 ②)
    theme_js = (static / "scriptorium.js").read_text()
    assert "sd-dlg" in theme_js  # the first-party search dialog (0031 ①)
    assert "sd-dlg-close" in theme_js  # Tabler x close (0032 ⑦)
    assert "sd-i-check" in theme_js  # copy → check success glyph (0031 ②)
    assert "sd-panel-open" in theme_js  # panel collapse persistence
    assert "sd-search-clear" in theme_js  # clear-only control (0032 ④)
    assert 'placeholder="Search the library"' in theme_js  # dialog unchanged (0034)
    assert "languageFromClass" in theme_js  # 0034 outer-wrapper label fix
    assert 'classList.remove("sd-panel-pending-off")' in theme_js  # 0034 follow-up
    assert "search.html?q=" in theme_js or '?q=" + encodeURIComponent' in theme_js
    assert "sd-res-mark" in theme_js  # all-word highlight in both surfaces
    assert 'article.querySelector("h1")' in theme_js  # scrollspy title (0032 ⑨)
    options_js = (static / "documentation_options.js").read_text()
    assert "DOCUMENTATION_OPTIONS" in options_js
    assert "NAVIGATION_WITH_KEYS: false" in options_js
    pygments_css = (static / "pygments.css").read_text()
    assert "var(--sd-syn-kw,#4FB39A)" in pygments_css
    assert "var(--sd-syn-com,#7E9486)" in pygments_css
    assert "italic" in pygments_css

    # index renders the shell: topbar, tree, sprite markers, our assets
    index = (artifact / "index.html").read_text()
    assert 'data-content_root="' in index
    assert 'data-sd-athenaeum="athos"' in index
    assert "style=" not in index  # E2: no inline style attributes
    assert 'class="sd-sidebar"' in index
    assert 'class="sd-cat-label">Correspondence<' in index  # ruled exception B
    assert 'href="#sd-i-book"' in index
    assert '<use href="#sd-i-file-text"' in index
    assert "_static/scriptorium.css" in index
    assert "_static/scriptorium.js" in index
    assert "genindex.html" in index

    # engine auto-scripts reach every page through the asset list
    assert "_static/doctools.js" in index
    assert "_static/documentation_options.js" in index
    assert "_static/sphinx_highlight.js" in index

    # 0029 shell rulings: footer bar gone, Index centered under the
    # search form, the decoration island, and the credit block
    assert "sd-foot" not in index
    assert 'class="sd-side-links"' in index
    assert "&copy; Copyright by Alsechemist." in index
    assert "Last updated on " in index  # html_last_updated_fmt (0029)
    assert ">Compiled by Scriptorium.</span>" in index
    assert 'id="sd-map"' in index
    # 0032 ①: the island is explicitly namespaced and parseable; the
    # pre-fix raw map made every grimoire chip icon-only
    island_match = re.search(
        r'<script type="application/json" id="sd-map">(.*?)</script>', index
    )
    assert island_match is not None
    island = json.loads(island_match.group(1))
    assert island["books"]["letters"] == {
        "label": "Correspondence",
        "title": "Letters",
    }

    # 0032 ④/⑧: own clear control in the panel field (type=text removes
    # the native glyph), the collapse control beside it, and the expand
    # control in the top bar
    assert 'class="sd-side-head"' in index
    assert 'class="sd-search-clear"' in index
    assert 'type="text" name="q"' in index
    assert 'placeholder="Search"' in index  # 0034: panel placeholder only
    assert 'placeholder="Search the library"' not in index
    # 0034 follow-up: the persisted collapse state is applied in <head>,
    # before the shell exists, so the first paint cannot flash expanded.
    assert "sd-panel-pending-off" in index
    assert index.find("sd-panel-pending-off") < index.find("</head>")
    assert index.find("sd-panel-pending-off") < index.find('class="sd-shell"')
    assert '<use href="#sd-i-x">' in index
    assert "sd-panel-collapse" in index
    assert "sd-panel-expand" in index

    # 0031 shell rulings: the reworked sidebar book row — the grimoire
    # row opens the beginning (its first content-bearing folio), never
    # the master; the master stays reachable only off the landing's
    # visible toctree and the pager chain (both engine-native, both
    # outside the panel)
    assert 'href="letters/one.html"' in index  # sidebar book row (first leaf)
    load_angle = index.find("sd-tree")
    assert 'href="letters/one.html"' in index[load_angle:]

    # hidden staged toctrees (0031 ⑦): the master page exists as the
    # hierarchy holder; the tree renders EMPTY in the article (the
    # engine emits an empty wrapper div for hidden toctrees, no links)
    assert (artifact / "letters" / "index.html").is_file()
    page_master = (artifact / "letters" / "index.html").read_text()
    assert "toctree-wrapper" in page_master  # engine keeps an empty holder
    assert "toctree-l1" not in page_master  # …but the list is gone
    assert (
        "<li"
        not in page_master[page_master.find("sd-article") : page_master.find("sd-toc")]
    )
    assert (artifact / "inquiry" / "index.html").is_file()

    # a content page: role="main" article, aligned trail, highlight spans
    page = (artifact / "letters" / "one.html").read_text()
    assert 'role="main"' in page
    assert 'class="sd-article"' in page
    assert "sd-trail-parent" in page  # breadcrumb chain carries the book
    assert 'href="index.html" class="sd-trail-parent"' in page  # 9.1 pathto
    assert 'class="k"' in page  # custom style spans (keyword role)
    assert 'class="nf"' in page  # function role
    assert 'class="highlight-python' in page  # 0046 language class survives
    assert '<div class="highlight">' in page  # published Pygments wrapper
    # 0049: live endpoint token classes match the published Sphinx spans
    # character-for-character (newlines are unspanned in published HTML).
    published_match = re.search(
        r'<div class="highlight">.*?<pre>(.*?)</pre>', page, re.DOTALL
    )
    assert published_match is not None
    published_tokens = _PublishedTokenChars()
    published_tokens.feed(published_match.group(1))
    published_code = "def flame(x):\n    return x + 1\n"
    assert _highlight_chars(highlight_segments("python", published_code)) == (
        published_tokens.chars
    )
    assert "<details" in page  # collapsible sidebar tree

    # 0029 reading layout: wide left article + hierarchical On-This-Page
    # rail (engine local toc) + the ruled green Previous/Next pager
    assert 'class="sd-reading"' in page
    assert 'class="sd-reading-main"' in page  # 0034 article column wrapper
    assert 'class="sd-toc"' in page
    assert ">On This Page<" in page
    assert "sd-pager-prev" in page and "sd-pager-next" in page
    assert "<span>Previous</span>" in page  # pager labels are exact (0029)
    assert "<span>Next</span>" in page
    assert 'aria-label="Adjacent pages"' in page
    placement = _PagerPlacement()
    placement.feed(page)
    assert placement.pager_found
    assert placement.pager_in_main, "pager must live in the article column (0034)"

    # myst book coexists: md page served through myst_parser
    assert (artifact / "inquiry" / "hd.html").is_file()
    myst = (artifact / "inquiry" / "hd.html").read_text()
    assert 'role="main"' in myst
    assert "claims" in myst

    # search page: first-party takeover (0032 ②) — same core as the
    # dialog, `?q=` deep link, the engine's result renderer is GONE
    search = (artifact / "search.html").read_text()
    for marker in (
        'name="q"',
        'id="search-results"',
        "sd-searchpage-form",
        "sd-searchpage-lede",
        "_static/language_data.js",
        'id="sd-map"',
        "the whole sentence",
    ):
        assert marker in search
    assert "_static/searchtools.js" not in search
    assert 'id="search-progress"' not in search
    assert 'class="admonition warning"' in search  # no-JS notice survives
    assert 'searchindex.js" defer="defer"' in search  # root-relative, deferred
    assert (artifact / "searchindex.js").is_file()

    # generated index is plain HTML
    gen = (artifact / "genindex.html").read_text()
    assert "Index" in gen
    assert "sd-genindex" in gen

    # 0032 ⑤: every internal href/src in the whole artifact resolves to a
    # real FILE. This is the regression gate for the batch-#1 404/
    # directory-listing class (suffix-less grimoire/chapter hrefs).
    broken = _broken_internal_links(artifact)
    assert not broken, "\n".join(broken)

    # ok ⇒ workspace removed, log stored in the artifact
    builds_root = tmp_path / "builds"
    assert not any(builds_root.iterdir())
    assert (Path(str(outcome.artifact_path)) / "build.log").is_file()


def _callout_doc() -> dict[str, Any]:
    labels = {
        "note": "Note",
        "seealso": "See also",
        "tip": "Tip",
        "hint": "Hint",
        "important": "Important",
        "attention": "Attention",
        "caution": "Caution",
        "warning": "Warning",
        "danger": "Danger",
        "error": "Error",
    }
    content: list[dict[str, Any]] = []
    for kind in (*labels, "admonition"):
        attrs: dict[str, Any] = {"kind": kind}
        if kind == "admonition":
            attrs["title"] = "Custom title"
        content.append(
            {
                "type": "admonition",
                "attrs": attrs,
                "content": [
                    {
                        "type": "paragraph",
                        "content": [{"type": "text", "text": f"{kind} body"}],
                    }
                ],
            }
        )
    return {"type": "doc", "content": content}


def test_run_build_renders_all_admonition_kinds(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Both source formats stage all 11 callouts with titles and the theme."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))
    books = [
        StagedBook(
            slug=f"{fmt}-callouts",
            title=f"{fmt} callouts",
            source_format=fmt,
            nodes=(
                SnapshotNode(
                    id="one",
                    kind="folio",
                    slug="one",
                    title="One",
                    tiptap=_callout_doc(),
                ),
            ),
            category_label=None,
        )
        for fmt in ("rst", "myst")
    ]
    plan = plan_site("Athos", books, site_id="athos")
    outcome = run_build(plan, uuid.uuid4(), uuid.uuid4(), 1, site_id="athos")
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )
    artifact = Path(str(outcome.artifact_path)) / "html"
    labels = {
        "note": "Note",
        "seealso": "See also",
        "tip": "Tip",
        "hint": "Hint",
        "important": "Important",
        "attention": "Attention",
        "caution": "Caution",
        "warning": "Warning",
        "danger": "Danger",
        "error": "Error",
    }
    for fmt in ("rst", "myst"):
        page = (artifact / f"{fmt}-callouts" / "one.html").read_text()
        for kind, label in labels.items():
            assert re.search(
                rf'class="[^"]*\badmonition\b[^"]*\b{kind}\b[^"]*"', page
            ), f"{fmt}: missing {kind} admonition container"
            assert f'<p class="admonition-title">{label}</p>' in page, (
                f"{fmt}: missing fixed title {label}"
            )
            assert f"{kind} body" in page
        assert re.search(r'class="[^"]*\badmonition\b[^"]*"', page), (
            f"{fmt}: missing generic admonition"
        )
        assert '<p class="admonition-title">Custom title</p>' in page
        assert "admonition body" in page
    theme_css = (artifact / "_static" / "scriptorium.css").read_text()
    assert ".admonition-title::before" in theme_css
    assert "--sd-adm-icon" in theme_css
    assert ".admonition.danger" in theme_css


def _alignment_doc() -> dict[str, Any]:
    return {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "attrs": {"textAlign": "center"},
                "content": [{"type": "text", "text": "center para"}],
            },
            {
                "type": "paragraph",
                "attrs": {"textAlign": "justify"},
                "content": [{"type": "text", "text": "justify para"}],
            },
            {
                "type": "paragraph",
                "attrs": {"textAlign": "center"},
                "content": [
                    {"type": "text", "text": "line one"},
                    {"type": "hardBreak"},
                    {"type": "text", "text": "line two"},
                ],
            },
            {
                "type": "heading",
                "attrs": {"level": 2, "textAlign": "right"},
                "content": [{"type": "text", "text": "Right heading"}],
            },
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": "section body"}],
            },
            {
                "type": "paragraph",
                "attrs": {"textAlign": "center"},
                "content": [{"type": "text", "text": "nested aligned para"}],
            },
        ],
    }


def test_run_build_renders_text_alignment_and_scoped_theme_css(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Aligned paragraphs/headings publish classes; section CSS stays heading-only."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))
    books = [
        StagedBook(
            slug=f"{fmt}-align",
            title=f"{fmt} align",
            source_format=fmt,
            nodes=(
                SnapshotNode(
                    id="one",
                    kind="folio",
                    slug="one",
                    title="One",
                    tiptap=_alignment_doc(),
                ),
            ),
            category_label=None,
        )
        for fmt in ("rst", "myst")
    ]
    plan = plan_site("Athos", books, site_id="athos")
    outcome = run_build(plan, uuid.uuid4(), uuid.uuid4(), 1, site_id="athos")
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )
    artifact = Path(str(outcome.artifact_path)) / "html"
    for fmt in ("rst", "myst"):
        page = (artifact / f"{fmt}-align" / "one.html").read_text()
        assert '<p class="sd-align-center">center para</p>' in page
        assert '<p class="sd-align-justify">justify para</p>' in page
        if fmt == "rst":
            assert re.search(
                r'class="[^"]*\bsd-align-center\b[^"]*\bline-block\b[^"]*"', page
            )
        else:
            assert re.search(
                r'<p class="sd-align-center">line one<br />\s*line two</p>', page
            )
        assert re.search(
            r'<section class="sd-align-right"[^>]*>\s*<h2[^>]*>Right heading',
            page,
        ), f"{fmt}: aligned heading section missing"
        assert re.search(
            r'<section class="sd-align-right"[^>]*>.*?<p>section body</p>',
            page,
            re.DOTALL,
        ), f"{fmt}: section body missing inside aligned section"
        assert "<p>section body</p>" in page
        assert '<p class="sd-align-center">nested aligned para</p>' in page

    theme_css = (artifact / "_static" / "scriptorium.css").read_text()
    for cls in ("left", "center", "right", "justify"):
        assert f".sd-article p.sd-align-{cls}" in theme_css
        assert f".sd-article .line-block.sd-align-{cls}" in theme_css
        assert (
            f".sd-article section.sd-align-{cls} > :is(h1, h2, h3, h4, h5, h6)"
            in theme_css
        )
        assert f".sd-article section.sd-align-{cls} p" not in theme_css
    assert "text-align: center;" in theme_css
    assert "text-align: justify;" in theme_css


def _formatting_doc() -> dict[str, Any]:
    return {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "attrs": {
                    "textAlign": "center",
                    "indentStart": 1.25,
                    "indentEnd": 0.5,
                    "textIndent": -0.75,
                    "spaceBefore": 0,
                    "spaceAfter": 2,
                    "lineHeight": 1.15,
                },
                "content": [{"type": "text", "text": "Formatted para"}],
            },
            {
                "type": "paragraph",
                "attrs": {
                    "indentStart": 1.5,
                    "textIndent": -0.5,
                    "spaceBefore": 0.25,
                    "spaceAfter": 0,
                    "lineHeight": 1.15,
                },
                "content": [
                    {"type": "text", "text": "line one"},
                    {"type": "hardBreak"},
                    {"type": "text", "text": "line two"},
                ],
            },
            {
                "type": "heading",
                "attrs": {
                    "level": 2,
                    "textAlign": "right",
                    "indentStart": 2,
                    "indentEnd": 0.5,
                    "textIndent": 0.5,
                    "spaceBefore": 0,
                    "spaceAfter": 1,
                    "lineHeight": 2,
                },
                "content": [{"type": "text", "text": "Formatted heading"}],
            },
            {
                "type": "paragraph",
                "attrs": {
                    "indentStart": 0.75,
                    "spaceAfter": 0,
                    "lineHeightAtLeast": 1.5,
                },
                "content": [{"type": "text", "text": "At least para"}],
            },
            {
                "type": "heading",
                "attrs": {
                    "level": 3,
                    "textIndent": -0.5,
                    "lineHeightExact": 2.25,
                },
                "content": [{"type": "text", "text": "Exactly heading"}],
            },
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": "Section body"}],
            },
        ],
    }


def _css_rule_body(css: str, selector: str) -> str:
    flat = re.sub(r"\s+", " ", css)
    match = re.search(re.escape(selector) + r"\s*\{([^}]*)\}", flat)
    assert match is not None, f"missing CSS rule {selector}"
    return match.group(1).strip()


def test_run_build_renders_paragraph_formatting_and_scoped_theme_css(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Formatting publishes combined static classes and additive CSS (0050)."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))
    books = [
        StagedBook(
            slug=f"{fmt}-format",
            title=f"{fmt} format",
            source_format=fmt,
            nodes=(
                SnapshotNode(
                    id="one",
                    kind="folio",
                    slug="one",
                    title="One",
                    tiptap=_formatting_doc(),
                ),
            ),
            category_label=None,
        )
        for fmt in ("rst", "myst")
    ]
    plan = plan_site("Athos", books, site_id="athos")
    outcome = run_build(plan, uuid.uuid4(), uuid.uuid4(), 1, site_id="athos")
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )
    artifact = Path(str(outcome.artifact_path)) / "html"
    para_classes = {
        "sd-align-center",
        "sd-indent-start-1p25",
        "sd-indent-end-0p5",
        "sd-text-indent-h0p75",
        "sd-space-before-0",
        "sd-space-after-2",
        "sd-line-height-1p15",
    }
    line_classes = {
        "sd-indent-start-1p5",
        "sd-text-indent-h0p5",
        "sd-space-before-0p25",
        "sd-space-after-0",
        "sd-line-height-1p15",
    }
    heading_classes = {
        "sd-align-right",
        "sd-indent-start-2",
        "sd-indent-end-0p5",
        "sd-text-indent-0p5",
        "sd-space-before-0",
        "sd-space-after-1",
        "sd-line-height-2",
    }
    at_least_classes = {
        "sd-indent-start-0p75",
        "sd-space-after-0",
        "sd-line-height-at-least-1p5",
    }
    exact_classes = {
        "sd-text-indent-h0p5",
        "sd-line-height-exact-2p25",
    }
    for fmt in ("rst", "myst"):
        page = (artifact / f"{fmt}-format" / "one.html").read_text()
        para = re.search(r'<p class="([^"]*)">Formatted para</p>', page)
        assert para is not None
        assert set(para.group(1).split()) == para_classes
        if fmt == "rst":
            line = re.search(
                r'<div class="([^"]*\bline-block\b[^"]*)">\s*'
                r'<div class="line">line one</div>\s*'
                r'<div class="line">line two</div>',
                page,
            )
            assert line is not None
            assert line_classes <= set(line.group(1).split())
        else:
            line = re.search(r'<p class="([^"]*)">line one<br />\s*line two</p>', page)
            assert line is not None
            assert set(line.group(1).split()) == line_classes
        section = re.search(
            r'<section class="([^"]*)"[^>]*>\s*<h2[^>]*>Formatted heading',
            page,
        )
        assert section is not None
        assert set(section.group(1).split()) == heading_classes
        assert re.search(
            r'<section class="[^"]*sd-indent-start-2[^"]*"[^>]*>.*?'
            r"<p>Section body</p>",
            page,
            re.DOTALL,
        )
        at_least = re.search(r'<p class="([^"]*)">At least para</p>', page)
        assert at_least is not None
        assert set(at_least.group(1).split()) == at_least_classes
        exact = re.search(
            r'<section class="([^"]*)"[^>]*>\s*<h3[^>]*>Exactly heading',
            page,
        )
        assert exact is not None
        assert set(exact.group(1).split()) == exact_classes

    theme_css = (artifact / "_static" / "scriptorium.css").read_text()
    assert len(FORMAT_CLASS_TABLE) == 187
    for token, (attr, value) in FORMAT_CLASS_TABLE.items():
        if attr == "indentStart":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"margin-inline-start: {value}rem;"
        elif attr == "indentEnd":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"margin-inline-end: {value}rem;"
        elif attr == "textIndent":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6), "
                f".sd-article .line-block.{token} > .line:first-child"
            )
            body = f"text-indent: {value}rem;"
        elif attr == "spaceBefore":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"margin-top: 0; padding-top: {value}rem;"
        elif attr == "spaceAfter":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"margin-bottom: 0; padding-bottom: {value}rem;"
        elif attr == "lineHeightAtLeast":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"line-height: max({value}rem, 1.2em);"
        elif attr == "lineHeightExact":
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"line-height: {value}rem;"
        else:
            selector = (
                f".sd-article p.{token}, "
                f".sd-article .line-block.{token}, "
                f".sd-article :is(h1, h2, h3, h4, h5, h6).{token}, "
                f".sd-article section.{token} > :is(h1, h2, h3, h4, h5, h6)"
            )
            body = f"line-height: {value};"
        assert _css_rule_body(theme_css, selector) == body
        assert f"section.{token} p" not in theme_css


def _list_style_doc(fmt: str) -> dict[str, Any]:
    def text(value: str, *marks: str) -> dict[str, Any]:
        node: dict[str, Any] = {"type": "text", "text": value}
        if marks:
            node["marks"] = [{"type": mark} for mark in marks]
        return node

    def para(*content: dict[str, Any]) -> dict[str, Any]:
        return {"type": "paragraph", "content": list(content)}

    def item(*blocks: dict[str, Any]) -> dict[str, Any]:
        return {"type": "listItem", "content": list(blocks)}

    def bullet(
        children: list[dict[str, Any]], style: str | None = None
    ) -> dict[str, Any]:
        node: dict[str, Any] = {"type": "bulletList", "content": children}
        if style is not None:
            node["attrs"] = {"listStyle": style}
        return node

    def ordered(
        children: list[dict[str, Any]],
        style: str | None = None,
        *,
        start: int = 1,
    ) -> dict[str, Any]:
        attrs: dict[str, Any] = {}
        if style is not None:
            attrs["listStyle"] = style
        if start != 1:
            attrs["start"] = start
        node: dict[str, Any] = {"type": "orderedList", "content": children}
        if attrs:
            node["attrs"] = attrs
        return node

    marker_items = [
        item(para(text("Bold marker", "bold"))),
        item(para(text("Italic marker", "italic"))),
        item(para(text("Underline marker", "underline"))),
        item(
            para(text("Bold first paragraph", "bold")),
            para(text("plain second paragraph")),
        ),
        item(para(text("Mixed "), text("bold part", "bold"))),
        item(
            para(text("Plain first paragraph")),
            para(text("Bold second paragraph", "bold")),
        ),
    ]
    if fmt == "myst":
        marker_items.insert(
            3,
            item(
                para(
                    text(
                        "Combined marker",
                        "bold",
                        "italic",
                        "underline",
                    )
                )
            ),
        )

    return {
        "type": "doc",
        "content": [
            bullet(
                [
                    item(para(text("auto L1"))),
                    item(
                        para(text("auto L1 second")),
                        ordered(
                            [
                                item(para(text("auto L2 ordered"))),
                                item(
                                    para(text("auto L2 second")),
                                    bullet(
                                        [
                                            item(para(text("auto L3 bullet"))),
                                            item(
                                                para(text("auto L3 second")),
                                                ordered(
                                                    [
                                                        item(
                                                            para(
                                                                text("auto L4 ordered")
                                                            )
                                                        )
                                                    ]
                                                ),
                                            ),
                                        ]
                                    ),
                                ),
                            ]
                        ),
                    ),
                ]
            ),
            bullet(
                [
                    item(
                        para(text("explicit arrow")),
                        bullet([item(para(text("nested auto bullet")))]),
                    )
                ],
                "bullet-arrow",
            ),
            bullet(
                [
                    item(
                        para(text("explicit disc")),
                        bullet(
                            [item(para(text("nested explicit disc")))],
                            "bullet-disc",
                        ),
                    )
                ],
                "bullet-disc",
            ),
            bullet(
                [item(para(text("plus bullet")))],
                "bullet-plus",
            ),
            ordered(
                [item(para(text("explicit default decimal")))],
                "ordered-decimal-period",
            ),
            ordered(
                [item(para(text("decimal paren ordered")))],
                "ordered-decimal-paren",
            ),
            ordered(
                [item(para(text("roman parens ordered")))],
                "ordered-upper-roman-parens",
                start=3,
            ),
            bullet(marker_items),
        ],
    }


def _list_opening_before(page: str, text: str) -> tuple[str, dict[str, str]]:
    index = page.index(text)
    matches = list(re.finditer(r"<(ul|ol)\b([^>]*)>", page[:index]))
    assert matches, f"no list opening before {text!r}"
    match = matches[-1]
    raw = match.group(2)
    attrs: dict[str, str] = {}
    for name, value in re.findall(r'([\w-]+)="([^"]*)"', raw):
        attrs[name] = value
    if "style" in raw:
        attrs.setdefault("style", "")
    return match.group(1), attrs


def _li_opening_before(page: str, text: str) -> tuple[dict[str, str], str]:
    index = page.index(text)
    matches = list(re.finditer(r"<li\b([^>]*)>", page[:index]))
    assert matches, f"no li opening before {text!r}"
    raw = matches[-1].group(1)
    attrs: dict[str, str] = {}
    for name, value in re.findall(r'([\w-]+)="([^"]*)"', raw):
        attrs[name] = value
    if "style" in raw:
        attrs.setdefault("style", "")
    return attrs, raw


def test_run_build_renders_list_styles_depth_markers_and_roles(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Published lists derive styles, cycle depth, mirror marks, keep role=list."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))
    books = [
        StagedBook(
            slug=f"{fmt}-lists",
            title=f"{fmt} lists",
            source_format=fmt,
            nodes=(
                SnapshotNode(
                    id="one",
                    kind="folio",
                    slug="one",
                    title="One",
                    tiptap=_list_style_doc(fmt),
                ),
            ),
            category_label=None,
        )
        for fmt in ("rst", "myst")
    ]
    plan = plan_site("Athos", books, site_id="athos")
    outcome = run_build(plan, uuid.uuid4(), uuid.uuid4(), 1, site_id="athos")
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )
    artifact = Path(str(outcome.artifact_path)) / "html"
    for fmt in ("rst", "myst"):
        page = (artifact / f"{fmt}-lists" / "one.html").read_text()

        # Auto depth cycles on mixed nesting regardless of list type.
        for text, expected_class in (
            ("auto L1", "sd-depth-1"),
            ("auto L2 ordered", "sd-depth-2"),
            ("auto L3 bullet", "sd-depth-3"),
            ("auto L4 ordered", "sd-depth-1"),
        ):
            tag, attrs = _list_opening_before(page, text)
            classes = attrs.get("class", "").split()
            assert expected_class in classes, (fmt, text, attrs)
            assert not any(cls.startswith("sd-list-") for cls in classes), (
                fmt,
                text,
                attrs,
            )
            assert attrs.get("role") == "list"
            assert "style" not in attrs
            assert tag in {"ul", "ol"}

        for text, expected in (
            ("explicit arrow", {"sd-list-bullet-arrow", "sd-depth-1"}),
            ("explicit disc", {"sd-list-bullet-disc", "sd-depth-1"}),
            ("nested explicit disc", {"sd-list-bullet-disc", "sd-depth-2"}),
            ("plus bullet", {"sd-list-bullet-plus", "sd-depth-1"}),
            (
                "explicit default decimal",
                {"sd-list-ordered-decimal-period", "sd-depth-1"},
            ),
            (
                "decimal paren ordered",
                {"sd-list-ordered-decimal-paren", "sd-depth-1"},
            ),
            (
                "roman parens ordered",
                {"sd-list-ordered-upper-roman-parens", "sd-depth-1"},
            ),
        ):
            _, attrs = _list_opening_before(page, text)
            class_set = set(attrs.get("class", "").split())
            assert expected <= class_set, (fmt, text, attrs)
            sd_classes = {cls for cls in class_set if cls.startswith("sd-list-")}
            assert sd_classes == {
                cls for cls in expected if cls.startswith("sd-list-")
            }, (
                fmt,
                text,
                attrs,
            )
            assert attrs.get("role") == "list"

        _, nested_auto = _list_opening_before(page, "nested auto bullet")
        assert "sd-depth-2" in nested_auto.get("class", "").split()
        assert not any(
            cls.startswith("sd-list-") for cls in nested_auto.get("class", "").split()
        )

        _, roman_attrs = _list_opening_before(page, "roman parens ordered")
        assert roman_attrs.get("start") == "3"

        # First-paragraph uniform bold/italic/underline mirrors to the marker.
        marker_expectations = [
            ("Bold marker", {"sd-list-marker-bold"}),
            ("Italic marker", {"sd-list-marker-italic"}),
            ("Underline marker", {"sd-list-marker-underline"}),
            ("Bold first paragraph", {"sd-list-marker-bold"}),
            ("Mixed ", set()),
            ("Plain first paragraph", set()),
        ]
        if fmt == "myst":
            marker_expectations.append(
                (
                    "Combined marker",
                    {
                        "sd-list-marker-bold",
                        "sd-list-marker-italic",
                        "sd-list-marker-underline",
                    },
                )
            )
        for text, expected_markers in marker_expectations:
            attrs, raw = _li_opening_before(page, text)
            marker_classes = {
                cls
                for cls in attrs.get("class", "").split()
                if cls.startswith("sd-list-marker-")
            }
            assert marker_classes == expected_markers, (fmt, text, attrs)
            assert "style" not in raw

        # Every list tag restores role=list and uses no inline styles.
        for opening in re.findall(r"<(?:ul|ol)\b([^>]*)>", page):
            assert 'role="list"' in opening
            assert "style=" not in opening

    # 0055: vector bullet masks with right-anchored bullets, in-flow
    # ordered-marker grids, and vector bold/italic/underline fallbacks.
    theme_css = (artifact / "_static" / "scriptorium.css").read_text()
    assert ".sd-article li::before" in theme_css
    list_rule = _css_rule_body(theme_css, ".sd-article :is(ul, ol)")
    assert "list-style: none;" in list_rule
    assert "--sd-list-marker-gap: 0.45em;" in list_rule
    assert "--sd-list-marker-size: 0.72em;" in list_rule
    assert "padding-left: var(--sd-s6);" in list_rule
    ordered_list_rule = _css_rule_body(theme_css, ".sd-article ol")
    assert "display: grid;" in ordered_list_rule
    assert "grid-template-columns: max-content minmax(0, 1fr);" in ordered_list_rule
    assert "column-gap: var(--sd-list-marker-gap);" in ordered_list_rule
    ordered_item_rule = _css_rule_body(theme_css, ".sd-article ol > li")
    assert "display: grid;" in ordered_item_rule
    assert "grid-column: 1 / -1;" in ordered_item_rule
    assert "grid-template-columns: subgrid;" in ordered_item_rule
    assert "align-items: start;" in ordered_item_rule
    assert "margin-bottom: 0;" in ordered_item_rule
    assert "counter-increment: list-item;" in ordered_item_rule
    ordered_content_rule = _css_rule_body(theme_css, ".sd-article ol > li > *")
    assert "grid-column: 2;" in ordered_content_rule
    assert "min-width: 0;" in ordered_content_rule
    ordered_trailing_rule = _css_rule_body(
        theme_css, ".sd-article ol > li:last-child > :last-child"
    )
    assert "margin-bottom: 0;" in ordered_trailing_rule
    marker_rule = _css_rule_body(theme_css, ".sd-article li::before")
    assert "white-space: nowrap;" in marker_rule
    assert "text-align: right;" in marker_rule
    assert "pointer-events: none;" in marker_rule
    assert "position: absolute;" not in marker_rule
    bullet_marker = _css_rule_body(theme_css, ".sd-article ul > li::before")
    assert 'content: "";' in bullet_marker
    assert "position: absolute;" in bullet_marker
    assert "top: calc((1.65em - var(--sd-list-marker-size)) / 2);" in bullet_marker
    assert "right: calc(100% + var(--sd-list-marker-gap));" in bullet_marker
    assert "left: auto;" in bullet_marker
    assert "width: var(--sd-list-marker-size);" in bullet_marker
    assert "height: var(--sd-list-marker-size);" in bullet_marker
    assert "background: currentColor;" in bullet_marker
    assert (
        "-webkit-mask: var(--sd-list-marker-mask) center / contain no-repeat;"
        in bullet_marker
    )
    assert (
        "mask: var(--sd-list-marker-mask) center / contain no-repeat;" in bullet_marker
    )
    ordered_marker = _css_rule_body(theme_css, ".sd-article ol > li::before")
    assert 'content: counter(list-item, decimal) ".";' in ordered_marker
    assert "grid-column: 1;" in ordered_marker
    assert "grid-row: 1;" in ordered_marker
    assert "position: absolute;" not in ordered_marker
    assert "right:" not in ordered_marker
    for token in BULLET_LIST_STYLES:
        suffix = token.removeprefix("bullet-")
        assert f'--sd-bullet-mask-{suffix}: url("data:image/svg+xml,' in theme_css
        assert (
            _css_rule_body(theme_css, f".sd-article ul.sd-list-{token} > li::before")
            == f"--sd-list-marker-mask: var(--sd-bullet-mask-{suffix});"
        )
    for depth, suffix in ((2, "circle"), (3, "square")):
        assert (
            _css_rule_body(theme_css, f".sd-article ul.sd-depth-{depth} > li::before")
            == f"--sd-list-marker-mask: var(--sd-bullet-mask-{suffix});"
        )
    assert (
        _css_rule_body(
            theme_css,
            ".sd-article ol.sd-list-ordered-upper-roman-parens > li::before",
        )
        == 'content: "(" counter(list-item, upper-roman) ")";'
    )
    assert theme_css.index(".sd-article ul.sd-list-bullet-disc") > theme_css.index(
        ".sd-article ul.sd-depth-2"
    )
    assert theme_css.index(
        ".sd-article ol.sd-list-ordered-decimal-period"
    ) > theme_css.index(".sd-article ol.sd-depth-2")
    assert (
        _css_rule_body(theme_css, ".sd-article li.sd-list-marker-bold::before")
        == "font-weight: 700;"
    )
    assert (
        _css_rule_body(theme_css, ".sd-article li.sd-list-marker-italic::before")
        == "font-style: italic;"
    )
    assert (
        _css_rule_body(theme_css, ".sd-article li.sd-list-marker-underline::before")
        == "text-decoration: underline;"
    )
    assert (
        _css_rule_body(theme_css, ".sd-article ul > li.sd-list-marker-bold::before")
        == "filter: drop-shadow(0.02em 0 0 currentColor) "
        "drop-shadow(-0.02em 0 0 currentColor);"
    )
    assert (
        _css_rule_body(theme_css, ".sd-article ul > li.sd-list-marker-italic::before")
        == "transform: skewX(-12deg);"
    )
    assert (
        _css_rule_body(theme_css, ".sd-article ul > li.sd-list-marker-underline::after")
        == 'content: ""; position: absolute; '
        "top: calc((1.65em + var(--sd-list-marker-size)) / 2 + 0.08em); "
        "right: calc(100% + var(--sd-list-marker-gap)); "
        "width: var(--sd-list-marker-size); height: max(1px, 0.075em); "
        "background: currentColor; pointer-events: none;"
    )


def test_run_build_custom_css_is_external_and_namespaced(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """E2: owner CSS is an external, namespaced file in the immutable build."""
    monkeypatch.setenv("SC_ARTIFACT_ROOT", str(tmp_path / "artifacts"))
    monkeypatch.setenv("SC_BUILD_ROOT", str(tmp_path / "builds"))
    css = ":root { --sd-accent: #123456; }\nbody { color: #111; }\n"

    outcome = run_build(
        _plan(custom_css=css),
        uuid.uuid4(),
        uuid.uuid4(),
        1,
        site_id="athos",
    )
    assert outcome.ok, (
        Path(outcome.log_path).read_text() if outcome.log_path else outcome
    )

    artifact = Path(str(outcome.artifact_path))
    index = (artifact / "html" / "index.html").read_text()
    assert "_static/custom.css" in index
    assert "style=" not in index
    custom = (artifact / "html" / "_static" / "custom.css").read_text()
    assert "html[data-sd-athenaeum] {--sd-accent: #123456;}" in custom
    assert "html[data-sd-athenaeum] body {color: #111;}" in custom
    assert "url(" not in custom
    manifest = json.loads((artifact / "manifest.json").read_text())
    assert manifest["custom_css"]["path"] == "_static/custom.css"
    assert (
        manifest["custom_css"]["sha256"]
        == hashlib.sha256(custom.encode("utf-8")).hexdigest()
    )
