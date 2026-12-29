"""List style library conversion and validation tests (decision 0054)."""

from __future__ import annotations

import pytest

from app.conversion.export_myst import export_myst
from app.conversion.export_rst import export_rst
from app.conversion.import_doc import import_document
from app.conversion.tiptap import (
    BULLET_LIST_STYLES,
    DEFAULT_BULLET_LIST_STYLE,
    DEFAULT_ORDERED_LIST_STYLE,
    LIST_STYLE_CLASSES,
    LIST_STYLES,
    ORDERED_LIST_DELIMITERS,
    ORDERED_LIST_FAMILIES,
    ORDERED_LIST_STYLES,
    ConversionError,
    Node,
    canon_doc,
    canonical_list_style,
    list_style_class,
    list_style_from_classes,
    validate_list_style_tree,
)

BOTH = ("rst", "myst")
WRITERS = {"rst": export_rst, "myst": export_myst}


def t(text: str, *marks: str) -> Node:
    node: Node = {"type": "text", "text": text}
    if marks:
        node["marks"] = [{"type": mark} for mark in marks]
    return node


def p(*content: Node) -> Node:
    return {"type": "paragraph", "content": list(content)}


def item(text: str) -> Node:
    return {"type": "listItem", "content": [p(t(text))]}


def bullet_doc(style: str | None = None) -> Node:
    node: Node = {
        "type": "bulletList",
        "content": [item("first"), item("second")],
    }
    if style is not None:
        node["attrs"] = {"listStyle": style}
    return canon_doc({"type": "doc", "content": [node]})


def ordered_doc(
    style: str | None = None,
    *,
    start: int = 1,
    items: int = 2,
) -> Node:
    attrs: dict[str, object] = {}
    if style is not None:
        attrs["listStyle"] = style
    if start != 1:
        attrs["start"] = start
    node: Node = {
        "type": "orderedList",
        "content": [item(f"item {index}") for index in range(items)],
    }
    if attrs:
        node["attrs"] = attrs
    return canon_doc({"type": "doc", "content": [node]})


def test_list_style_catalog_and_source_classes() -> None:
    assert len(BULLET_LIST_STYLES) == 15
    assert len(ORDERED_LIST_STYLES) == 15
    assert len(LIST_STYLES) == 30
    assert BULLET_LIST_STYLES == {
        "bullet-disc": "\u2022",
        "bullet-circle": "\u25cb",
        "bullet-square": "\u25a0",
        "bullet-square-hollow": "\u25a1",
        "bullet-star": "\u2605",
        "bullet-arrow": "\u2192",
        "bullet-plus": "+",
        "bullet-dash": "\u2013",
        "bullet-diamond": "\u25c6",
        "bullet-diamond-hollow": "\u25c7",
        "bullet-four-diamonds": "\u2756",
        "bullet-arrowhead": "\u27a2",
        "bullet-check": "\u2713",
        "bullet-cross": "\u2717",
        "bullet-square-shadow": "\u2751",
    }
    assert "\u263a" not in BULLET_LIST_STYLES.values()
    assert "\u2639" not in BULLET_LIST_STYLES.values()
    assert ORDERED_LIST_FAMILIES == (
        "upper-roman",
        "upper-alpha",
        "decimal",
        "lower-alpha",
        "lower-roman",
    )
    assert ORDERED_LIST_DELIMITERS == ("period", "paren", "parens")
    assert set(ORDERED_LIST_STYLES) == {
        f"ordered-{family}-{delimiter}"
        for family in ORDERED_LIST_FAMILIES
        for delimiter in ORDERED_LIST_DELIMITERS
    }
    assert LIST_STYLE_CLASSES == {token: f"sd-list-{token}" for token in LIST_STYLES}
    assert DEFAULT_BULLET_LIST_STYLE == "bullet-disc"
    assert DEFAULT_ORDERED_LIST_STYLE == "ordered-decimal-period"
    assert list_style_class("bullet-arrow") == "sd-list-bullet-arrow"
    assert list_style_class(None) is None
    assert canonical_list_style("bulletList", "bullet-disc") == "bullet-disc"
    assert canonical_list_style("orderedList", None) is None


