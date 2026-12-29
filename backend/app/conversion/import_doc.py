"""Import RST or MyST source → TipTap JSON (`tiptap@1`, decision 0010/0017).

Usage: `import_document(text, source_format="rst" | "myst")`.
Both formats parse into docutils doctrees (MyST via
`myst_parser.parsers.docutils_.Parser`), so one walker imports both.
Fails loudly (ConversionError) on constructs outside the approved set and on
docutils error-level problems (e.g. unknown roles) — deliberate integrity
choice over silent degradation.
"""

from __future__ import annotations

import re
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

from docutils import nodes
from docutils.core import publish_doctree
from docutils.nodes import Node as DocutilsNode
from docutils.parsers.rst import directives
from docutils.parsers.rst.directives.admonitions import BaseAdmonition
from myst_parser.config.main import (
    MdParserConfig,
    TopmatterReadError,
    merge_file_level,
    read_topmatter,
)
from myst_parser.mdit_to_docutils.base import DocutilsRenderer, token_line
from myst_parser.parsers.docutils_ import Parser as _MystParserBase
from myst_parser.parsers.docutils_ import create_myst_config
from myst_parser.parsers.mdit import create_md_parser
from myst_parser.warnings_ import MystWarnings, create_warning

from .languages import LanguageError, source_language
from .tiptap import (
    DEFAULT_ORDERED_LIST_STYLE,
    ConversionError,
    Mark,
    Node,
    canon_doc,
    list_style_from_classes,
    new_node,
    new_text,
    paragraph_attrs_from_classes,
)


class _SeeAlsoNode(nodes.Admonition, nodes.Element):  # type: ignore[misc]
    """Standalone Sphinx `seealso` admonition node (no Sphinx needed)."""


class _SeeAlsoDirective(BaseAdmonition):  # type: ignore[misc]
    node_class = _SeeAlsoNode
    has_content = True


class _GenericAdmonitionDirective(BaseAdmonition):  # type: ignore[misc]
    """Docutils generic admonition with fail-loud :class:/:name: options.

    Docutils auto-appends one ``admonition-<slug>`` class when no class
    option is given. Rejecting the user-supplied options here keeps that
    auto class unambiguous and preserves the approved canonical shape.
    """

    required_arguments = 1
    node_class = nodes.admonition

    def run(self) -> list[DocutilsNode]:
        if "class" in self.options or "name" in self.options:
            message = self.state_machine.reporter.error(
                "Admonition :class: and :name: options are not supported (fail-loud).",
                line=self.lineno,
            )
            return [message]
        result: list[DocutilsNode] = super().run()
        return result


_REGISTERED_ADMONITIONS: dict[str, type[Any]] = {
    "admonition": _GenericAdmonitionDirective,
    "seealso": _SeeAlsoDirective,
}

_MISSING = object()


@contextmanager
def _admonition_directives() -> Iterator[None]:
    """Register importer directives for one parse, then restore docutils.

    The docutils directive registry is process-global and has no public
    unregister API; scoping the override keeps Sphinx builds and other
    conversions in the same process unaffected.
    """
    registry = directives._directives
    previous = {name: registry.get(name, _MISSING) for name in _REGISTERED_ADMONITIONS}
    registry.update(_REGISTERED_ADMONITIONS)
    try:
        yield
    finally:
        for name, old in previous.items():
            if old is _MISSING:
                registry.pop(name, None)
            else:
                registry[name] = old


_TYPED_ADMONITIONS = frozenset(
    {
        "attention",
        "caution",
        "danger",
        "error",
        "hint",
        "important",
        "note",
        "tip",
        "warning",
    }
)

# Aura nodes: parsing machinery, never editor content — safe to drop.
_AURA = (
    nodes.system_message,
    nodes.comment,
    nodes.target,
    nodes.pending,
    nodes.substitution_definition,
)

_WS = re.compile(r"\s+")

_RUN = tuple[str, frozenset[str], str | None]

_HARD_BREAK = "\n"  # run text reserved for hardBreak (real text never has \n)


