"""Scriptorium list styles for published Sphinx output (decision 0054).

First-party, trusted Sphinx extension materialized beside the staged
``conf.py`` as ``scriptorium_lists.py`` and loaded as
``scriptorium_lists``. It closes the source → published bridge for the
list-style library without a new dependency, inline style, or CSP
change:

- derives ``sd-list-<token>`` classes from native RST/MyST list attrs
  when the source carries no explicit style class (explicit classes are
  authoritative);
- adds ``sd-depth-1..3`` cycle classes for the three-step automatic
  bullet/ordered marker cycle across mixed nesting;
- adds ``sd-list-marker-bold/italic/underline`` classes to list items
  whose first paragraph is uniformly marked (marker formatting mirrors
  the list text);
- restores ``role="list"`` on list elements so custom ``::before``
  markers keep list semantics for assistive technology.
"""

from __future__ import annotations

import re
from collections.abc import Iterable

from docutils import nodes
from sphinx.application import Sphinx
from sphinx.writers.html5 import HTML5Translator

_ENUM_FAMILIES = {
    "arabic": "decimal",
    "loweralpha": "lower-alpha",
    "upperalpha": "upper-alpha",
    "lowerroman": "lower-roman",
    "upperroman": "upper-roman",
}

_RAW_TAG_RE = re.compile(r"<\s*(/?)\s*(strong|b|em|i|u)\b[^>]*>", re.IGNORECASE)
_TAG_MARKS = {
    "strong": "bold",
    "b": "bold",
    "em": "italic",
    "i": "italic",
    "u": "underline",
}


def _native_bullet_style(node: nodes.Element) -> str | None:
    bullet = str(node.get("bullet") or "-")
    if bullet == "\u2022":
        return "bullet-disc"
    if bullet == "+":
        return "bullet-plus"
    return None


def _native_ordered_style(node: nodes.Element) -> str | None:
    enumtype = str(node.get("enumtype") or "arabic")
    prefix = str(node.get("prefix") or "")
    suffix = str(node.get("suffix") or ".")
    family = _ENUM_FAMILIES.get(enumtype)
    if family is None:
        return None
    if prefix == "" and suffix == ".":
        delimiter = "period"
    elif prefix == "" and suffix == ")":
        delimiter = "paren"
    elif prefix == "(" and suffix == ")":
        delimiter = "parens"
    else:
        return None
    token = f"ordered-{family}-{delimiter}"
    # Plain decimal-period is the automatic default; explicit choice is
    # represented by the source class directive, which stays untouched.
    if token == "ordered-decimal-period":
        return None
    return token


def _derive_list_style(node: nodes.Element) -> str | None:
    if isinstance(node, nodes.enumerated_list):
        return _native_ordered_style(node)
    if isinstance(node, nodes.bullet_list):
        return _native_bullet_style(node)
    return None


class _MarkerScan:
    """Collect the mark set of every non-whitespace character in a node."""

    def __init__(self) -> None:
        self.marks: list[frozenset[str]] = []
        self.stack: set[str] = set()

    def _record_text(self, text: str) -> None:
        if not text.strip():
            return
        marks = frozenset(self.stack)
        self.marks.extend(marks for _ in text if not _.isspace())

    def walk(self, node: nodes.Node) -> None:
        if isinstance(node, nodes.Text):
            self._record_text(str(node))
            return
        if isinstance(node, nodes.raw):
            self._walk_raw(node.astext())
            return
        if isinstance(node, nodes.strong):
            self._enter("bold", node)
            return
        if isinstance(node, nodes.emphasis):
            self._enter("italic", node)
            return
        if isinstance(node, nodes.inline) and "underline" in (
            node.get("classes") or []
        ):
            self._enter("underline", node)
            return
        children = getattr(node, "children", None)
        if isinstance(children, Iterable):
            for child in children:
                self.walk(child)

    def _enter(self, mark: str, node: nodes.Node) -> None:
        self.stack.add(mark)
        try:
            for child in getattr(node, "children", []):
                self.walk(child)
        finally:
            self.stack.discard(mark)

    def _walk_raw(self, raw: str) -> None:
        position = 0
        for match in _RAW_TAG_RE.finditer(raw):
            if match.start() > position:
                self._record_text(raw[position : match.start()])
            closing = bool(match.group(1))
            mark = _TAG_MARKS[match.group(2).lower()]
            if closing:
                self.stack.discard(mark)
            else:
                self.stack.add(mark)
            position = match.end()
        if position < len(raw):
            self._record_text(raw[position:])

    def uniform_marks(self) -> set[str]:
        """Return marker traits carried by every non-whitespace character."""
        if not self.marks:
            return set()
        common = set(self.marks[0])
        for marks in self.marks[1:]:
            common &= marks
        return common


def _first_paragraph_marks(item: nodes.list_item) -> set[str]:
    for child in item.children:
        if isinstance(child, nodes.paragraph):
            scan = _MarkerScan()
            scan.walk(child)
            return scan.uniform_marks()
    return set()


def _add_classes(node: nodes.Element, classes: Iterable[str]) -> None:
    current = list(node.get("classes") or [])
    changed = False
    for cls in classes:
        if cls and cls not in current:
            current.append(cls)
            changed = True
    if changed:
        node["classes"] = current


def _process_list(node: nodes.Element, *, depth: int) -> None:
    list_kinds = (nodes.bullet_list, nodes.enumerated_list)
    if isinstance(node, list_kinds):
        depth += 1
        if not any(
            str(cls).startswith("sd-list-") for cls in (node.get("classes") or [])
        ):
            style = _derive_list_style(node)
            if style is not None:
                _add_classes(node, [f"sd-list-{style}"])
        cycle = ((depth - 1) % 3) + 1
        _add_classes(node, [f"sd-depth-{cycle}"])
        for child in node.children:
            if isinstance(child, nodes.list_item):
                marks = _first_paragraph_marks(child)
                marker_classes: list[str] = []
                if "bold" in marks:
                    marker_classes.append("sd-list-marker-bold")
                if "italic" in marks:
                    marker_classes.append("sd-list-marker-italic")
                if "underline" in marks:
                    marker_classes.append("sd-list-marker-underline")
                if marker_classes:
                    _add_classes(child, marker_classes)
    for child in getattr(node, "children", []):
        if isinstance(child, nodes.Element):
            _process_list(child, depth=depth)


def _process_doctree(app: Sphinx, doctree: nodes.document) -> None:
    del app
    _process_list(doctree, depth=0)


class ScriptoriumHTML5Translator(HTML5Translator):
    """HTML5 translator restoring list semantics for custom markers."""

    def starttag(
        self,
        node: nodes.Element,
        tagname: str,
        suffix: str = "\n",
        empty: bool = False,
        **attributes: object,
    ) -> str:
        if tagname in {"ul", "ol"} and "role" not in attributes:
            attributes["role"] = "list"
        return str(
            super().starttag(
                node,
                tagname,
                suffix=suffix,
                empty=empty,
                **attributes,
            )
        )


def setup(app: Sphinx) -> dict[str, object]:
    app.connect("doctree-read", _process_doctree)
    app.set_translator("html", ScriptoriumHTML5Translator, override=True)
    return {
        "version": "1.0",
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