def test_canon_doc_validates_and_canonicalizes_list_styles() -> None:
    for token in BULLET_LIST_STYLES:
        got = canon_doc(
            {
                "type": "doc",
                "content": [
                    {
                        "type": "bulletList",
                        "attrs": {"listStyle": token},
                        "content": [item("x")],
                    }
                ],
            }
        )
        assert got["content"][0]["attrs"] == {"listStyle": token}
    for token in ORDERED_LIST_STYLES:
        got = canon_doc(
            {
                "type": "doc",
                "content": [
                    {
                        "type": "orderedList",
                        "attrs": {"listStyle": token},
                        "content": [item("x")],
                    }
                ],
            }
        )
        assert got["content"][0]["attrs"] == {"listStyle": token}

    # Explicit default stays stored; null/absent means automatic depth cycling.
    assert bullet_doc("bullet-disc")["content"][0]["attrs"] == {
        "listStyle": "bullet-disc"
    }
    explicit_default = ordered_doc("ordered-decimal-period")
    assert explicit_default["content"][0]["attrs"] == {
        "listStyle": "ordered-decimal-period"
    }
    auto = canon_doc(
        {
            "type": "doc",
            "content": [
                {
                    "type": "bulletList",
                    "attrs": {"listStyle": None},
                    "content": [item("x")],
                },
                {
                    "type": "orderedList",
                    "attrs": {"listStyle": None, "start": 1},
                    "content": [item("y")],
                },
            ],
        }
    )
    assert "attrs" not in auto["content"][0]
    assert "attrs" not in auto["content"][1]

    invalid_cases: list[tuple[str, object, str]] = [
        (
            "bulletList",
            {"listStyle": "ordered-decimal-period"},
            "not valid on a bulletList",
        ),
        (
            "orderedList",
            {"listStyle": "bullet-disc"},
            "not valid on an orderedList",
        ),
        ("bulletList", {"listStyle": "bullet-nope"}, "Unsupported listStyle"),
        ("orderedList", {"listStyle": "ordered-decimal"}, "Unsupported listStyle"),
        ("bulletList", {"listStyle": 3}, "listStyle must be a string"),
        ("orderedList", {"listStyle": True}, "listStyle must be a string"),
    ]
    for kind, attrs, fragment in invalid_cases:
        with pytest.raises(ConversionError, match=fragment):
            canon_doc(
                {
                    "type": "doc",
                    "content": [{"type": kind, "attrs": attrs, "content": [item("x")]}],
                }
            )
    for kind in ("paragraph", "heading", "listItem"):
        with pytest.raises(ConversionError, match="only supported on bulletList"):
            canon_doc(
                {
                    "type": "doc",
                    "content": [
                        {
                            "type": kind,
                            **(
                                {"attrs": {"level": 2, "listStyle": "bullet-disc"}}
                                if kind == "heading"
                                else {"attrs": {"listStyle": "bullet-disc"}}
                            ),
                            **(
                                {"content": [item("x")]}
                                if kind == "listItem"
                                else {"content": [t("x")]}
                            ),
                        }
                    ],
                }
            )


def test_list_style_from_classes_is_authoritative_and_fail_loud() -> None:
    assert list_style_from_classes(
        ["foo", "sd-list-bullet-star"], kind="bulletList"
    ) == (
        "bullet-star",
        ["foo"],
    )
    assert list_style_from_classes(
        ["sd-list-ordered-upper-roman-parens", "bar"], kind="orderedList"
    ) == ("ordered-upper-roman-parens", ["bar"])
    assert list_style_from_classes(["plain"], kind="bulletList") == (None, ["plain"])
    assert list_style_from_classes([], kind="orderedList") == (None, [])

    with pytest.raises(ConversionError, match="Unknown list style class"):
        list_style_from_classes(["sd-list-bullet-nope"], kind="bulletList")
    with pytest.raises(ConversionError, match="not valid on a bulletList"):
        list_style_from_classes(["sd-list-ordered-decimal-period"], kind="bulletList")
    with pytest.raises(ConversionError, match="not valid on an orderedList"):
        list_style_from_classes(["sd-list-bullet-star"], kind="orderedList")
    with pytest.raises(ConversionError, match="Conflicting list style classes"):
        list_style_from_classes(
            ["sd-list-bullet-disc", "sd-list-bullet-star"], kind="bulletList"
        )


