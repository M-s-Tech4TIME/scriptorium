"""TipTap ↔ RST/MyST conversion tests (decision 0017).

Covers three directions per the probe-verified parser facts:

1. Export/import round trip of the approved node set (Q-M2-1=A), asserting
   JSON equality AND source idempotency across both writers.
2. Fail-loud cases — constructs docutils 0.23.2 cannot represent exactly
   (no inline nesting; edge-space-inline-markup rules) raise ConversionError.
3. Source-side imports (RST/MyST) — including the docutils title/subtitle
   collapse, CJK heading width, and fail-loud unknown roles/tables/images.
"""

from __future__ import annotations

import re

import pytest
from pygments.lexers import get_lexer_by_name

from app.conversion.export_myst import export_myst
from app.conversion.export_rst import export_rst
from app.conversion.import_doc import import_document
from app.conversion.languages import LANGUAGE_LABELS, SOURCE_ALIASES
from app.conversion.tiptap import (
    FORMAT_ATTRS,
    FORMAT_CLASS_TABLE,
    ConversionError,
    Mark,
    Node,
    canon_doc,
    canonical_format_attr,
    new_text,
    paragraph_attrs_from_classes,
    paragraph_export_classes,
)

BOTH = ("rst", "myst")


def t(text: str, *marks: str) -> Node:
    """Text node with plain string marks (used by most corpus entries)."""
    ms: list[Mark] = [{"type": m} for m in marks]
    return new_text(text, marks=ms or None)


def p(*content: Node) -> Node:
    return {"type": "paragraph", "content": list(content)}


def hb() -> Node:
    return {"type": "hardBreak"}


def doc(*blocks: Node) -> Node:
    return {"type": "doc", "content": list(blocks)}


def link(href: str) -> Mark:
    return {"type": "link", "attrs": {"href": href}}


def dl(text: str, *marks: str) -> Node:
    """Text node carrying a raw link mark (for link+other-mark combos)."""
    return new_text(
        text, marks=[{"type": m} for m in marks] + [link("https://x.example")]
    )


def adm(kind: str, *content: Node, title: str | None = None) -> Node:
    attrs: dict[str, object] = {"kind": kind}
    if title is not None:
        attrs["title"] = title
    return {"type": "admonition", "attrs": attrs, "content": list(content)}


def aligned(node: Node, text_align: str) -> Node:
    attrs = dict(node.get("attrs") or {})
    attrs["textAlign"] = text_align
    return {**node, "attrs": attrs}


def formatted(node: Node, **attrs: object) -> Node:
    return {**node, "attrs": {**(node.get("attrs") or {}), **attrs}}


ADMONITION_KINDS = (
    "note",
    "seealso",
    "tip",
    "hint",
    "important",
    "attention",
    "caution",
    "warning",
    "danger",
    "error",
    "admonition",
)


