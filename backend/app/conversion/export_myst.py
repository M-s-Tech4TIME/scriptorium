"""TipTap JSON → MyST/CommonMark writer (decision 0017, Q-M2-3).

Plain CommonMark with fenced code blocks; strike/underline are not parsed by
myst-parser as ``~~``/custom markup, so they are emitted as inline raw
HTML (``<s>…</s>`` / ``<u>…</u>``) which survives MyST import as raw html
nodes the importer maps back to marks (0017). Unlike RST, code may coexist
with strike/underline on one run (code span + tags are siblings).
"""

from __future__ import annotations

import re
import string
import textwrap

from .languages import LanguageError, export_language
from .tiptap import (
    ADMONITION_KINDS,
    ConversionError,
    Node,
    canonical_list_style,
    list_style_class,
    paragraph_export_classes,
    validate_list_style_tree,
    validate_paragraph_format_tree,
    validate_text_align_tree,
)

# CommonMark ASCII punctuation may be backslash-escaped.
_ESC = str.maketrans({c: "\\" + c for c in "\\`*_~[]<#"})

_ENUMERATOR = re.compile(r"^(\d+)([.)])( |$)")


def _escape(text: str) -> str:
    return text.translate(_ESC)


def _href_safe(href: str) -> str:
    return href.replace("(", "\\(").replace(")", "\\)")


def _code_span(text: str) -> str:
    # Restores code content whose BOTH edges are spaces: CommonMark strips a
    # single space per side in that case, so pad one extra space per side.
    core = (
        " " + text + " "
        if text.startswith(" ") and text.endswith(" ") and len(text) >= 1
        else text
    )
    runs = re.findall(r"`+", core)
    delim = "`" * (max((len(r) for r in runs), default=0) + 1)
    if core.startswith("`") or core.endswith("`"):
        return f"{delim} {core} {delim}"  # code spans strip one edge-space pair
    return f"{delim}{core}{delim}"


def _guard(line: str) -> str:
    """Escape line starts that would re-parse as structure (CommonMark)."""
    if not line:
        return line
    if re.fullmatch(r"[-=*_=]+", line):
        return "\\" + line  # setext underline / thematic break lookalikes
    c = line[0]
    if c == "#":
        return "\\" + line  # ATX heading trigger (even "#tag")
    if line.startswith(("> ", "- ", "+ ", "* ")):
        return "\\" + line
    m = _ENUMERATOR.match(line)
    if m:
        return m.group(1) + "\\" + line[len(m.group(1)) :]  # ordered "5." / "5)"
    m2 = re.match(r"^\(\d+\) ", line)
    if m2:
        return "\\(" + line[1:]
    return line


def _render_run(text: str, marks: list[Node]) -> str:
    present = {str(m.get("type")) for m in marks}
    href = next(
        (
            str(m.get("attrs", {}).get("href", ""))
            for m in marks
            if m.get("type") == "link"
        ),
        None,
    )
    edges = text != text.strip(" ")

    if "code" in present:
        # Code spans keep single-side edge spaces; both-side edge spaces are
        # restored by padding one extra space per side (CommonMark strips a
        # single space per side when BOTH edges are spaces).
        s = _code_span(text)
    else:
        s = _escape(text)
    # <s>/<u> raw tags preserve edge spaces naturally (no escape tricks).
    if "strike" in present:
        s = f"<s>{s}</s>"
    if "underline" in present:
        s = f"<u>{s}</u>"
    if href is not None:
        s = f"[{s}]({_href_safe(href)})"
    # Asterisk delimiters reject edge spaces (`**\ x**` renders a literal
    # backslash in CommonMark) — fall back to <strong>/<em> HTML tags.
    if "italic" in present:
        s = f"<em>{s}</em>" if edges else f"*{s}*"
    if "bold" in present:
        s = f"<strong>{s}</strong>" if edges else f"**{s}**"
    return s


def _inline_lines(nodes_list: list[Node]) -> list[str]:
    """Render inline nodes into hardBreak-separated lines (no markers)."""
    runs: list[tuple[str, list[Node]]] = []
    for node in nodes_list:
        if node.get("type") == "hardBreak":
            runs.append(("\n", []))
            continue
        if node.get("type") != "text":
            raise ConversionError(f"Unsupported inline node {node.get('type')!r}.")
        marks = node.get("marks") or []
        if runs and runs[-1][1] == marks:
            runs[-1] = (runs[-1][0] + str(node.get("text", "")), marks)
        else:
            runs.append((str(node.get("text", "")), marks))
    lines: list[str] = []
    current: list[str] = []
    for text, marks in runs:
        segments = text.split("\n")
        for idx, segment in enumerate(segments):
            if idx:
                lines.append("".join(current))
                current = []
            if segment:
                current.append(_render_run(segment, marks))
    lines.append("".join(current))
    while lines and not lines[-1]:  # trailing hardBreak
        lines.pop()
    return lines