@pytest.mark.parametrize("fmt", BOTH)
@pytest.mark.parametrize(
    "node",
    [
        {
            "type": "bulletList",
            "attrs": {"listStyle": "bullet-nope"},
            "content": [item("x")],
        },
        {
            "type": "orderedList",
            "attrs": {"listStyle": "bullet-disc"},
            "content": [item("x")],
        },
        {
            "type": "paragraph",
            "attrs": {"listStyle": "bullet-disc"},
            "content": [t("x")],
        },
    ],
)
def test_export_rejects_invalid_or_wrong_node_list_styles(fmt: str, node: Node) -> None:
    raw: Node = {"type": "doc", "content": [node]}
    with pytest.raises(ConversionError):
        WRITERS[fmt](raw)


def test_validate_list_style_tree_walks_nested_nodes() -> None:
    validate_list_style_tree(
        {
            "type": "doc",
            "content": [
                {
                    "type": "orderedList",
                    "attrs": {"listStyle": "ordered-decimal-paren"},
                    "content": [
                        {
                            "type": "listItem",
                            "content": [
                                p(t("x")),
                                {
                                    "type": "bulletList",
                                    "attrs": {"listStyle": "bullet-check"},
                                    "content": [item("nested")],
                                },
                            ],
                        }
                    ],
                }
            ],
        }
    )
    with pytest.raises(ConversionError, match="only supported on bulletList"):
        validate_list_style_tree(
            {
                "type": "doc",
                "content": [
                    {
                        "type": "bulletList",
                        "content": [
                            {
                                "type": "listItem",
                                "content": [
                                    {
                                        "type": "paragraph",
                                        "attrs": {"listStyle": "bullet-disc"},
                                    }
                                ],
                            }
                        ],
                    }
                ],
            }
        )


RST_NATIVE_MARKERS = {
    "ordered-upper-roman-period": "I. ",
    "ordered-upper-roman-paren": "I) ",
    "ordered-upper-roman-parens": "(I) ",
    "ordered-upper-alpha-period": "A. ",
    "ordered-upper-alpha-paren": "A) ",
    "ordered-upper-alpha-parens": "(A) ",
    "ordered-decimal-period": "1. ",
    "ordered-decimal-paren": "1) ",
    "ordered-decimal-parens": "(1) ",
    "ordered-lower-alpha-period": "a. ",
    "ordered-lower-alpha-paren": "a) ",
    "ordered-lower-alpha-parens": "(a) ",
    "ordered-lower-roman-period": "i. ",
    "ordered-lower-roman-paren": "i) ",
    "ordered-lower-roman-parens": "(i) ",
}


@pytest.mark.parametrize("token", ORDERED_LIST_STYLES)
def test_rst_ordered_native_marker_formats_roundtrip(token: str) -> None:
    doc = ordered_doc(token)
    source = export_rst(doc)
    directive = f".. rst-class:: sd-list-{token}"
    if token == DEFAULT_ORDERED_LIST_STYLE:
        assert source.startswith(directive)
        assert "1. item 0" in source
    else:
        assert directive not in source
        assert source.startswith(RST_NATIVE_MARKERS[token])
    assert import_document(source, "rst") == doc
    assert export_rst(import_document(source, "rst")) == source


def test_ordered_auto_roundtrips_plain_numeric_without_class() -> None:
    doc = ordered_doc(None)
    rst_source = export_rst(doc)
    assert rst_source.startswith("1. item 0")
    assert "rst-class" not in rst_source
    assert import_document(rst_source, "rst") == doc

    myst_source = export_myst(doc)
    assert myst_source.startswith("1. item 0")
    assert "rst-class" not in myst_source
    assert import_document(myst_source, "myst") == doc


@pytest.mark.parametrize("token", ORDERED_LIST_STYLES)
@pytest.mark.parametrize("start", [0, 1, 3, 9, 27, 5000])
def test_ordered_style_start_roundtrip_and_rst_fallback(token: str, start: int) -> None:
    doc = ordered_doc(token, start=start)
    rst_source = export_rst(doc)
    back = import_document(rst_source, "rst")
    assert back == doc
    assert export_rst(back) == rst_source

    family = token.removeprefix("ordered-").rsplit("-", 1)[0]
    if token == DEFAULT_ORDERED_LIST_STYLE:
        representable = False
    elif family == "decimal":
        representable = start >= 0
    elif family in ("lower-alpha", "upper-alpha"):
        representable = 1 <= start <= 26 and start != 9 and start + 1 <= 26
    else:
        representable = (
            1 <= start
            and start not in {5, 10, 50, 100, 500, 1000}
            and start + 1 <= 4999
        )
    directive = f".. rst-class:: sd-list-{token}"
    if representable:
        assert directive not in rst_source
        if start == 1:
            assert rst_source.startswith(RST_NATIVE_MARKERS[token])
    else:
        assert rst_source.startswith(directive)
        assert f"{start}. item 0" in rst_source

    myst_source = export_myst(doc)
    myst_back = import_document(myst_source, "myst")
    assert myst_back == doc
    assert export_myst(myst_back) == myst_source
    if token == "ordered-decimal-paren":
        assert "rst-class" not in myst_source
        assert myst_source.startswith(f"{start}) item 0")
    else:
        assert myst_source.startswith(f"```{{rst-class}} sd-list-{token}")
        assert f"{start}. item 0" in myst_source