ROUNDTRIP_CORPUS: list[tuple[str, Node, tuple[str, ...]]] = [
    ("plain", doc(p(t("hello world"))), BOTH),
    (
        "single-marks",
        doc(
            p(
                t("plain "),
                t("bold", "bold"),
                t(" mid "),
                t("italic", "italic"),
                t(" mid "),
                t("code", "code"),
                t(" mid "),
                t("struck", "strike"),
                t(" mid "),
                t("underline", "underline"),
                t(" end"),
            )
        ),
        BOTH,
    ),
    ("bare-link", doc(p(t("go "), dl("there"), t(" back"))), BOTH),
    ("hardbreak-para", doc(p(t("line one"), hb(), t("line "), t("two", "code"))), BOTH),
    (
        "headings",
        doc(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("H one")]},
            p(t("body")),
            {"type": "heading", "attrs": {"level": 2}, "content": [t("H two")]},
            p(t("deeper body")),
            {"type": "heading", "attrs": {"level": 1}, "content": [t("H back")]},
        ),
        BOTH,
    ),
    (
        "text-align-paragraphs-headings",
        doc(
            aligned(
                {"type": "heading", "attrs": {"level": 1}, "content": [t("Top")]},
                "center",
            ),
            p(t("default body")),
            aligned(
                {
                    "type": "heading",
                    "attrs": {"level": 2},
                    "content": [t("Section")],
                },
                "right",
            ),
            aligned(p(t("center para")), "center"),
            p(t("right body")),
            aligned(
                {
                    "type": "heading",
                    "attrs": {"level": 2},
                    "content": [t("Back")],
                },
                "justify",
            ),
            p(t("trailing")),
        ),
        BOTH,
    ),
    (
        "text-align-single-top-heading",
        doc(
            aligned(
                {"type": "heading", "attrs": {"level": 1}, "content": [t("Only")]},
                "right",
            ),
            p(t("body")),
        ),
        BOTH,
    ),
    (
        "text-align-subtitle",
        doc(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("Top")]},
            aligned(
                {"type": "heading", "attrs": {"level": 2}, "content": [t("Sub")]},
                "center",
            ),
            p(t("body")),
        ),
        BOTH,
    ),
    (
        "text-align-nested-blocks",
        doc(
            aligned(p(t("first line"), hb(), t("second line")), "center"),
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            aligned(p(t("list center")), "center"),
                            p(t("list default")),
                        ],
                    }
                ],
            },
            adm("note", aligned(p(t("admonition right")), "right")),
            {
                "type": "blockquote",
                "content": [aligned(p(t("quote justify")), "justify")],
            },
        ),
        BOTH,
    ),
    (
        "lists",
        doc(
            {
                "type": "bulletList",
                "content": [
                    {"type": "listItem", "content": [p(t("alpha"))]},
                    {"type": "listItem", "content": [p(t("beta")), p(t("gamma"))]},
                ],
            },
            {
                "type": "orderedList",
                "attrs": {"start": 5},
                "content": [
                    {"type": "listItem", "content": [p(t("five"))]},
                    {"type": "listItem", "content": [p(t("six"))]},
                ],
            },
        ),
        BOTH,
    ),
    (
        "quote-and-rule",
        doc(
            p(t("before")),
            {"type": "blockquote", "content": [p(t("quoted line"))]},
            p(t("after")),
            {"type": "horizontalRule"},
            p(t("trailing")),
        ),
        BOTH,
    ),
    (
        "nested-quote",
        doc(
            {
                "type": "blockquote",
                "content": [
                    p(t("outer")),
                    {"type": "blockquote", "content": [p(t("inner"))]},
                ],
            }
        ),
        BOTH,
    ),
    (
        "codeblock",
        doc(
            p(t("watch:")),
            {
                "type": "codeBlock",
                "attrs": {"language": "python"},
                "content": [new_text("def f(x):\n    return x\n")],
            },
            {
                "type": "codeBlock",
                "content": [new_text("plain\nlines\n")],
            },
            p(t("done")),
        ),
        BOTH,
    ),
    (
        "item-with-quote",
        doc(
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            p(t("item")),
                            {"type": "blockquote", "content": [p(t("quoted"))]},
                        ],
                    }
                ],
            }
        ),
        BOTH,
    ),
    # MyST-only representable runs (RST fail-loud, see below).
    (
        "bold-italic-run",
        doc(p(t("a "), t("bi", "bold", "italic"), t(" b"))),
        ("myst",),
    ),
    (
        "code-strike-run",
        doc(p(t("m "), t("cs", "code", "strike"), t(" e"))),
        ("myst",),
    ),
    (
        "link-bold-run",
        doc(p(t("go "), dl("there", "bold"), t(" now"))),
        ("myst",),
    ),
    # Edge-space-inside-mark runs: CommonMark code spans preserve single-side
    # spaces, both-side via padding; <s>/<u>/<strong>/<em> carry their own.
    (
        "edge-space-code",
        doc(p(t("a"), t(" x ", "code"), t("b"))),
        ("myst",),
    ),
    (
        "edge-space-bold",
        doc(p(t("a"), t(" x ", "bold"), t("b"))),
        ("myst",),
    ),
    (
        "edge-space-strike",
        doc(p(t("a"), t(" x ", "strike"), t("b"))),
        ("myst",),
    ),
    (
        "cjk-heading",
        doc(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("日本語の見出し")]}
        ),
        BOTH,
    ),
    (
        "admonition-all-kinds",
        doc(
            *[
                adm(
                    kind,
                    p(t(f"{kind} body")),
                    title="Custom" if kind == "admonition" else None,
                )
                for kind in ADMONITION_KINDS
            ]
        ),
        BOTH,
    ),
    (
        "admonition-generic-title-punctuation",
        doc(
            adm(
                "admonition",
                p(t("body with "), t("code", "code"), t(" and "), dl("link")),
                title="A `code` title: *stars* [x] #tag",
            )
        ),
        BOTH,
    ),
    (
        "admonition-cjk",
        doc(
            adm(
                "admonition",
                p(t("正文 with "), t("强调", "bold"), t(" 和 "), t("代码", "code")),
                title="自定义标题",
            )
        ),
        BOTH,
    ),
    (
        "admonition-nested",
        doc(
            adm(
                "note",
                p(t("outer body")),
                adm("tip", p(t("inner body"))),
                adm("admonition", p(t("deep body")), title="Custom nested"),
            )
        ),
        BOTH,
    ),
    (
        "admonition-list",
        doc(
            adm(
                "caution",
                p(t("intro")),
                {
                    "type": "bulletList",
                    "content": [
                        {"type": "listItem", "content": [p(t("one"))]},
                        {
                            "type": "listItem",
                            "content": [
                                p(t("two")),
                                adm("warning", p(t("nested in list item"))),
                            ],
                        },
                    ],
                },
            ),
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            p(t("item before")),
                            adm("danger", p(t("callout in list"))),
                        ],
                    }
                ],
            },
        ),
        BOTH,
    ),
    (
        "admonition-quote",
        doc(
            {"type": "blockquote", "content": [p(t("before quote"))]},
            adm(
                "important",
                p(t("intro")),
                {"type": "blockquote", "content": [p(t("quoted inside"))]},
                {"type": "blockquote", "content": [p(t("second quote inside"))]},
            ),
            {"type": "blockquote", "content": [p(t("after callout"))]},
            adm(
                "seealso",
                {"type": "blockquote", "content": [p(t("only quote inside"))]},
            ),
        ),
        BOTH,
    ),
    (
        "admonition-code",
        doc(
            adm(
                "danger",
                p(t("watch:")),
                {
                    "type": "codeBlock",
                    "attrs": {"language": "python"},
                    "content": [new_text("def f(x):\n    return x\n")],
                },
                p(t("done")),
            )
        ),
        BOTH,
    ),
    (
        "admonition-image",
        doc(
            adm(
                "hint",
                p(t("figure:")),
                {"type": "image", "attrs": {"src": "img.png", "alt": "alt text"}},
                p(t("after figure")),
            ),
            {"type": "image", "attrs": {"src": "after.png", "alt": "after"}},
        ),
        BOTH,
    ),
    (
        "paragraph-formatting",
        doc(
            formatted(
                aligned(p(t("all formatting")), "justify"),
                indentStart=1.25,
                indentEnd=0.5,
                textIndent=-0.75,
                spaceBefore=0,
                spaceAfter=2,
                lineHeight=1.15,
            ),
            formatted(
                p(t("first line"), hb(), t("second line")),
                indentStart=0.25,
                textIndent=1,
                spaceBefore=0.25,
                spaceAfter=0,
                lineHeight=1,
            ),
            formatted(
                {"type": "heading", "attrs": {"level": 1}, "content": [t("Title")]},
                textAlign="right",
                indentEnd=6,
                textIndent=4,
                spaceBefore=4,
                lineHeight=3,
            ),
        ),
        BOTH,
    ),
    (
        "nested-formatting",
        doc(
            {
                "type": "blockquote",
                "content": [
                    formatted(
                        p(t("quoted")),
                        indentStart=2,
                        textIndent=-0.25,
                        spaceAfter=0.75,
                        lineHeight=2.5,
                    )
                ],
            },
            adm(
                "note",
                formatted(
                    p(t("inside note")),
                    indentStart=0.75,
                    indentEnd=1.5,
                    spaceBefore=1,
                    lineHeight=1.5,
                ),
            ),
        ),
        BOTH,
    ),
]


@pytest.mark.parametrize("name,json_doc,formats", ROUNDTRIP_CORPUS)
def test_roundtrip_json_and_source_idempotent(
    name: str, json_doc: Node, formats: tuple[str, ...]
) -> None:
    canonical = canon_doc(json_doc)
    for fmt in formats:
        writer = export_rst if fmt == "rst" else export_myst
        source = writer(canonical)
        back = import_document(source, fmt)
        assert back == canonical, f"{name}/{fmt}: JSON round trip diverged"
        assert writer(back) == source, f"{name}/{fmt}: source not idempotent"


FAIL_LOUD: list[tuple[str, Node, str, str]] = [
    # docutils inline markup does not nest: combos on one run are rejected.
    (
        "rst-bold-italic",
        doc(p(t("x", "bold", "italic"))),
        "rst",
        "combined inline marks",
    ),
    (
        "rst-code-strike",
        doc(p(t("x", "code", "strike"))),
        "rst",
        "combined inline marks",
    ),
    (
        "rst-strike-underline",
        doc(p(t("x", "strike", "underline"))),
        "rst",
        "combined inline marks",
    ),
    (
        "rst-link-bold",
        doc(p(dl("x", "bold"))),
        "rst",
        "combined inline marks",
    ),
    # docutils inline markup cannot carry edge spaces (probes: `**\ x**`
    # consumes the space; `` ` x` `` literals are rejected outright).
    ("rst-edge-code", doc(p(t(" x", "code"))), "rst", "edge spaces"),
    ("rst-edge-bold", doc(p(t(" x ", "bold"))), "rst", "edge spaces"),
    # docutils builds heading levels sequentially — skips fail loud.
    (
        "rst-heading-skip",
        doc(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("H one")]},
            {"type": "heading", "attrs": {"level": 3}, "content": [t("H three")]},
        ),
        "rst",
        "Heading level skip",
    ),
    (
        "myst-heading-skip",
        doc(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("H one")]},
            {"type": "heading", "attrs": {"level": 3}, "content": [t("H three")]},
        ),
        "myst",
        "Heading level skip",
    ),
]


@pytest.mark.parametrize("name,json_doc,fmt,fragment", FAIL_LOUD)
def test_fail_loud_rst(name: str, json_doc: Node, fmt: str, fragment: str) -> None:
    with pytest.raises(ConversionError, match=fragment):
        (export_rst if fmt == "rst" else export_myst)(canon_doc(json_doc))