class _MystImportRenderer(DocutilsRenderer):
    """MyST renderer that rejects `{eval-rst}` loudly."""

    def render_fence(self, token: Any) -> None:
        parts = (token.info.strip() if token.info else "").split(maxsplit=1)
        if parts and parts[0] == "{eval-rst}":
            error = self.reporter.error(
                "The {eval-rst} directive is not supported (fail-loud).",
                line=token_line(token),
            )
            self.current_node += [error]
            return
        super().render_fence(token)


class _MystImportParser(_MystParserBase):
    """MyST parser wrapper that omits the raw-replacement pass.

    `raw_enabled=False` disables raw directives, but myst-parser 5.1's
    post-parse hook also replaces inline raw HTML nodes emitted for
    approved strike/underline/bold/italic edge cases and hard breaks. The
    importer's inline walker accepts only those known HTML fragments, so
    this parser renders with `_MystImportRenderer` and skips that
    replacement pass without mutating module or document globals. Block
    `.. raw::`/`{raw}` directives and `.. include::`/`{include}` stay
    disabled and surface as warning/error-level system messages.
    `{eval-rst}` is rejected explicitly: myst-parser would otherwise
    execute embedded RST through a separate parser path and accept its
    result as ordinary content.
    """

    def parse(self, inputstring: str, document: Any) -> None:
        self.setup_parse(inputstring, document)

        if hasattr(document.settings, "line_length_limit"):
            for i, line in enumerate(inputstring.split("\n")):
                if len(line) > document.settings.line_length_limit:
                    error = document.reporter.error(
                        f"Line {i + 1} exceeds the line-length-limit:"
                        f" {document.settings.line_length_limit}."
                    )
                    document.append(error)
                    return

        try:
            config = create_myst_config(document.settings)
        except (TypeError, ValueError) as exc:
            error = document.reporter.error(f"Global myst configuration invalid: {exc}")
            document.append(error)
            config = MdParserConfig()

        if "attrs_image" in config.enable_extensions:
            create_warning(
                document,
                "The `attrs_image` extension is deprecated, "
                "please use `attrs_inline` instead.",
                MystWarnings.DEPRECATED,
            )

        try:
            topmatter = read_topmatter(inputstring)
        except TopmatterReadError:
            pass
        else:
            if topmatter:
                warning = lambda wtype, msg: create_warning(
                    document, msg, wtype, line=1, append_to=document
                )
                config = merge_file_level(config, topmatter, warning)

        parser = create_md_parser(config, _MystImportRenderer)
        parser.options["document"] = document
        parser.render(inputstring)
        self.finish_parse()


def _myst_parser() -> Any:
    """Build the MyST parser with security overrides."""
    return _MystImportParser()


def _parse_doctree(text: str, source_format: str) -> DocutilsNode:
    """Parse source text into a docutils doctree (RST or MyST parser)."""
    overrides: dict[str, Any] = {
        "report_level": 5,
        "halt_level": 5,
        "file_insertion_enabled": False,
        "raw_enabled": False,
    }
    if source_format == "myst":
        overrides["myst_enable_extensions"] = ["colon_fence"]
        with _admonition_directives():
            doctree = publish_doctree(
                text, parser=_myst_parser(), settings_overrides=overrides
            )
    elif source_format == "rst":
        with _admonition_directives():
            doctree = publish_doctree(text, settings_overrides=overrides)
    else:
        raise ConversionError(f"Unknown source_format {source_format!r} (rst|myst).")
    for msg in doctree.findall(nodes.system_message):
        try:
            level = int(msg.get("level", 0))
        except TypeError, ValueError:
            level = 0
        # Warning/error/severe — never silently convert disabled directives,
        # unsupported constructs, or broken source.
        if level >= 2:
            raise ConversionError(f"Source has docutils errors: {msg.astext()}")
    return doctree


def _code_language(block: DocutilsNode) -> str | None:
    """docutils stores lang in classes (['code','python']); plain blocks none.

    Fail loud (0046) on unknown language tokens and on extra classes added by
    `:class:`/`.. class::`; approved source aliases normalize to the curated
    canonical id, and `text` imports as Code (no language attribute).
    """
    classes = [str(c) for c in block.get("classes", [])]
    if not classes:
        return None
    if classes[0] != "code":
        raise ConversionError(
            f"Unsupported code block classes {classes!r} (fail-loud)."
        )
    if len(classes) == 1:
        return None
    if len(classes) > 2:
        raise ConversionError(
            f"Unsupported extra code block classes {classes[1:]!r} (fail-loud)."
        )
    try:
        return source_language(classes[1])
    except LanguageError as exc:
        raise ConversionError(str(exc)) from exc


