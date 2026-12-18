"""Canonical page-path rules shared by history and serving (decision 0041).

The build's docname rules (decision 0026) are the source of truth:
a node lives at ``{book_slug}/{ancestor slugs}/{leaf(node.slug)}`` where
only the leaf slug ``index`` is mangled to ``index-p``; every grimoire
also has a generated master document at ``{book_slug}/index``.

Page aliases store these docnames (without the serving ``.html``
extension). A path is always at least two slug segments so traversal,
extensions, and empty paths are rejected at the trust boundaries.
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any, Protocol

SLUG_RE = re.compile(r"[a-z0-9-]+")
ALIAS_PATH_RE = re.compile(r"[a-z0-9-]+(?:/[a-z0-9-]+)+")


class PathNode(Protocol):
    @property
    def id(self) -> Any: ...

    @property
    def parent_id(self) -> Any: ...

    @property
    def slug(self) -> str: ...


@dataclass(frozen=True)
class NodePathRow:
    id: Any
    parent_id: Any | None
    slug: str


def leaf_slug(slug: str) -> str:
    """Match sourcegen's leaf rule: only a leaf ``index`` is mangled."""
    return "index-p" if slug == "index" else slug


def node_docname(book_slug: str, ancestors: Sequence[str], slug: str) -> str:
    parts = [book_slug, *ancestors, leaf_slug(slug)]
    return "/".join(parts)


def book_master_docname(book_slug: str) -> str:
    return f"{book_slug}/index"


def valid_alias_path(path: str) -> bool:
    return bool(ALIAS_PATH_RE.fullmatch(path))


def all_node_docnames(
    book_slug: str,
    rows: Sequence[PathNode] | Sequence[NodePathRow],
) -> dict[Any, str]:
    """Compute the docname for every node row; reject cycles and orphans."""
    by_id = {row.id: row for row in rows}
    ancestor_cache: dict[Any, list[str]] = {}

    def ancestor_slugs(node_id: Any, trail: frozenset[Any]) -> list[str]:
        cached = ancestor_cache.get(node_id)
        if cached is not None:
            return cached
        if node_id in trail:
            raise ValueError("Node hierarchy contains a cycle.")
        row = by_id.get(node_id)
        if row is None:
            raise ValueError("Node hierarchy references an unknown parent.")
        if row.parent_id is None:
            result: list[str] = []
        else:
            parent = by_id.get(row.parent_id)
            if parent is None:
                raise ValueError("Node hierarchy references an unknown parent.")
            result = [
                *ancestor_slugs(parent.id, trail | {node_id}),
                str(parent.slug),
            ]
        ancestor_cache[node_id] = result
        return result

    result: dict[Any, str] = {}
    for row in rows:
        ancestors = ancestor_slugs(row.id, frozenset())
        result[row.id] = node_docname(book_slug, ancestors, str(row.slug))
    return result