# Writer must refuse unsuitable source constructs, not guess.
FAIL_LOUD_IMPORT: list[tuple[str, str, str]] = [
    ("rst-unknown-role", "D\n==\n\n:x-unknown:`y`\n", "docutils errors"),
    (
        "rst-table",
        "P\n\n+---+---+\n| a | b |\n+---+---+\n",
        "Unsupported block node",
    ),
    ("myst-image", "P ![alt](img.png)\n", "Unsupported inline node"),
    ("myst-unclosed-strike", "P <s>no close\n", "Unclosed inline HTML"),
    # Admonition security: disabled file insertion/raw directives fail loud
    # (file_insertion_enabled/raw_enabled are off; myst raw injects nothing).
    ("rst-include", ".. include:: /etc/passwd\n", "docutils errors"),
    ("rst-raw", ".. raw:: html\n\n   <b>x</b>\n", "docutils errors"),
    ("myst-include", "```{include} /etc/passwd\n```\n", "docutils errors"),
    ("myst-raw", "```{raw} html\n<b>x</b>\n```\n", "docutils errors"),
    (
        "myst-eval-rst-colon",
        ":::{eval-rst}\n.. note::\n\n   hi\n:::\n",
        "docutils errors",
    ),
    (
        "myst-eval-rst-backtick",
        "```{eval-rst}\n.. note::\n\n   hi\n```\n",
        "{eval-rst} directive is not supported",
    ),
    # Version-change directives and collapsible admonitions are excluded.
    ("rst-versionadded", ".. versionadded:: 1.0\n\n   x\n", "docutils errors"),
    ("rst-versionchanged", ".. versionchanged:: 1.0\n\n   x\n", "docutils errors"),
    ("rst-deprecated", ".. deprecated:: 1.0\n\n   x\n", "docutils errors"),
    ("rst-versionremoved", ".. versionremoved:: 1.0\n\n   x\n", "docutils errors"),
    ("rst-version-added", ".. version-added:: 1.0\n\n   x\n", "docutils errors"),
    ("rst-version-changed", ".. version-changed:: 1.0\n\n   x\n", "docutils errors"),
    (
        "rst-version-deprecated",
        ".. version-deprecated:: 1.0\n\n   x\n",
        "docutils errors",
    ),
    ("rst-version-removed", ".. version-removed:: 1.0\n\n   x\n", "docutils errors"),
    ("myst-versionadded", "```{versionadded} 1.0\nx\n```\n", "docutils errors"),
    ("myst-versionchanged", "```{versionchanged} 1.0\nx\n```\n", "docutils errors"),
    ("myst-deprecated", "```{deprecated} 1.0\nx\n```\n", "docutils errors"),
    ("myst-versionremoved", "```{versionremoved} 1.0\nx\n```\n", "docutils errors"),
    ("myst-version-added", "```{version-added} 1.0\nx\n```\n", "docutils errors"),
    ("myst-version-changed", "```{version-changed} 1.0\nx\n```\n", "docutils errors"),
    (
        "myst-version-deprecated",
        "```{version-deprecated} 1.0\nx\n```\n",
        "docutils errors",
    ),
    ("myst-version-removed", "```{version-removed} 1.0\nx\n```\n", "docutils errors"),
    ("rst-collapsible", ".. note::\n   :collapsible:\n\n   hi\n", "docutils errors"),
    ("myst-collapsible", "```{note}\n:collapsible:\nhi\n```\n", "docutils errors"),
    # Admonition options/classes/names and unsupported shapes fail loud.
    ("rst-note-class", ".. note::\n   :class: foo\n\n   hi\n", ":class:"),
    ("rst-note-name", ".. note::\n   :name: foo\n\n   hi\n", ":name:"),
    (
        "rst-generic-class",
        ".. admonition:: Title\n   :class: foo\n\n   hi\n",
        ":class:",
    ),
    (
        "rst-generic-name",
        ".. admonition:: Title\n   :name: foo\n\n   hi\n",
        ":name:",
    ),
    ("myst-note-class", "```{note}\n:class: foo\nhi\n```\n", ":class:"),
    ("myst-note-name", "```{note}\n:name: foo\nhi\n```\n", ":name:"),
    (
        "myst-generic-class",
        "```{admonition} Title\n:class: foo\nhi\n```\n",
        ":class:",
    ),
    (
        "myst-generic-name",
        "```{admonition} Title\n:name: foo\nhi\n```\n",
        ":name:",
    ),
    (
        "rst-generic-markup-title",
        ".. admonition:: *em*\n\n   hi\n",
        "plain text",
    ),
    (
        "myst-generic-markup-title",
        "```{admonition} *em*\nhi\n```\n",
        "plain text",
    ),
    (
        "rst-heading-in-note",
        ".. note::\n\n   Head\n   ====\n\n   hi\n",
        "docutils errors",
    ),
    (
        "myst-heading-in-note",
        "```{note}\n# Head\n\nhi\n```\n",
        "Headings are not allowed",
    ),
    # Code-block languages fail loud outside the curated allowlist/aliases
    # and reject extra classes (0046).
    ("rst-code-unknown", ".. code:: foobar\n\n    x = 1\n", "Unknown code language"),
    ("myst-code-unknown", "```foobar\nx = 1\n```\n", "Unknown code language"),
    ("rst-code-default", ".. code:: default\n\n    x = 1\n", "Unknown code language"),
    ("rst-code-none", ".. code:: none\n\n    x = 1\n", "Unknown code language"),
    ("myst-code-myst", "```myst\nx = 1\n```\n", "Unknown code language"),
    (
        "rst-code-extra-class",
        ".. code:: python\n   :class: foo\n\n    x = 1\n",
        "extra code block classes",
    ),
    (
        "myst-code-extra-class",
        "```{code-block} python\n:class: foo\n\nx = 1\n```\n",
        "extra code block classes",
    ),
    (
        "rst-code-class-before",
        ".. class:: foo\n\n::\n\n    x = 1\n",
        "Unsupported code block classes",
    ),
    # Text alignment classes: unknown/conflicting classes on paragraphs and
    # headings (including section/document/subtitle containers) fail loudly
    # (0047).
    ("rst-align-unknown-para", ".. rst-class:: foo\n\npara\n", "Unsupported classes"),
    (
        "myst-align-unknown-para",
        "```{rst-class} foo\n```\n\npara\n",
        "Unsupported classes",
    ),
    (
        "rst-align-unknown-document-heading",
        ".. rst-class:: foo\n\nTitle\n=====\n",
        "Unsupported classes",
    ),
    (
        "myst-align-unknown-document-heading",
        "```{class} foo\n```\n\n# Title\n",
        "Unsupported classes",
    ),
    (
        "rst-align-unknown-subtitle",
        "Top\n===\n\n.. rst-class:: foo\n\nSub\n---\n\nBody.\n",
        "Unsupported classes",
    ),
    (
        "myst-align-unknown-subtitle",
        "# Top\n\n```{rst-class} foo\n```\n\n## Sub\n\nBody.\n",
        "Unsupported classes",
    ),
    (
        "rst-align-unknown-section-heading",
        "Top\n===\n\nBody.\n\n.. rst-class:: foo\n\nSec\n---\n\nSub body.\n",
        "Unsupported classes",
    ),
    (
        "myst-align-unknown-section-heading",
        "# Top\n\nBody.\n\n```{rst-class} foo\n```\n\n## Sec\n\nSub body.\n",
        "Unsupported classes",
    ),
    (
        "rst-align-conflict-para",
        ".. rst-class:: sd-align-center sd-align-right\n\npara\n",
        "Conflicting alignment classes",
    ),
    (
        "myst-align-conflict-para",
        "```{rst-class} sd-align-center sd-align-right\n```\n\npara\n",
        "Conflicting alignment classes",
    ),
    (
        "rst-align-conflict-heading",
        (
            "Top\n===\n\nBody.\n\n.. rst-class:: sd-align-center sd-align-right\n\n"
            "Sec\n---\n\nSub body.\n"
        ),
        "Conflicting alignment classes",
    ),
    (
        "myst-align-conflict-heading",
        (
            "# Top\n\nBody.\n\n"
            "```{rst-class} sd-align-center sd-align-right\n```\n\n"
            "## Sec\n\nSub body.\n"
        ),
        "Conflicting alignment classes",
    ),
]