def _blocks_str(blocks: list[Node], indent: str) -> str:
    parts: list[str] = []
    for block in blocks:
        rendered = _block_str(block, indent)
        if rendered.strip():
            parts.append(rendered)
    return "\n\n".join(parts)


def _format_directive(node: Node, indent: str) -> str | None:
    classes = paragraph_export_classes(node)
    if not classes:
        return None
    return f"{indent}```{{rst-class}} {' '.join(classes)}\n{indent}```"


def _block_str(node: Node, indent: str) -> str:
    kind = node.get("type")
    content = node.get("content") or []
    if kind == "paragraph":
        lines = [_guard(line) for line in _inline_lines(content)]
        if len(lines) > 1:  # CommonMark hard break: backslash at each line end
            body = "\\\n".join(lines)
        else:
            body = lines[0] if lines else ""
        rendered = "\n".join(indent + line for line in body.split("\n"))
        directive = _format_directive(node, indent)
        return f"{directive}\n\n{rendered}" if directive else rendered
    if kind == "heading":
        body = _heading(node, indent)
        directive = _format_directive(node, indent)
        return f"{directive}\n\n{body}" if directive else body
    if kind == "codeBlock":
        return _code_block(node, indent)
    if kind == "bulletList":
        return _list(node, indent, ordered=False)
    if kind == "orderedList":
        return _list(node, indent, ordered=True)
    if kind == "blockquote":
        inner = _blocks_str(content, indent + "    ")
        base = indent + "    "
        quote_lines: list[str] = []
        for line in inner.split("\n"):
            if line.startswith(base):
                line = line[len(base) :]
            else:
                line = line.lstrip()
            quote_lines.append((indent + "> " + line) if line else (indent + ">"))
        return "\n".join(quote_lines)
    if kind == "admonition":
        return _admonition(node, indent)
    if kind == "horizontalRule":
        return indent + "---"
    if kind == "image":
        return _image(node, indent)
    raise ConversionError(f"Unsupported block node {kind!r} for MyST export.")


_MYST_TITLE_ESCAPES = str.maketrans(
    {c: "\\" + c for c in string.punctuation if c != "`"}
)


def _myst_admonition_title(title: str) -> str:
    """Escape a single-line generic title for a MyST fence argument."""
    return title.translate(_MYST_TITLE_ESCAPES).replace("`", "&#96;")


def _admonition_fence(body: str) -> str:
    """Pick a backtick fence wider than every backtick run in the body."""
    runs = re.findall(r"`+", body)
    return "`" * max(3, max((len(run) for run in runs), default=0) + 1)


def _admonition(node: Node, indent: str) -> str:
    attrs = node.get("attrs") or {}
    kind = attrs.get("kind")
    if not isinstance(kind, str) or kind not in ADMONITION_KINDS:
        raise ConversionError(f"Unknown admonition kind {kind!r}.")
    if kind == "admonition":
        title = attrs.get("title")
        if not isinstance(title, str):
            raise ConversionError("Custom admonition requires a plain-text title.")
        if not title.strip() or "\n" in title or "\r" in title:
            raise ConversionError(
                "Custom admonition title must be a non-empty single line."
            )
        label = f"{{admonition}} {_myst_admonition_title(title)}"
    else:
        if "title" in attrs:
            raise ConversionError("Typed admonitions omit the title attribute.")
        label = f"{{{kind}}}"
    body = _blocks_str(node.get("content") or [], indent)
    if not body.strip():
        return ""
    fence = _admonition_fence(body)
    return f"{indent}{fence}{label}\n{body}\n{indent}{fence}"


def _image(node: Node, indent: str) -> str:
    attrs = node.get("attrs") or {}
    src = str(attrs.get("src") or "").strip()
    if not src:
        raise ConversionError("Image node has no src.")
    if "\n" in src or "\r" in src or " " in src:
        raise ConversionError("Image src must be a single URL without spaces.")
    alt = " ".join(str(attrs.get("alt") or "").split()).replace("]", "\\]")
    title = " ".join(str(attrs.get("title") or "").split()).replace('"', '\\"')
    suffix = f' "{title}"' if title else ""
    return f"{indent}![{alt}]({src}{suffix})"