def _node_classes(*nodes: DocutilsNode | None) -> list[object]:
    classes: list[object] = []
    for node in nodes:
        if node is None:
            continue
        classes.extend(node.get("classes") or [])
    return classes


def _paragraph_attrs(classes: list[object], *, context: str) -> dict[str, Any]:
    """Map native alignment/formatting classes to canonical attrs (0047/0050)."""
    return paragraph_attrs_from_classes(classes, context=context)


def _collect_runs(parent: DocutilsNode, marks: tuple[Mark, ...]) -> list[_RUN]:
    """Flatten an inline tree into (text, mark-names, href) runs.

    - docutils strong/emphasis/literal → bold/italic/code marks.
    - references (refuri/refid) → link mark with href.
    - RST custom roles (`.. role:: strike|underline`) arrive as `inline`
      nodes with a matching class; MyST strike/underline arrive as raw HTML
      sibling markers (<s>…</s>). Both are tracked via the `stack` below so
      text between the markers inherits the mark.
    - raw <br /> → _HARD_BREAK run (hardBreak node); myst-parser also emits a
      latex twin raw containing only backslashes — ignored (0017).
    """
    runs: list[_RUN] = []
    stack: list[str] = []

    def visit(node: DocutilsNode, active: frozenset[str], href: str | None) -> None:
        if isinstance(node, nodes.Text):
            text = node.astext()
            if text:
                names = active | frozenset(stack)
                runs.append((_WS.sub(" ", text), frozenset(names), href))
            return
        if isinstance(node, _AURA):
            return
        name = node.__class__.__name__
        if name in ("strong", "bold"):
            _kids(node, active | {"bold"}, href)
        elif name in ("emphasis", "italic"):
            _kids(node, active | {"italic"}, href)
        elif name == "literal":
            _kids(node, active | {"code"}, href)
        elif isinstance(node, nodes.reference):
            target = str(
                node.get("refuri")
                or (f"#{node.get('refid')}" if node.get("refid") else "")
            )
            _kids(node, active, target or None)
        elif isinstance(node, nodes.inline):
            classes = set(node.get("classes", []))
            tag = (
                "strike"
                if "strike" in classes
                else ("underline" if "underline" in classes else None)
            )
            if tag is not None:
                if tag in stack:
                    raise ConversionError("Nested strike/underline containers.")
                stack.append(tag)
                _kids(node, active, href)
                stack.pop()
            else:
                _kids(node, active, href)
        elif isinstance(node, nodes.raw):
            _raw(node, active, href)
        elif isinstance(node, nodes.line):
            for child in node.children:
                visit(child, active, href)
        else:
            raise ConversionError(f"Unsupported inline node <{name}> in source.")

    def _raw(node: DocutilsNode, active: frozenset[str], href: str | None) -> None:
        fmt = str(node.get("format", ""))
        text = node.astext().strip()
        if fmt == "latex" and text.replace("\\", "") == "":
            return  # latex twin of the html <br /> hardbreak — ignore (0017)
        if fmt != "html":
            raise ConversionError(f"Unsupported raw node (format={fmt!r}).")
        if text.startswith("<br"):
            runs.append((_HARD_BREAK, active | frozenset(stack), href))
            return
        tag_map = {
            "<s>": "strike",
            "</s>": "strike",
            "<u>": "underline",
            "</u>": "underline",
            # myst fallback for bold/italic runs with edge spaces — CommonMark
            # asterisk delimiters cannot carry them (0017).
            "<em>": "italic",
            "</em>": "italic",
            "<strong>": "bold",
            "</strong>": "bold",
        }
        tag = tag_map.get(text)
        if tag is not None:
            closer = text.startswith("</")
            if closer:
                if not stack or stack[-1] != tag:
                    raise ConversionError(f"Mismatched {text} closer.")
                stack.pop()
            else:
                if tag in stack:
                    raise ConversionError(f"Nested {text} HTML containers.")
                stack.append(tag)
            return
        raise ConversionError(f"Unsupported raw HTML fragment {text!r}.")

    def _kids(node: DocutilsNode, active: frozenset[str], href: str | None) -> None:
        for child in node.children:
            visit(child, active, href)

    # The root (paragraph / title / line) is a container here — walk children.
    for child in parent.children:
        visit(child, frozenset(m["type"] for m in marks), None)
    if stack:
        raise ConversionError(f"Unclosed inline HTML marker <{stack[-1]}> in source.")
    return runs