@pytest.mark.parametrize("name,source,fragment", FAIL_LOUD_IMPORT)
def test_fail_loud_import(name: str, source: str, fragment: str) -> None:
    with pytest.raises(ConversionError, match=fragment):
        import_document(source, "rst" if name.startswith("rst") else "myst")


def test_import_myst_colon_fence_admonitions() -> None:
    source = "::::{note}\nouter\n\n:::{tip}\ninner\n:::\n::::\n"
    got = import_document(source, "myst")
    assert got == canon_doc(doc(adm("note", p(t("outer")), adm("tip", p(t("inner"))))))


def test_admonition_directive_registry_is_restored() -> None:
    from docutils.parsers.rst import directives

    registry = directives._directives
    missing = object()
    before = {name: registry.get(name, missing) for name in ("admonition", "seealso")}
    assert import_document(".. seealso::\n\n   hi\n", "rst")["content"][0]["attrs"] == {
        "kind": "seealso"
    }
    with pytest.raises(ConversionError):
        import_document(".. include:: /etc/passwd\n", "rst")
    after = {name: registry.get(name, missing) for name in ("admonition", "seealso")}
    assert before == after


CANON_INVALID: list[tuple[str, Node, str]] = [
    (
        "missing-attrs",
        {"type": "admonition", "content": [p(t("x"))]},
        "requires attrs",
    ),
    (
        "unknown-kind",
        {"type": "admonition", "attrs": {"kind": "todo"}, "content": [p(t("x"))]},
        "Unknown admonition kind",
    ),
    (
        "missing-kind",
        {"type": "admonition", "attrs": {}, "content": [p(t("x"))]},
        "Unknown admonition kind",
    ),
    (
        "generic-missing-title",
        {
            "type": "admonition",
            "attrs": {"kind": "admonition"},
            "content": [p(t("x"))],
        },
        "requires a plain-text title",
    ),
    (
        "generic-nonstring-title",
        {
            "type": "admonition",
            "attrs": {"kind": "admonition", "title": 3},
            "content": [p(t("x"))],
        },
        "requires a plain-text title",
    ),
    (
        "generic-empty-title",
        {
            "type": "admonition",
            "attrs": {"kind": "admonition", "title": "  "},
            "content": [p(t("x"))],
        },
        "must not be empty",
    ),
    (
        "generic-multiline-title",
        {
            "type": "admonition",
            "attrs": {"kind": "admonition", "title": "a\nb"},
            "content": [p(t("x"))],
        },
        "single line",
    ),
    (
        "typed-title",
        {
            "type": "admonition",
            "attrs": {"kind": "note", "title": "Note"},
            "content": [p(t("x"))],
        },
        "omit the title",
    ),
    (
        "unknown-attr",
        {
            "type": "admonition",
            "attrs": {"kind": "note", "class": "foo"},
            "content": [p(t("x"))],
        },
        "unsupported attrs",
    ),
    (
        "heading-direct",
        adm(
            "note",
            {"type": "heading", "attrs": {"level": 1}, "content": [t("Head")]},
        ),
        "Headings are not allowed",
    ),
    (
        "heading-deep",
        adm(
            "note",
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            {
                                "type": "heading",
                                "attrs": {"level": 2},
                                "content": [t("Head")],
                            }
                        ],
                    }
                ],
            },
        ),
        "Headings are not allowed",
    ),
    (
        "code-unknown-language",
        {
            "type": "codeBlock",
            "attrs": {"language": "foobar"},
            "content": [t("x = 1")],
        },
        "Unsupported code language",
    ),
    (
        "code-alias-language",
        {
            "type": "codeBlock",
            "attrs": {"language": "py"},
            "content": [t("x = 1")],
        },
        "Unsupported code language",
    ),
    (
        "code-uppercase-language",
        {
            "type": "codeBlock",
            "attrs": {"language": "Python"},
            "content": [t("x = 1")],
        },
        "Unsupported code language",
    ),
    (
        "code-default-language",
        {
            "type": "codeBlock",
            "attrs": {"language": "default"},
            "content": [t("x = 1")],
        },
        "Unsupported code language",
    ),
    (
        "code-nonstring-language",
        {
            "type": "codeBlock",
            "attrs": {"language": 3},
            "content": [t("x = 1")],
        },
        "must be a string",
    ),
    (
        "align-invalid-value",
        aligned(p(t("x")), "middle"),
        "Unsupported textAlign",
    ),
    (
        "align-uppercase-value",
        aligned(p(t("x")), "Center"),
        "Unsupported textAlign",
    ),
    (
        "align-empty-value",
        aligned(p(t("x")), ""),
        "Unsupported textAlign",
    ),
    (
        "align-nonstring-value",
        aligned(p(t("x")), 3),  # type: ignore[arg-type]
        "textAlign must be a string",
    ),
    (
        "align-wrong-node-codeblock",
        {
            "type": "codeBlock",
            "attrs": {"language": "python", "textAlign": "center"},
            "content": [t("x = 1")],
        },
        "only supported on paragraph and heading",
    ),
    (
        "align-wrong-node-blockquote",
        {
            "type": "blockquote",
            "attrs": {"textAlign": "center"},
            "content": [p(t("x"))],
        },
        "only supported on paragraph and heading",
    ),
]


@pytest.mark.parametrize("name,node,fragment", CANON_INVALID)
def test_canon_doc_rejects_invalid_canonical_nodes(
    name: str, node: Node, fragment: str
) -> None:
    with pytest.raises(ConversionError, match=fragment):
        canon_doc(doc(node))


@pytest.mark.parametrize("attrs", [None, {}, {"language": None}, {"language": ""}])
def test_canon_doc_omits_empty_code_language(attrs: dict[str, object] | None) -> None:
    node: Node = {"type": "codeBlock", "content": [t("x = 1")]}
    if attrs is not None:
        node["attrs"] = attrs
    assert canon_doc(doc(node))["content"][0] == {
        "type": "codeBlock",
        "content": [t("x = 1")],
    }


@pytest.mark.parametrize(
    "attrs", [None, {}, {"textAlign": None}, {"textAlign": "left"}]
)
def test_canon_doc_omits_default_text_align(attrs: dict[str, object] | None) -> None:
    nodes: list[Node] = [
        {"type": "paragraph", "content": [t("x")]},
        {"type": "heading", "attrs": {"level": 2}, "content": [t("x")]},
    ]
    for node in nodes:
        current: Node = dict(node)
        if attrs is not None:
            current["attrs"] = {**(current.get("attrs") or {}), **attrs}
        expected = {k: v for k, v in current.items() if k != "attrs"}
        if current["type"] == "heading":
            expected["attrs"] = {"level": 2}
        assert canon_doc(doc(current))["content"][0] == expected