def _heading(node: Node, indent: str) -> str:
    attrs = node.get("attrs") or {}
    level = min(max(int(attrs.get("level", 1)), 1), 6)
    # hardBreaks in a heading flatten into the title text (documented in 0017).
    text = "".join(_inline_lines(node.get("content") or []))
    return indent + "#" * level + " " + text


def _code_block(node: Node, indent: str) -> str:
    text = ""
    for child in node.get("content") or []:
        if child.get("type") == "text":
            text += str(child.get("text", ""))
    try:
        lang = export_language((node.get("attrs") or {}).get("language")) or ""
    except LanguageError as exc:
        raise ConversionError(str(exc)) from exc
    runs = re.findall(r"```+", text)
    fence = "`" * (max((len(r) for r in runs), default=0) + 3)
    body = textwrap.indent(text.rstrip("\n"), indent)
    return f"{indent}{fence}{lang}\n{body}\n{indent}{fence}"


def _list(node: Node, indent: str, *, ordered: bool) -> str:
    attrs = node.get("attrs") or {}
    kind = "orderedList" if ordered else "bulletList"
    style = canonical_list_style(kind, attrs.get("listStyle"))
    raw_start = attrs.get("start", 1)
    start = 1 if raw_start is None else int(raw_start)
    items = node.get("content") or []
    directive_class: str | None = None
    if ordered:
        if style == "ordered-decimal-paren":
            markers = [f"{start + offset}) " for offset in range(len(items))]
        else:
            markers = [f"{start + offset}. " for offset in range(len(items))]
            if style is not None:
                directive_class = list_style_class(style)
    else:
        if style == "bullet-plus":
            markers = ["+ "] * len(items)
        else:
            markers = ["- "] * len(items)
            if style is not None:
                directive_class = list_style_class(style)

    chunks: list[str] = []
    for marker, item in zip(markers, items, strict=True):
        if item.get("type") != "listItem":
            raise ConversionError(f"Expected listItem, got {item.get('type')!r}.")
        pad = " " * len(marker)
        inner = _blocks_str(item.get("content") or [], indent + pad)
        lines = inner.split("\n") if inner else [indent + pad]
        first = indent + marker + lines[0].lstrip()
        chunks.append("\n".join([first, *lines[1:]]))
    body = "\n\n".join(chunks)
    if directive_class is not None:
        directive = f"{indent}```{{rst-class}} {directive_class}\n{indent}```"
        return f"{directive}\n\n{body}"
    return body


def _scan_heading_skips(blocks: list[Node], last: list[int]) -> None:
    """docutils assigns heading hierarchy from token order (with subtitle
    collapse and skip warnings) — level skips cannot survive reimport, so
    fail loud (decision 0017)."""
    for block in blocks:
        if block.get("type") == "heading":
            level = int((block.get("attrs") or {}).get("level", 1))
            if level > last[0] + 1:
                raise ConversionError(
                    f"Heading level skip: {level} follows {last[0]}; docutils "
                    "builds levels sequentially (decision 0017 fail-loud)."
                )
            last[0] = level
        for sub in block.get("content") or []:
            if isinstance(sub, dict) and sub.get("type") in PARAGRAPHISH:
                _scan_heading_skips([sub], last)
        if block.get("type") in ("bulletList", "orderedList"):
            for item in block.get("content") or []:
                _scan_heading_skips(item.get("content") or [], last)


PARAGRAPHISH = {"admonition", "paragraph", "blockquote", "bulletList", "orderedList"}


def export_myst(doc: Node, *, base_level: int = 0) -> str:
    """Render a canonical TipTap doc → MyST (CommonMark).

    `base_level` mirrors `export_rst`: the staged page title is level 1,
    so body headings may start at h2; standalone exports keep 0.
    """
    if doc.get("type") != "doc":
        raise ConversionError("Expected a doc node at the root.")
    validate_text_align_tree(doc)
    validate_paragraph_format_tree(doc)
    validate_list_style_tree(doc)
    last: list[int] = [base_level]
    _scan_heading_skips(doc.get("content") or [], last)
    return _blocks_str(doc.get("content") or [], "") + "\n"