def _append_runs(runs: list[_RUN], out: list[Node]) -> None:
    """Emit text / hardBreak nodes from runs, merging only ADJACENT runs.

    Non-adjacent runs must never be reordered — merging by key would move
    later plain runs before interleaved markup. _HARD_BREAK characters inside
    merged text split into hardBreak nodes (real text never contains \n).
    """
    items: list[tuple[frozenset[str], str | None, str]] = []
    for text, names, href in runs:
        if items and items[-1][0] == names and items[-1][1] == href:
            items[-1] = (names, href, items[-1][2] + text)
        else:
            items.append((names, href, text))
    for names, href, merged in items:
        if not merged:
            continue
        mark_list: list[Mark] = [
            {"type": t}
            for t in sorted(names)
            if t in ("bold", "italic", "code", "strike", "underline")
        ]
        if href:
            mark_list.append({"type": "link", "attrs": {"href": href}})
        segments = merged.split(_HARD_BREAK)
        for idx, segment in enumerate(segments):
            if idx:
                out.append(new_node("hardBreak"))
            if segment:
                out.append(new_text(segment, marks=mark_list or None))


_ENUM_FAMILIES = {
    "arabic": "decimal",
    "loweralpha": "lower-alpha",
    "upperalpha": "upper-alpha",
    "lowerroman": "lower-roman",
    "upperroman": "upper-roman",
}


def _native_bullet_style(lst: DocutilsNode) -> str | None:
    bullet = str(lst.get("bullet") or "-")
    if bullet == "\u2022":
        return "bullet-disc"
    if bullet == "+":
        return "bullet-plus"
    return None


def _native_ordered_style(lst: DocutilsNode) -> str:
    enumtype = str(lst.get("enumtype") or "arabic")
    prefix = str(lst.get("prefix") or "")
    suffix = str(lst.get("suffix") or ".")
    family = _ENUM_FAMILIES.get(enumtype)
    if family is None:
        raise ConversionError(f"Unsupported native ordered list type {enumtype!r}.")
    if prefix == "" and suffix == ".":
        delimiter = "period"
    elif prefix == "" and suffix == ")":
        delimiter = "paren"
    elif prefix == "(" and suffix == ")":
        delimiter = "parens"
    else:
        raise ConversionError(
            f"Unsupported native ordered list markers {prefix!r}…{suffix!r}."
        )
    return f"ordered-{family}-{delimiter}"