def test_canon_doc_rejects_text_align_on_doc_and_nested_nodes() -> None:
    with pytest.raises(ConversionError, match="only supported on paragraph"):
        canon_doc(
            {"type": "doc", "attrs": {"textAlign": "center"}, "content": [p(t("x"))]}
        )
    nested = doc(
        {
            "type": "bulletList",
            "content": [
                {
                    "type": "listItem",
                    "attrs": {"textAlign": "center"},
                    "content": [p(t("x"))],
                }
            ],
        }
    )
    with pytest.raises(ConversionError, match="only supported on paragraph"):
        canon_doc(nested)
    # Wrong-node rejection applies even to null/left values.
    with pytest.raises(ConversionError, match="only supported on paragraph"):
        canon_doc(
            doc(
                {
                    "type": "blockquote",
                    "attrs": {"textAlign": "left"},
                    "content": [p(t("x"))],
                }
            )
        )


@pytest.mark.parametrize("fmt", BOTH)
def test_export_rejects_invalid_text_align(fmt: str) -> None:
    writer = export_rst if fmt == "rst" else export_myst
    for value in ("Center", "middle", "", 3):
        raw = doc(aligned(p(t("x")), value))  # type: ignore[arg-type]
        with pytest.raises(ConversionError, match="textAlign"):
            writer(raw)
    for raw in (
        {"type": "doc", "attrs": {"textAlign": "center"}, "content": [p(t("x"))]},
        doc(
            {
                "type": "blockquote",
                "attrs": {"textAlign": "center"},
                "content": [p(t("x"))],
            }
        ),
        doc(
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "attrs": {"textAlign": "center"},
                        "content": [p(t("x"))],
                    }
                ],
            }
        ),
    ):
        with pytest.raises(ConversionError, match="only supported on paragraph"):
            writer(raw)


def test_text_align_export_directive_forms_and_indentation() -> None:
    aligned_doc = canon_doc(
        doc(
            aligned(p(t("center para")), "center"),
            aligned(
                {
                    "type": "heading",
                    "attrs": {"level": 1},
                    "content": [t("Right title")],
                },
                "right",
            ),
            adm("note", aligned(p(t("admonition justify")), "justify")),
        )
    )
    rst = export_rst(aligned_doc)
    assert ".. rst-class:: sd-align-center\n\ncenter para" in rst
    assert re.search(r"\.\. rst-class:: sd-align-right\n\n=+\nRight title\n=+", rst)
    assert "   .. rst-class:: sd-align-justify\n\n   admonition justify" in rst

    myst = export_myst(aligned_doc)
    assert "```{rst-class} sd-align-center\n```\n\ncenter para" in myst
    assert "```{rst-class} sd-align-right\n```\n\n# Right title" in myst
    assert "```{rst-class} sd-align-justify\n```\n\nadmonition justify" in myst
    assert "{class}" not in myst
    assert "{rst-class}" in myst


def test_import_heading_levels_under_document_title_and_subtitle() -> None:
    for fmt, sources in (
        (
            "rst",
            (
                "Top\n===\n\nbody\n\nSec\n---\n\nsub\n\nDeep\n~~~~~\n\ndeep\n",
                "Top\n===\n\nSub\n---\n\nbody\n\nSec\n~~~~~\n\nmore\n",
            ),
        ),
        (
            "myst",
            (
                "# Top\n\nbody\n\n## Sec\n\nsub\n\n### Deep\n\ndeep\n",
                "# Top\n\n## Sub\n\nbody\n\n### Sec\n\nmore\n",
            ),
        ),
    ):
        for source in sources:
            got = import_document(source, fmt)
            levels = [
                block["attrs"]["level"]
                for block in got["content"]
                if block["type"] == "heading"
            ]
            assert levels == [1, 2, 3], f"{fmt}: {levels}"


def test_text_align_source_left_normalizes_and_unknown_unrelated_classes_kept() -> None:
    # sd-align-left normalizes to default/no attribute in both formats and
    # for both paragraphs and headings (including container classes).
    rst_para = import_document(".. rst-class:: sd-align-left\n\npara\n", "rst")
    assert rst_para["content"][0] == p(t("para"))
    myst_para = import_document("```{rst-class} sd-align-left\n```\n\npara\n", "myst")
    assert myst_para["content"][0] == p(t("para"))
    rst_heading = import_document(
        "Top\n===\n\n.. rst-class:: sd-align-left\n\nSec\n---\n\nbody\n", "rst"
    )
    assert rst_heading["content"][0]["attrs"] == {"level": 1}
    assert rst_heading["content"][1]["attrs"] == {"level": 2}
    myst_heading = import_document(
        "# Top\n\n```{rst-class} sd-align-left\n```\n\n## Sec\n\nbody\n", "myst"
    )
    assert myst_heading["content"][0]["attrs"] == {"level": 1}
    assert myst_heading["content"][1]["attrs"] == {"level": 2}

    # Unrelated node types keep their existing import behavior: unknown
    # classes on lists are ignored, not treated as paragraph/heading errors.
    rst_list = import_document(".. class:: foo\n\n- item\n", "rst")
    assert rst_list["content"][0]["type"] == "bulletList"
    assert rst_list["content"][0]["content"][0]["content"][0] == p(t("item"))
    myst_quote = import_document("```{class} foo\n```\n\n> quoted\n", "myst")
    assert myst_quote["content"][0]["type"] == "blockquote"
    assert myst_quote["content"][0]["content"][0] == p(t("quoted"))


def test_text_align_section_class_maps_to_heading_only() -> None:
    for fmt, source in (
        (
            "rst",
            (
                "Top\n===\n\nBody.\n\n"
                ".. rst-class:: sd-align-center\n\nSec\n---\n\nSub body.\n"
            ),
        ),
        (
            "myst",
            (
                "# Top\n\nBody.\n\n"
                "```{rst-class} sd-align-center\n```\n\n## Sec\n\nSub body.\n"
            ),
        ),
    ):
        got = import_document(source, fmt)
        assert got["content"][0]["attrs"] == {"level": 1}
        assert got["content"][1] == p(t("Body."))
        assert got["content"][2]["attrs"] == {"level": 2, "textAlign": "center"}
        assert got["content"][3] == p(t("Sub body."))


def test_canonical_language_ids_are_pygments_lexers() -> None:
    """Published output keeps Pygments highlighting (0046)."""
    for language in LANGUAGE_LABELS:
        assert get_lexer_by_name(language).name
    for alias in SOURCE_ALIASES:
        assert get_lexer_by_name(alias).name


@pytest.mark.parametrize("language", list(LANGUAGE_LABELS))
def test_code_language_canonical_roundtrip(language: str) -> None:
    json_doc = canon_doc(
        doc(
            {
                "type": "codeBlock",
                "attrs": {"language": language},
                "content": [new_text("x = 1")],
            }
        )
    )
    assert json_doc["content"][0]["attrs"] == {"language": language}
    for fmt in BOTH:
        writer = export_rst if fmt == "rst" else export_myst
        source = writer(json_doc)
        back = import_document(source, fmt)
        assert back == json_doc, f"{language}/{fmt}: JSON round trip diverged"
        assert writer(back) == source, f"{language}/{fmt}: source not idempotent"


