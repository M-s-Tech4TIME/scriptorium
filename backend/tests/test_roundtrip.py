"""TipTap ↔ RST/MyST conversion tests (decision 0017).

Covers three directions per the probe-verified parser facts:

1. Export/import round trip of the approved node set (Q-M2-1=A), asserting
   JSON equality AND source idempotency across both writers.
2. Fail-loud cases — constructs docutils 0.22.4 cannot represent exactly
   (no inline nesting; edge-space-inline-markup rules) raise ConversionError.
3. Source-side imports (RST/MyST) — including the docutils title/subtitle
   collapse, CJK heading width, and fail-loud unknown roles/tables/images.
"""

from __future__ import annotations

import pytest
from pygments.lexers import get_lexer_by_name

from app.conversion.export_myst import export_myst
from app.conversion.export_rst import export_rst
from app.conversion.import_doc import import_document
from app.conversion.languages import LANGUAGE_LABELS, SOURCE_ALIASES
from app.conversion.tiptap import ConversionError, Mark, Node, canon_doc, new_text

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
    # docutils 0.22.4 parses nothing inside strong — the JSON mirrors that.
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