class _Importer:
    def blocks(self, parent: DocutilsNode) -> list[Node]:
        out: list[Node] = []
        for child in parent.children:
            out.extend(self._one(child))
        return out

    def _one(self, child: DocutilsNode) -> list[Node]:
        """Convert one block-level child wherever it appears (single path)."""
        if isinstance(child, nodes.section):
            out: list[Node] = []
            self._section(child, out)
            return out
        if isinstance(child, _AURA):
            return []
        if isinstance(child, nodes.title):
            # Single-section doctrees place the title directly under the
            # document (no section wrapper) — emit it as a level-1 heading.
            attrs: dict[str, Any] = {"level": 1}
            attrs.update(
                _paragraph_attrs(_node_classes(child.parent, child), context="heading")
            )
            return [
                new_node(
                    "heading",
                    attrs=attrs,
                    content=self._inline(child),
                )
            ]
        if isinstance(child, nodes.subtitle):
            # docutils docinfo convention: an h2 immediately following the
            # h1 title (with no intervening body) becomes the subtitle.
            attrs = {"level": 2}
            attrs.update(_paragraph_attrs(_node_classes(child), context="heading"))
            return [
                new_node(
                    "heading",
                    attrs=attrs,
                    content=self._inline(child),
                )
            ]
        if isinstance(child, nodes.Admonition):
            return [self._admonition(child)]
        if isinstance(child, nodes.paragraph):
            # MyST standalone image syntax parses as a paragraph containing a
            # single image child; lift it to the block image node. Paragraphs
            # mixing prose and images stay unsupported (fail-loud).
            if len(child.children) == 1 and isinstance(child.children[0], nodes.image):
                return [self._image(child.children[0])]
            return [self._paragraph(child)]
        if isinstance(child, nodes.image):
            return [self._image(child)]
        if isinstance(child, nodes.literal_block):
            return [self._code_block(child)]
        if isinstance(child, (nodes.bullet_list, nodes.enumerated_list)):
            return [self._list(child)]
        if isinstance(child, nodes.block_quote):
            return [new_node("blockquote", content=self.blocks(child))]
        if isinstance(child, nodes.transition):
            return [new_node("horizontalRule")]
        if isinstance(child, nodes.line_block):
            return [self._line_block(child)]
        raise ConversionError(f"Unsupported block node <{child.__class__.__name__}>.")

    def _section(self, section: DocutilsNode, out: list[Node]) -> None:
        depth = 1
        ancestor = section.parent
        while isinstance(ancestor, nodes.section):
            depth += 1
            ancestor = ancestor.parent
        # Docutils promotes a lone top-level heading to the document
        # title (and an adjacent second-level heading to a subtitle)
        # instead of wrapping it in a section. Sections beneath a
        # document title/subtitle start one level deeper for each of
        # those document-level headings (0047: heading alignment must
        # round-trip with intact levels).
        if isinstance(ancestor, nodes.document):
            if any(isinstance(c, nodes.title) for c in ancestor.children):
                depth += 1
            if any(isinstance(c, nodes.subtitle) for c in ancestor.children):
                depth += 1
        for child in section.children:
            if isinstance(child, nodes.title):
                level = min(depth, 6)
                attrs: dict[str, Any] = {"level": level}
                attrs.update(
                    _paragraph_attrs(_node_classes(section, child), context="heading")
                )
                out.append(
                    new_node(
                        "heading",
                        attrs=attrs,
                        content=self._inline(child),
                    )
                )
            else:
                out.extend(self._one(child))

    def _inline(self, parent: DocutilsNode) -> list[Node]:
        out: list[Node] = []
        _append_runs(_collect_runs(parent, ()), out)
        return out

    def _admonition_kind(self, node: DocutilsNode) -> str:
        if isinstance(node, _SeeAlsoNode):
            return "seealso"
        if isinstance(node, nodes.admonition):
            return "admonition"
        name = str(node.__class__.__name__)
        if name in _TYPED_ADMONITIONS:
            return name
        raise ConversionError(f"Unsupported admonition node <{name}>.")

    def _admonition_title(self, node: DocutilsNode) -> str:
        titles = [c for c in node.children if isinstance(c, nodes.title)]
        if len(titles) != 1:
            raise ConversionError(
                "Custom admonition requires exactly one plain-text title."
            )
        title_node = titles[0]
        if any(not isinstance(child, nodes.Text) for child in title_node.children):
            raise ConversionError(
                "Custom admonition title must be plain text (no inline markup)."
            )
        title = str(title_node.astext()).strip()
        if not title:
            raise ConversionError("Custom admonition title must not be empty.")
        if "\n" in title or "\r" in title:
            raise ConversionError("Admonition title must be a single line.")
        return title

    def _check_admonition_attrs(self, node: DocutilsNode, kind: str) -> None:
        if node.get("ids") or node.get("names") or node.get("dupnames"):
            raise ConversionError(
                "Admonition :name: option is not supported (fail-loud)."
            )
        classes = list(node.get("classes") or [])
        if kind == "admonition":
            # Docutils appends the single auto class `admonition-<slug>` when
            # no :class: option is supplied; the directive wrapper rejects
            # custom :class:, so any other shape is an unsupported class.
            if classes and not (
                len(classes) == 1 and str(classes[0]).startswith("admonition-")
            ):
                raise ConversionError(
                    "Admonition :class: option is not supported (fail-loud)."
                )
        elif classes:
            raise ConversionError(
                "Admonition :class: option is not supported (fail-loud)."
            )

    def _admonition(self, node: DocutilsNode) -> Node:
        kind = self._admonition_kind(node)
        attrs: dict[str, Any] = {"kind": kind}
        if kind == "admonition":
            attrs["title"] = self._admonition_title(node)
        self._check_admonition_attrs(node, kind)
        content: list[Node] = []
        for child in node.children:
            if isinstance(child, nodes.title):
                if kind != "admonition":
                    raise ConversionError("Typed admonitions omit the title attribute.")
                continue
            if isinstance(child, nodes.rubric):
                # MyST parses headings inside fenced admonitions as rubrics.
                raise ConversionError("Headings are not allowed inside admonitions.")
            content.extend(self._one(child))
        return new_node("admonition", attrs=attrs, content=content)

    def _image(self, child: DocutilsNode) -> Node:
        attrs: dict[str, Any] = {"src": str(child.get("uri") or "")}
        alt = str(child.get("alt") or "")
        title = str(child.get("title") or "")
        if alt:
            attrs["alt"] = alt
        if title:
            attrs["title"] = title
        return new_node("image", attrs=attrs)

    def _paragraph(self, para: DocutilsNode) -> Node:
        attrs = _paragraph_attrs(_node_classes(para), context="paragraph")
        return new_node("paragraph", attrs=attrs, content=self._inline(para))

    def _code_block(self, block: DocutilsNode) -> Node:
        lang = _code_language(block)
        attrs = {"language": lang} if lang else {}
        return new_node("codeBlock", attrs=attrs, content=[new_text(block.astext())])

    def _list(self, lst: DocutilsNode) -> Node:
        items = [
            new_node("listItem", content=self.blocks(item)) for item in lst.children
        ]
        classes = lst.get("classes") or []
        if isinstance(lst, nodes.enumerated_list):
            style, _ = list_style_from_classes(classes, kind="orderedList")
            ordered_native = _native_ordered_style(lst)
            resolved: str | None
            if style is not None:
                if (
                    ordered_native != DEFAULT_ORDERED_LIST_STYLE
                    and ordered_native != style
                ):
                    raise ConversionError(
                        f"List class {style!r} conflicts with native ordered "
                        f"marker style {ordered_native!r} (fail-loud)."
                    )
                resolved = style
            else:
                resolved = (
                    None
                    if ordered_native == DEFAULT_ORDERED_LIST_STYLE
                    else ordered_native
                )
            raw_start = lst.get("start", 1)
            start = 1 if raw_start is None else int(raw_start)
            attrs: dict[str, Any] = {"start": start} if start != 1 else {}
            if resolved is not None:
                attrs["listStyle"] = resolved
            return new_node("orderedList", attrs=attrs, content=items)
        style, _ = list_style_from_classes(classes, kind="bulletList")
        bullet_native = _native_bullet_style(lst)
        bullet_resolved: str | None
        if style is not None:
            if bullet_native is not None and bullet_native != style:
                raise ConversionError(
                    f"List class {style!r} conflicts with native bullet "
                    f"marker style {bullet_native!r} (fail-loud)."
                )
            bullet_resolved = style
        else:
            bullet_resolved = bullet_native
        attrs = {"listStyle": bullet_resolved} if bullet_resolved is not None else {}
        return new_node("bulletList", attrs=attrs, content=items)

    def _line_block(self, block: DocutilsNode) -> Node:
        """line_block → paragraph with hardBreak between lines."""
        content: list[Node] = []
        for idx, line in enumerate(block.findall(nodes.line)):
            if idx:
                content.append(new_node("hardBreak"))
            content.extend(self._inline(line))
        attrs = _paragraph_attrs(_node_classes(block), context="paragraph")
        return new_node("paragraph", attrs=attrs, content=content)


def import_document(text: str, source_format: str) -> dict[str, Any]:
    """Parse source text → canonical TipTap doc JSON (`tiptap@1`)."""
    doctree = _parse_doctree(text, source_format)
    importer = _Importer()
    return canon_doc(new_node("doc", content=importer.blocks(doctree)))