@pytest.mark.parametrize(
    "alias,canonical",
    [*SOURCE_ALIASES.items(), ("text", None), ("PY", "python"), ("Text", None)],
)
def test_code_language_source_alias_normalizes(
    alias: str, canonical: str | None
) -> None:
    for fmt in BOTH:
        if fmt == "rst":
            source = f".. code:: {alias}\n\n    x = 1\n"
        else:
            source = f"```{alias}\nx = 1\n```\n"
        got = import_document(source, fmt)
        block = got["content"][0]
        assert block["type"] == "codeBlock"
        if canonical is None:
            assert "attrs" not in block
        else:
            assert block["attrs"] == {"language": canonical}


@pytest.mark.parametrize("fmt", BOTH)
@pytest.mark.parametrize("language", ["py", "foobar", 3])
def test_export_rejects_noncanonical_code_language(fmt: str, language: object) -> None:
    raw = doc(
        {
            "type": "codeBlock",
            "attrs": {"language": language},
            "content": [new_text("x = 1")],
        }
    )
    writer = export_rst if fmt == "rst" else export_myst
    with pytest.raises(ConversionError, match="language"):
        writer(raw)


def test_canon_doc_trims_generic_title_and_drops_empty_admonitions() -> None:
    trimmed = canon_doc(doc(adm("admonition", p(t("body")), title="  Custom  ")))
    assert trimmed["content"][0]["attrs"] == {
        "kind": "admonition",
        "title": "Custom",
    }
    dropped = canon_doc(
        doc(
            p(t("before")),
            adm("note"),
            adm("admonition", title="Only title"),
            adm("tip", p(t(""))),
            p(t("after")),
        )
    )
    assert [block["type"] for block in dropped["content"]] == [
        "paragraph",
        "paragraph",
    ]


def test_import_rst_no_language_literal_block() -> None:
    got = import_document("Watch::\n\n    x = 1\n", "rst")
    # "Watch::" line keeps its paragraph (colon dropped per RST rules).
    [para, block] = got["content"]
    assert para["type"] == "paragraph"
    assert para["content"] == [{"type": "text", "text": "Watch:"}]
    assert block == {
        "type": "codeBlock",
        "content": [{"type": "text", "text": "x = 1"}],
    }


def test_import_rst_single_section_title_collapse() -> None:
    got = import_document("Title\n=====\n\npara\n", "rst")
    assert got["content"][0]["type"] == "heading"
    assert got["content"][0]["attrs"] == {"level": 1}
    assert got["content"][1]["type"] == "paragraph"


def test_import_myst_adjacent_h2_is_subtitle() -> None:
    got = import_document("# A\n\n## B\n\nbody text\n", "myst")
    kinds = [b["type"] for b in got["content"]]
    assert kinds == ["heading", "heading", "paragraph"]
    assert got["content"][0]["attrs"] == {"level": 1}
    assert got["content"][1]["attrs"] == {"level": 2}


def test_import_rst_nested_markup_stays_literal() -> None:
    # docutils 0.23.2 parses nothing inside strong — the JSON mirrors that.
    got = import_document("**a *b* c**\n", "rst")
    [para] = got["content"]
    assert para["type"] == "paragraph"
    [run] = para["content"]
    assert run == {"type": "text", "text": "a *b* c", "marks": [{"type": "bold"}]}


def test_cjk_heading_bar_width() -> None:
    json_doc = canon_doc(
        doc(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("日本語の見出し")]}
        )
    )
    source = export_rst(json_doc)
    # CJK chars count as 2 columns; level 1 uses overline + underline.
    assert "日本語の見出し\n" + "=" * 14 in source
    assert import_document(source, "rst") == json_doc


FORMAT_ATTR_COUNTS = {
    "indentStart": 24,
    "indentEnd": 24,
    "textIndent": 32,
    "spaceBefore": 17,
    "spaceAfter": 17,
    "lineHeight": 41,
    "lineHeightAtLeast": 16,
    "lineHeightExact": 16,
}


def test_format_class_table_is_complete_and_bijective() -> None:
    assert len(FORMAT_CLASS_TABLE) == 187
    counts = {attr: 0 for attr in FORMAT_ATTRS}
    for cls, (attr, value) in FORMAT_CLASS_TABLE.items():
        counts[attr] += 1
        node = formatted(p(t("x")), **{attr: value})
        assert paragraph_export_classes(node) == [cls]
        assert paragraph_attrs_from_classes([cls], context="paragraph") == {attr: value}
        assert canonical_format_attr(attr, value) == value
    assert counts == FORMAT_ATTR_COUNTS


def test_canonical_format_attr_grids_zero_rules_and_bounds() -> None:
    assert canonical_format_attr("indentStart", None) is None
    assert canonical_format_attr("indentStart", 0) is None
    assert canonical_format_attr("indentStart", 0.25) == 0.25
    assert canonical_format_attr("indentStart", 6) == 6
    assert canonical_format_attr("indentEnd", 0) is None
    assert canonical_format_attr("indentEnd", 6) == 6
    assert canonical_format_attr("textIndent", 0) is None
    assert canonical_format_attr("textIndent", -0.0) is None
    assert canonical_format_attr("textIndent", 0.25) == 0.25
    assert canonical_format_attr("textIndent", -0.25) == -0.25
    assert canonical_format_attr("textIndent", 4) == 4
    assert canonical_format_attr("textIndent", -4) == -4
    assert canonical_format_attr("spaceBefore", 0) == 0
    assert canonical_format_attr("spaceBefore", 4) == 4
    assert canonical_format_attr("spaceAfter", 0) == 0
    assert canonical_format_attr("spaceAfter", 4) == 4
    assert canonical_format_attr("lineHeight", 1) == 1
    assert canonical_format_attr("lineHeight", 1.05) == 1.05
    assert canonical_format_attr("lineHeight", 3) == 3
    assert canonical_format_attr("lineHeightAtLeast", None) is None
    assert canonical_format_attr("lineHeightAtLeast", 0.25) == 0.25
    assert canonical_format_attr("lineHeightAtLeast", 1.5) == 1.5
    assert canonical_format_attr("lineHeightAtLeast", 4) == 4
    assert canonical_format_attr("lineHeightExact", None) is None
    assert canonical_format_attr("lineHeightExact", 0.25) == 0.25
    assert canonical_format_attr("lineHeightExact", 2.25) == 2.25
    assert canonical_format_attr("lineHeightExact", 4) == 4


@pytest.mark.parametrize(
    "attr,values",
    [
        ("indentStart", [-0.25, 0.3, 6.25, True, "1", None]),
        ("indentEnd", [-0.25, 0.3, 6.25, False, "1", None]),
        ("textIndent", [0.1, -0.1, -4.25, 4.25, True, "1", None]),
        ("spaceBefore", [-0.25, 0.3, 4.25, True, "1", None]),
        ("spaceAfter", [-0.25, 0.3, 4.25, False, "1", None]),
        ("lineHeight", [0.95, 1.13, 3.05, True, "1", None]),
        ("lineHeightAtLeast", [0, 0.2, 0.3, 1.13, 4.25, True, "1.5", None]),
        ("lineHeightExact", [0, 0.2, 0.3, 1.13, 4.25, False, "1.5", None]),
    ],
)
def test_canonical_format_attr_rejects_invalid_inputs(
    attr: str, values: list[object]
) -> None:
    for value in values:
        if value is None:
            continue
        with pytest.raises(ConversionError):
            canonical_format_attr(attr, value)
    for value in (float("nan"), float("inf"), -float("inf"), [], {}):
        with pytest.raises(ConversionError):
            canonical_format_attr(attr, value)


