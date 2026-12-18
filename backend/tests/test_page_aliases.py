"""Page-level path aliases — pure path rules (decision 0041).

Pins the canonical docname/path contract shared by alias recording,
serving, restore validation, and CLI verify: docnames match sourcegen's
ancestor-raw/leaf-`index` rule, the generated book master is
``{book_slug}/index``, and stored alias paths are always at least two
slug segments with no traversal or extension.
"""

from __future__ import annotations

from typing import Any

import pytest

from app.serving.paths import (
    NodePathRow,
    all_node_docnames,
    book_master_docname,
    leaf_slug,
    node_docname,
    valid_alias_path,
)
from app.sphinx.sourcegen import SnapshotNode, StagedBook, plan_site


def _doc(text: str) -> dict[str, Any]:
    return {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": text}],
            }
        ],
    }


@pytest.mark.parametrize(
    "path",
    [
        "book/page",
        "book/chapter/page",
        "a/b/c-d-e",
        "book/index",
        "book/index-p",
    ],
)
def test_valid_alias_path_accepts_canonical_docnames(path: str) -> None:
    assert valid_alias_path(path) is True


@pytest.mark.parametrize(
    "path",
    [
        "",
        "book",
        "/book/page",
        "book/page/",
        "book//page",
        "Book/page",
        "book/Page",
        "book/page.html",
        "book/../page",
        "book/./page",
        "book/page extra",
        "book/under_score",
        "book/page\n",
        "book\\page",
    ],
)
def test_valid_alias_path_rejects_noncanonical_or_unsafe(path: str) -> None:
    assert valid_alias_path(path) is False


def test_docname_helpers_and_sourcegen_parity() -> None:
    """The build's staged filenames are the single source of truth."""
    nodes = (
        SnapshotNode(
            id="chapter",
            kind="chapter",
            slug="index",
            title="Ancestor index",
            children=(
                SnapshotNode(
                    id="leaf",
                    kind="folio",
                    slug="leaf",
                    title="Leaf",
                    tiptap=_doc("leaf body"),
                ),
                SnapshotNode(
                    id="index-leaf",
                    kind="folio",
                    slug="index",
                    title="Index leaf",
                    tiptap=_doc("index leaf body"),
                ),
            ),
        ),
        SnapshotNode(
            id="root-folio",
            kind="folio",
            slug="intro",
            title="Intro",
            tiptap=_doc("intro body"),
        ),
    )
    book = StagedBook(
        slug="book",
        title="Book",
        source_format="rst",
        nodes=nodes,
    )
    plan = plan_site("Site", [book])

    rows = [
        NodePathRow(id="chapter", parent_id=None, slug="index"),
        NodePathRow(id="leaf", parent_id="chapter", slug="leaf"),
        NodePathRow(id="index-leaf", parent_id="chapter", slug="index"),
        NodePathRow(id="root-folio", parent_id=None, slug="intro"),
    ]
    computed = all_node_docnames("book", rows)
    assert computed == {
        "chapter": "book/index-p",
        "leaf": "book/index/leaf",
        "index-leaf": "book/index/index-p",
        "root-folio": "book/intro",
    }
    assert leaf_slug("index") == "index-p"
    assert leaf_slug("other") == "other"
    assert node_docname("book", ("index",), "index") == "book/index/index-p"
    assert book_master_docname("book") == "book/index"
    assert f"{book_master_docname('book')}.rst" in plan.files
    assert {f"{docname}.rst" for docname in computed.values()} <= set(plan.files)
    staged_nodes = {
        name
        for name in plan.files
        if name.startswith("book/") and name != "book/index.rst"
    }
    assert staged_nodes == {f"{docname}.rst" for docname in computed.values()}


def test_all_node_docnames_rejects_cycles_and_orphans() -> None:
    cycle = [
        NodePathRow(id="a", parent_id="b", slug="a"),
        NodePathRow(id="b", parent_id="a", slug="b"),
    ]
    with pytest.raises(ValueError, match="cycle"):
        all_node_docnames("book", cycle)

    orphan = [NodePathRow(id="a", parent_id="missing", slug="a")]
    with pytest.raises(ValueError, match="unknown parent"):
        all_node_docnames("book", orphan)


def test_all_node_docnames_is_order_independent() -> None:
    rows = [
        NodePathRow(id="child", parent_id="parent", slug="child"),
        NodePathRow(id="parent", parent_id=None, slug="index"),
    ]
    expected = {"parent": "book/index-p", "child": "book/index/child"}
    assert all_node_docnames("book", rows) == expected
    assert all_node_docnames("book", list(reversed(rows))) == expected