@pytest.mark.parametrize("token", ORDERED_LIST_STYLES)
def test_myst_ordered_styles_use_native_paren_or_class_directives(
    token: str,
) -> None:
    doc = ordered_doc(token)
    source = export_myst(doc)
    if token == "ordered-decimal-paren":
        assert source.startswith("1) item 0")
        assert "rst-class" not in source
    else:
        assert source.startswith(f"```{{rst-class}} sd-list-{token}")
        assert "1. item 0" in source
    assert import_document(source, "myst") == doc
    assert export_myst(import_document(source, "myst")) == source


@pytest.mark.parametrize(
    "source,expected_style,start",
    [
        ("1. one\n\n2. two\n", None, 1),
        ("3. one\n\n4. two\n", None, 3),
        ("1) one\n\n2) two\n", "ordered-decimal-paren", 1),
        ("4) one\n\n5) two\n", "ordered-decimal-paren", 4),
    ],
)
def test_myst_native_ordered_mapping(
    source: str, expected_style: str | None, start: int
) -> None:
    items = [item("one"), item("two")]
    doc = import_document(source, "myst")
    node = doc["content"][0]
    assert node["type"] == "orderedList"
    assert node.get("attrs", {}).get("listStyle") == expected_style
    if start != 1:
        assert node["attrs"]["start"] == start
    assert node["content"] == items


@pytest.mark.parametrize("token", BULLET_LIST_STYLES)
def test_rst_bullet_style_roundtrip_and_native_mappings(token: str) -> None:
    doc = bullet_doc(token)
    source = export_rst(doc)
    if token == "bullet-disc":
        assert source.startswith("\u2022 first")
        assert "rst-class" not in source
    elif token == "bullet-plus":
        assert source.startswith("+ first")
        assert "rst-class" not in source
    else:
        assert source.startswith(f".. rst-class:: sd-list-{token}")
        assert "- first" in source
    assert import_document(source, "rst") == doc
    assert export_rst(import_document(source, "rst")) == source


@pytest.mark.parametrize("token", BULLET_LIST_STYLES)
def test_myst_bullet_style_roundtrip_and_native_mappings(token: str) -> None:
    doc = bullet_doc(token)
    source = export_myst(doc)
    if token == "bullet-plus":
        assert source.startswith("+ first")
        assert "rst-class" not in source
    else:
        assert source.startswith(f"```{{rst-class}} sd-list-{token}")
        assert "- first" in source
    assert import_document(source, "myst") == doc
    assert export_myst(import_document(source, "myst")) == source


def test_rst_bullet_native_and_default_structural_markers() -> None:
    auto = bullet_doc(None)
    source = export_rst(auto)
    assert source.startswith("- first")
    assert "rst-class" not in source
    assert import_document(source, "rst") == auto

    for marker in ("-", "*", "\u2023", "\u2043"):
        got = import_document(f"{marker} item\n", "rst")
        node = got["content"][0]
        assert node["type"] == "bulletList"
        assert "attrs" not in node

    disc = import_document("\u2022 item\n", "rst")
    assert disc["content"][0]["attrs"] == {"listStyle": "bullet-disc"}
    plus = import_document("+ item\n", "rst")
    assert plus["content"][0]["attrs"] == {"listStyle": "bullet-plus"}


def test_myst_bullet_native_and_default_structural_markers() -> None:
    auto = bullet_doc(None)
    source = export_myst(auto)
    assert source.startswith("- first")
    assert "rst-class" not in source
    assert import_document(source, "myst") == auto

    for marker in ("-", "*"):
        got = import_document(f"{marker} item\n", "myst")
        node = got["content"][0]
        assert node["type"] == "bulletList"
        assert "attrs" not in node
    plus = import_document("+ item\n", "myst")
    assert plus["content"][0]["attrs"] == {"listStyle": "bullet-plus"}