def test_canon_doc_omits_default_indentation_and_keeps_explicit_spacing() -> None:
    raw = doc(
        formatted(
            p(t("defaults")),
            indentStart=0,
            indentEnd=0,
            textIndent=0,
            spaceBefore=0,
            spaceAfter=0,
            lineHeight=1,
            lineHeightAtLeast=None,
            lineHeightExact=None,
        ),
        formatted(
            p(t("nulls")),
            indentStart=None,
            indentEnd=None,
            textIndent=None,
            spaceBefore=None,
            spaceAfter=None,
            lineHeight=None,
            lineHeightAtLeast=None,
            lineHeightExact=None,
        ),
        formatted(
            {"type": "heading", "attrs": {"level": 2}, "content": [t("Title")]},
            indentStart=3,
            spaceBefore=0,
        ),
    )
    canon = canon_doc(raw)
    assert canon["content"] == [
        formatted(p(t("defaults")), spaceBefore=0, spaceAfter=0, lineHeight=1),
        p(t("nulls")),
        formatted(
            {"type": "heading", "attrs": {"level": 2}, "content": [t("Title")]},
            indentStart=3,
            spaceBefore=0,
        ),
    ]


@pytest.mark.parametrize("attr", FORMAT_ATTRS)
def test_canon_doc_rejects_paragraph_format_on_wrong_node_types(attr: str) -> None:
    for raw in (
        {"type": "doc", "attrs": {attr: None}, "content": [p(t("x"))]},
        doc(
            {
                "type": "blockquote",
                "attrs": {attr: 0},
                "content": [p(t("x"))],
            }
        ),
        doc(
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "attrs": {attr: 1},
                        "content": [p(t("x"))],
                    }
                ],
            }
        ),
        doc(
            {
                "type": "codeBlock",
                "attrs": {attr: 0.25},
                "content": [t("x = 1")],
            }
        ),
    ):
        with pytest.raises(ConversionError, match="only supported on paragraph"):
            canon_doc(raw)


@pytest.mark.parametrize(
    "attr,value",
    [
        ("indentStart", 0.3),
        ("indentEnd", 7),
        ("textIndent", -4.25),
        ("spaceBefore", -0.25),
        ("spaceAfter", 4.25),
        ("lineHeight", 1.13),
        ("lineHeightAtLeast", 0),
        ("lineHeightAtLeast", 1.13),
        ("lineHeightAtLeast", 4.25),
        ("lineHeightExact", 0),
        ("lineHeightExact", 1.13),
        ("lineHeightExact", 4.25),
    ],
)
def test_canon_doc_rejects_invalid_paragraph_format(attr: str, value: object) -> None:
    with pytest.raises(ConversionError):
        canon_doc(doc(formatted(p(t("x")), **{attr: value})))
    with pytest.raises(ConversionError):
        canon_doc(doc(formatted(p(t("x")), **{attr: True})))


@pytest.mark.parametrize("fmt", BOTH)
@pytest.mark.parametrize(
    "attrs",
    [
        {"indentStart": 0.3},
        {"indentEnd": 7},
        {"textIndent": -4.25},
        {"spaceBefore": -0.25},
        {"spaceAfter": 4.25},
        {"lineHeight": 1.13},
        {"lineHeightAtLeast": 0},
        {"lineHeightAtLeast": 1.13},
        {"lineHeightAtLeast": 4.25},
        {"lineHeightExact": 0},
        {"lineHeightExact": 1.13},
        {"lineHeightExact": 4.25},
        {"indentStart": True},
        {"lineHeight": "1.5"},
        {"lineHeightAtLeast": "1.5"},
        {"lineHeightExact": True},
    ],
)
def test_export_rejects_invalid_paragraph_format(
    fmt: str, attrs: dict[str, object]
) -> None:
    writer = export_rst if fmt == "rst" else export_myst
    with pytest.raises(ConversionError):
        writer(doc(formatted(p(t("x")), **attrs)))


@pytest.mark.parametrize("fmt", BOTH)
def test_export_rejects_paragraph_format_on_wrong_node_types(fmt: str) -> None:
    writer = export_rst if fmt == "rst" else export_myst
    for raw in (
        {"type": "doc", "attrs": {"indentStart": 1}, "content": [p(t("x"))]},
        doc(
            {
                "type": "blockquote",
                "attrs": {"lineHeight": 1.5},
                "content": [p(t("x"))],
            }
        ),
        doc(
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "attrs": {"spaceAfter": 0},
                        "content": [p(t("x"))],
                    }
                ],
            }
        ),
    ):
        with pytest.raises(ConversionError, match="only supported on paragraph"):
            writer(raw)


def test_paragraph_format_combined_directives_are_deterministic() -> None:
    attrs = {
        "lineHeight": 1.15,
        "spaceAfter": 2,
        "spaceBefore": 0,
        "textIndent": -0.75,
        "indentEnd": 0.5,
        "indentStart": 1.25,
    }
    raw = doc(
        formatted(
            aligned(p(t("formatted para")), "center"),
            **attrs,
        ),
        formatted(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("Title")]},
            indentEnd=6,
            spaceBefore=0,
            lineHeight=1,
        ),
    )
    echoed = doc(
        formatted(
            aligned(p(t("formatted para")), "center"),
            **dict(reversed(list(attrs.items()))),
        ),
        formatted(
            {"type": "heading", "attrs": {"level": 1}, "content": [t("Title")]},
            lineHeight=1,
            spaceBefore=0,
            indentEnd=6,
        ),
    )
    canonical = canon_doc(raw)
    assert export_rst(canonical) == export_rst(canon_doc(echoed))
    assert export_myst(canonical) == export_myst(canon_doc(echoed))

    rst = export_rst(canonical)
    assert (
        ".. rst-class:: sd-align-center sd-indent-start-1p25 sd-indent-end-0p5 "
        "sd-text-indent-h0p75 sd-space-before-0 sd-space-after-2 "
        "sd-line-height-1p15\n\nformatted para"
    ) in rst
    assert (".. rst-class:: sd-indent-end-6 sd-space-before-0 sd-line-height-1") in rst
    assert rst.count(".. rst-class::") == 2

    myst = export_myst(canonical)
    assert (
        "```{rst-class} sd-align-center sd-indent-start-1p25 sd-indent-end-0p5 "
        "sd-text-indent-h0p75 sd-space-before-0 sd-space-after-2 "
        "sd-line-height-1p15\n```\n\nformatted para"
    ) in myst
    assert (
        "```{rst-class} sd-indent-end-6 sd-space-before-0 sd-line-height-1\n```"
    ) in myst
    assert myst.count("{rst-class}") == 2