def test_source_class_same_as_native_style_is_accepted() -> None:
    rst = import_document(".. rst-class:: sd-list-bullet-plus\n\n+ item\n", "rst")
    assert rst["content"][0]["attrs"] == {"listStyle": "bullet-plus"}
    rst_ordered = import_document(
        ".. rst-class:: sd-list-ordered-decimal-paren\n\n1) item\n", "rst"
    )
    assert rst_ordered["content"][0]["attrs"] == {"listStyle": "ordered-decimal-paren"}
    myst = import_document(
        "```{rst-class} sd-list-bullet-plus\n```\n\n+ item\n", "myst"
    )
    assert myst["content"][0]["attrs"] == {"listStyle": "bullet-plus"}
    myst_ordered = import_document(
        "```{rst-class} sd-list-ordered-decimal-paren\n```\n\n1) item\n",
        "myst",
    )
    assert myst_ordered["content"][0]["attrs"] == {"listStyle": "ordered-decimal-paren"}


@pytest.mark.parametrize(
    "fmt,source,fragment",
    [
        (
            "rst",
            ".. rst-class:: sd-list-ordered-upper-roman-period\n\na. one\n",
            "conflicts with native ordered",
        ),
        (
            "rst",
            ".. rst-class:: sd-list-bullet-disc\n\n+ one\n",
            "conflicts with native bullet",
        ),
        (
            "rst",
            ".. rst-class:: sd-list-bullet-nope\n\n- one\n",
            "Unknown list style class",
        ),
        (
            "rst",
            ".. rst-class:: sd-list-ordered-decimal-period\n\n- one\n",
            "not valid on a bulletList",
        ),
        (
            "rst",
            ".. rst-class:: sd-list-bullet-star\n\n1. one\n",
            "not valid on an orderedList",
        ),
        (
            "rst",
            ".. rst-class:: sd-list-bullet-disc sd-list-bullet-star\n\n- one\n",
            "Conflicting list style classes",
        ),
        (
            "myst",
            "```{rst-class} sd-list-bullet-disc\n```\n\n+ one\n",
            "conflicts with native bullet",
        ),
        (
            "myst",
            "```{rst-class} sd-list-ordered-upper-roman-period\n```\n\n1) one\n",
            "conflicts with native ordered",
        ),
        (
            "myst",
            "```{rst-class} sd-list-ordered-decimal-period\n```\n\n1) one\n",
            "conflicts with native ordered",
        ),
        (
            "myst",
            "```{rst-class} sd-list-bullet-nope\n```\n\n- one\n",
            "Unknown list style class",
        ),
        (
            "myst",
            "```{rst-class} sd-list-ordered-decimal-period\n```\n\n- one\n",
            "not valid on a bulletList",
        ),
        (
            "myst",
            "```{rst-class} sd-list-bullet-star\n```\n\n1. one\n",
            "not valid on an orderedList",
        ),
        (
            "myst",
            "```{rst-class} sd-list-bullet-disc sd-list-bullet-star\n```\n\n- one\n",
            "Conflicting list style classes",
        ),
    ],
)
def test_list_source_validation_fails_loud(
    fmt: str, source: str, fragment: str
) -> None:
    with pytest.raises(ConversionError, match=fragment):
        import_document(source, fmt)


@pytest.mark.parametrize(
    "fmt,source,expected_style",
    [
        (
            "rst",
            ".. rst-class:: foo\n\n- one\n",
            None,
        ),
        (
            "rst",
            ".. rst-class:: foo sd-list-bullet-star\n\n- one\n",
            "bullet-star",
        ),
        (
            "myst",
            "```{class} foo\n```\n\n- one\n",
            None,
        ),
        (
            "myst",
            "```{rst-class} foo sd-list-bullet-star\n```\n\n- one\n",
            "bullet-star",
        ),
    ],
)
def test_unrelated_list_classes_are_ignored(
    fmt: str, source: str, expected_style: str | None
) -> None:
    got = import_document(source, fmt)
    node = got["content"][0]
    assert node["type"] == "bulletList"
    assert node.get("attrs", {}).get("listStyle") == expected_style