@pytest.mark.parametrize(
    "attrs",
    [
        {"lineHeight": 1.5, "lineHeightAtLeast": 1.5},
        {"lineHeight": 1.15, "lineHeightExact": 2},
        {"lineHeightAtLeast": 1.5, "lineHeightExact": 2},
        {"lineHeight": 2, "lineHeightAtLeast": 1.5, "lineHeightExact": 2.25},
    ],
)
@pytest.mark.parametrize("fmt", BOTH)
def test_line_spacing_modes_are_mutually_exclusive_in_canon_and_export(
    fmt: str, attrs: dict[str, object]
) -> None:
    writer = export_rst if fmt == "rst" else export_myst
    with pytest.raises(ConversionError, match="Conflicting line-spacing attrs"):
        canon_doc(doc(formatted(p(t("x")), **attrs)))
    with pytest.raises(ConversionError, match="Conflicting line-spacing attrs"):
        canon_doc(
            doc(
                {
                    "type": "blockquote",
                    "content": [formatted(p(t("nested")), **attrs)],
                }
            )
        )
    with pytest.raises(ConversionError, match="Conflicting line-spacing attrs"):
        writer(doc(formatted(p(t("x")), **attrs)))
    with pytest.raises(ConversionError, match="Conflicting line-spacing attrs"):
        writer(
            doc(
                {
                    "type": "blockquote",
                    "content": [formatted(p(t("nested")), **attrs)],
                }
            )
        )


def test_line_spacing_modes_ignore_null_conflicts_and_retain_modes() -> None:
    raw = doc(
        formatted(
            p(t("at least")),
            lineHeight=None,
            lineHeightAtLeast=1.5,
            lineHeightExact=None,
        ),
        formatted(
            p(t("exactly")),
            lineHeight=None,
            lineHeightAtLeast=None,
            lineHeightExact=2.25,
        ),
    )
    assert canon_doc(raw)["content"] == [
        formatted(p(t("at least")), lineHeightAtLeast=1.5),
        formatted(p(t("exactly")), lineHeightExact=2.25),
    ]


@pytest.mark.parametrize("fmt", BOTH)
@pytest.mark.parametrize(
    "attr,value,classes",
    [
        ("lineHeightAtLeast", 0.25, ["sd-line-height-at-least-0p25"]),
        ("lineHeightAtLeast", 1.5, ["sd-line-height-at-least-1p5"]),
        ("lineHeightAtLeast", 4, ["sd-line-height-at-least-4"]),
        ("lineHeightExact", 0.25, ["sd-line-height-exact-0p25"]),
        ("lineHeightExact", 2.25, ["sd-line-height-exact-2p25"]),
        ("lineHeightExact", 4, ["sd-line-height-exact-4"]),
        (
            "lineHeightExact",
            1.75,
            [
                "sd-align-center",
                "sd-indent-start-0p75",
                "sd-space-after-0",
                "sd-line-height-exact-1p75",
            ],
        ),
    ],
)
def test_line_spacing_at_least_and_exactly_roundtrip(
    fmt: str, attr: str, value: float, classes: list[str]
) -> None:
    aligned_para = (
        aligned(p(t("lines")), "center")
        if "sd-align-center" in classes
        else p(t("lines"))
    )
    extra: dict[str, object] = {}
    if "sd-indent-start-0p75" in classes:
        extra["indentStart"] = 0.75
    if "sd-space-after-0" in classes:
        extra["spaceAfter"] = 0
    raw = canon_doc(doc(formatted(aligned_para, **extra, **{attr: value})))
    source = export_rst(raw) if fmt == "rst" else export_myst(raw)
    joined = " ".join(classes)
    assert joined in source
    assert import_document(source, fmt) == raw


@pytest.mark.parametrize("fmt", BOTH)
def test_paragraph_format_import_combined_order_independent_and_duplicates(
    fmt: str,
) -> None:
    classes = [
        "sd-line-height-2p5",
        "sd-space-after-0",
        "sd-align-right",
        "sd-indent-end-1p75",
        "sd-text-indent-1p25",
        "sd-space-before-0p25",
        "sd-indent-start-0p75",
    ]
    duplicate = [classes[0], classes[3], *classes]
    source = (
        f".. rst-class:: {' '.join(duplicate)}\n\npara\n"
        if fmt == "rst"
        else f"```{{rst-class}} {' '.join(duplicate)}\n```\n\npara\n"
    )
    got = import_document(source, fmt)
    assert got["content"] == [
        formatted(
            aligned(p(t("para")), "right"),
            indentStart=0.75,
            indentEnd=1.75,
            textIndent=1.25,
            spaceBefore=0.25,
            spaceAfter=0,
            lineHeight=2.5,
        )
    ]


@pytest.mark.parametrize("fmt", BOTH)
@pytest.mark.parametrize(
    "classes",
    [
        "sd-indent-start-1 sd-indent-start-2",
        "sd-indent-end-1 sd-indent-end-1p25",
        "sd-text-indent-1 sd-text-indent-h1",
        "sd-space-before-0 sd-space-before-0p5",
        "sd-space-after-0 sd-space-after-1",
        "sd-line-height-1 sd-line-height-1p1",
        "sd-line-height-1 sd-line-height-at-least-1p5",
        "sd-line-height-1p15 sd-line-height-exact-2",
        "sd-line-height-at-least-1 sd-line-height-exact-1",
        "sd-line-height-at-least-0",
        "sd-line-height-at-least-4p25",
        "sd-line-height-at-least-1p13",
        "sd-line-height-exact-0",
        "sd-line-height-exact-4p25",
        "sd-line-height-exact-1p13",
        "sd-align-center sd-align-right",
        "sd-indent-start-0p3",
        "sd-line-height-1p15p5",
        "unknown-format-class",
    ],
)
def test_paragraph_format_import_rejects_conflicts_and_unknown_classes(
    fmt: str, classes: str
) -> None:
    source = (
        f".. rst-class:: {classes}\n\npara\n"
        if fmt == "rst"
        else f"```{{rst-class}} {classes}\n```\n\npara\n"
    )
    with pytest.raises(ConversionError):
        import_document(source, fmt)


def test_paragraph_format_section_class_maps_to_heading_only() -> None:
    for fmt, source in (
        (
            "rst",
            (
                "Top\n===\n\nBody.\n\n"
                ".. rst-class:: sd-indent-start-1 sd-space-after-0\n\n"
                "Sec\n---\n\nSub body.\n\n"
                ".. rst-class:: sd-line-height-1p5\n\n"
                "Formatted body.\n"
            ),
        ),
        (
            "myst",
            (
                "# Top\n\nBody.\n\n"
                "```{rst-class} sd-indent-start-1 sd-space-after-0\n```\n\n"
                "## Sec\n\nSub body.\n\n"
                "```{rst-class} sd-line-height-1p5\n```\n\n"
                "Formatted body.\n"
            ),
        ),
    ):
        got = import_document(source, fmt)
        assert got["content"] == [
            {"type": "heading", "attrs": {"level": 1}, "content": [t("Top")]},
            p(t("Body.")),
            {
                "type": "heading",
                "attrs": {"level": 2, "indentStart": 1, "spaceAfter": 0},
                "content": [t("Sec")],
            },
            p(t("Sub body.")),
            formatted(p(t("Formatted body.")), lineHeight=1.5),
        ]


def test_paragraph_format_hard_break_line_block_roundtrip() -> None:
    raw = canon_doc(
        doc(
            formatted(
                p(t("line one"), hb(), t("line two")),
                textAlign="center",
                indentStart=1,
                indentEnd=0.5,
                textIndent=-0.5,
                spaceBefore=0.75,
                spaceAfter=0,
                lineHeight=1.5,
            )
        )
    )
    for fmt in BOTH:
        source = export_rst(raw) if fmt == "rst" else export_myst(raw)
        assert ".. rst-class::" in source or "{rst-class}" in source
        assert import_document(source, fmt) == raw
