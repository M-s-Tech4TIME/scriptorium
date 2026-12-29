"""TipTap JSON → reStructuredText writer (decision 0017, Q-M2-1=A).

Nesting order (docutils constraints): strong/emphasis/reference parse their
contents, while inline literals (``code``) and custom roles
(``strike``/``underline``) are raw containers. Therefore a run carrying
{code} plus {strike|underline}, or both roles at once, is unrepresentable in
plain RST and the writer raises ConversionError (fail-loud — 0017).

Line-start guards escape characters that would otherwise be re-parsed as
structure (lists, directives, section bars, enumerators).
"""

from __future__ import annotations

import re
import textwrap

from docutils.utils import column_width

from .languages import LanguageError, export_language
from .tiptap import (
    ADMONITION_KINDS,
    DEFAULT_ORDERED_LIST_STYLE,
    ORDERED_LIST_DELIMITERS,
    ORDERED_LIST_FAMILIES,
    ConversionError,
    Node,
    canonical_list_style,
    list_style_class,
    paragraph_export_classes,
    validate_list_style_tree,
    validate_paragraph_format_tree,
    validate_text_align_tree,
)

_LEVEL_CHARS = {1: "=", 2: "-", 3: "~", 4: "^", 5: '"', 6: "+"}

# Characters that start/continue inline markup — escaped everywhere in text.
_ESC = str.maketrans({c: "\\" + c for c in "\\`*_|:~"})

_ENUMERATOR = re.compile(r"^(\d+)([.)])( |$)")
_PUNCT_BAR = re.compile(r"[=\-~^\"+_]{4,}")

_ROLES = ("strike", "underline")


def _escape(text: str) -> str:
    return text.translate(_ESC)


def _guard(line: str) -> str:
    """Escape characters that could make a paragraph line re-parse as structure."""
    if not line:
        return line
    if _PUNCT_BAR.fullmatch(line):
        return "\\" + line  # section bar / single-line transition lookalike
    if line.startswith(".."):
        return "\\" + line  # directive/comment
    if line.startswith(("* ", "- ", "+ ")) or line in ("*", "-", "+"):
        return "\\" + line  # bullet markers
    if line.startswith("#"):
        return "\\" + line  # RST comment trigger
    m = _ENUMERATOR.match(line)
    if m:
        return m.group(1) + "\\" + line[len(m.group(1)) :]  # "5." enumerator
    m2 = re.match(r"^\(\d+\) ", line)
    if m2:
        return "\\(" + line[1:]  # enumerator (1)
    return line


def _href_safe(href: str) -> str:
    return href.replace("\\", "\\\\").replace("<", "\\<").replace(">", "\\>")


def _literal(text: str) -> str:
    """Inline literal: raw content, backtick-safe delimiters, no escapes.

    docutils inline literals use DOUBLE backticks (single backtick is
    interpreted text / title_reference).
    """
    runs = re.findall(r"`+", text)
    delim = "`" * (max((len(r) for r in runs), default=0) + 2)
    if text.startswith("`") or text.endswith("`"):
        return f"{delim} {text} {delim}"  # docutils strips one edge-space pair
    return f"{delim}{text}{delim}"


def _render_run(text: str, marks: list[Node], roles: set[str]) -> str:
    types = [str(m.get("type")) for m in marks]
    present = set(types)
    href = next(
        (
            str(m.get("attrs", {}).get("href", ""))
            for m in marks
            if m.get("type") == "link"
        ),
        None,
    )
    # Probe-verified docutils constraints (decision 0017; pin updated to
    # 0.23.2 by 0048, fail-loud):
    # strong/emphasis content is parsed for NOTHING (roles, literals, nested
    # markup all stay literal), same-char delimiters cannot nest, and
    # references may not nest inside anything. One mark — or a bare link —
    # per run, no combinations.
    if len(present) > 1:
        raise ConversionError(
            f"RST cannot represent combined inline marks {sorted(present)} on "
            "one run (docutils inline markup does not nest; decision 0017 "
            "fail-loud policy)."
        )

    # docutils inline markup cannot carry edge spaces: `` ` x` `` literals are
    # rejected outright, and escaped spaces inside strong/roles are consumed
    # (`**\ x**` parses but yields "x" — space lost). Fail loud instead.
    if (present or href is not None) and text != text.strip(" "):
        raise ConversionError(
            "RST cannot preserve edge spaces inside marked/link runs "
            "(docutils inline markup rules; decision 0017 fail-loud policy)."
        )

    s = _escape(text)
    if "code" in present:
        s = _literal(text)  # raw content — no escape processing inside literals
    elif "strike" in present:
        roles.add("strike")
        s = f":strike:`{s}`"
    elif "underline" in present:
        roles.add("underline")
        s = f":underline:`{s}`"
    if href is not None:
        s = f"`{s} <{_href_safe(href)}>`__"
    if "italic" in present:
        s = f"*{s}*"
    if "bold" in present:
        s = f"**{s}**"
    return s


def _inline_lines(nodes_list: list[Node], roles: set[str]) -> list[str]:
    """Render inline nodes into hardBreak-separated lines (no markers).

    Adjacent runs with identical marks are merged first.
    """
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
                current.append(_render_run(segment, marks, roles))
    lines.append("".join(current))
    while lines and not lines[-1]:  # trailing hardBreak
        lines.pop()
    return lines


def _paragraph_lines(content: list[Node], indent: str, roles: set[str]) -> list[str]:
    lines = [_guard(line) for line in _inline_lines(content, roles)]
    if not lines:
        return [indent]
    if len(lines) > 1:  # hardBreaks → docutils line-block (verbatim lines)
        body = textwrap.indent("\n".join(lines), indent + "    ")
        return [indent + ".. line-block::", "", body]
    return [indent + lines[0]]


_RST_ABSORBING_BLOCKS = frozenset(
    {
        "admonition",
        "blockquote",
        "bulletList",
        "codeBlock",
        "horizontalRule",
        "image",
        "orderedList",
    }
)


def _blocks_str(blocks: list[Node], indent: str, roles: set[str]) -> str:
    parts: list[str] = []
    previous_kind: str | None = None
    for block in blocks:
        rendered = _block_str(block, indent, roles)
        if not rendered.strip():
            continue
        # A block quote renders as an indented block. docutils would
        # otherwise absorb it into an indented container's baseline or into
        # a preceding construct that consumes following indented content.
        # A comment pins the container baseline without adding converted
        # content (comments are dropped on import).
        block_kind = block.get("type")
        if block_kind == "blockquote" and (
            indent or previous_kind in _RST_ABSORBING_BLOCKS
        ):
            rendered = f"{indent}..\n\n{rendered}"
        parts.append(rendered)
        previous_kind = block_kind
    return "\n\n".join(parts)


def _format_directive(node: Node, indent: str) -> str | None:
    classes = paragraph_export_classes(node)
    if not classes:
        return None
    return f"{indent}.. rst-class:: {' '.join(classes)}"


def _block_str(node: Node, indent: str, roles: set[str]) -> str:
    kind = node.get("type")
    content = node.get("content") or []
    if kind == "paragraph":
        body = "\n".join(_paragraph_lines(content, indent, roles))
        directive = _format_directive(node, indent)
        return f"{directive}\n\n{body}" if directive else body
    if kind == "heading":
        body = "\n".join(_heading(node, indent, roles))
        directive = _format_directive(node, indent)
        return f"{directive}\n\n{body}" if directive else body
    if kind == "codeBlock":
        return _code_block(node, indent)
    if kind == "bulletList":
        return _list(node, indent, roles, ordered=False)
    if kind == "orderedList":
        return _list(node, indent, roles, ordered=True)
    if kind == "blockquote":
        # Any indented block after a blank line is a docutils block quote.
        return _blocks_str(content, indent + "    ", roles)
    if kind == "admonition":
        return _admonition(node, indent, roles)
    if kind == "horizontalRule":
        return indent + "----"
    if kind == "image":
        return _image(node, indent)
    raise ConversionError(f"Unsupported block node {kind!r} for RST export.")


def _admonition(node: Node, indent: str, roles: set[str]) -> str:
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
        head = f".. admonition:: {_escape(title)}"
    else:
        if "title" in attrs:
            raise ConversionError("Typed admonitions omit the title attribute.")
        head = f".. {kind}::"
    body = _blocks_str(node.get("content") or [], indent + "   ", roles)
    if not body.strip():
        return ""
    return f"{indent}{head}\n\n{body}"


def _image(node: Node, indent: str) -> str:
    attrs = node.get("attrs") or {}
    src = str(attrs.get("src") or "").strip()
    if not src:
        raise ConversionError("Image node has no src.")
    if "\n" in src or "\r" in src or " " in src:
        raise ConversionError("Image src must be a single URL without spaces.")

    def clean(value: object) -> str:
        return " ".join(str(value or "").split())

    lines = [indent + f".. image:: {src}"]
    alt = clean(attrs.get("alt"))
    if alt:
        lines.append(indent + f"   :alt: {alt}")
    title = clean(attrs.get("title"))
    if title:
        lines.append(indent + f"   :title: {title}")
    return "\n".join(lines)


def _heading(node: Node, indent: str, roles: set[str]) -> list[str]:
    attrs = node.get("attrs") or {}
    level = min(max(int(attrs.get("level", 1)), 1), 6)
    # hardBreaks in a heading flatten into the title text (documented in 0017).
    text = "".join(_inline_lines(node.get("content") or [], roles))
    bar_char = _LEVEL_CHARS[level]
    bar = bar_char * max(column_width(text), 1)
    lines = [indent + text, indent + bar]
    if level == 1:
        lines.insert(0, indent + bar)
    return lines


def _code_block(node: Node, indent: str) -> str:
    text = ""
    for child in node.get("content") or []:
        if child.get("type") == "text":
            text += str(child.get("text", ""))
    try:
        lang = export_language((node.get("attrs") or {}).get("language"))
    except LanguageError as exc:
        raise ConversionError(str(exc)) from exc
    code_lines = text.split("\n")
    while code_lines and not code_lines[-1]:
        code_lines.pop()
    while code_lines and not code_lines[0]:
        code_lines.pop(0)
    if not code_lines:
        code_lines = [""]
    common = min(
        (len(line) - len(line.lstrip()) for line in code_lines if line.strip()),
        default=0,
    )
    if common:
        code_lines = [line[common:] for line in code_lines]
    body = textwrap.indent("\n".join(code_lines), indent + "    ")
    head = indent + (f".. code:: {lang}" if lang else "::")
    return f"{head}\n\n{body}"


_ROMAN_DIGITS = (
    (1000, "M"),
    (900, "CM"),
    (500, "D"),
    (400, "CD"),
    (100, "C"),
    (90, "XC"),
    (50, "L"),
    (40, "XL"),
    (10, "X"),
    (9, "IX"),
    (5, "V"),
    (4, "IV"),
    (1, "I"),
)


def _roman(value: int) -> str:
    out: list[str] = []
    remaining = value
    for number, numeral in _ROMAN_DIGITS:
        while remaining >= number:
            out.append(numeral)
            remaining -= number
    return "".join(out)


def _ordered_style_parts(style: str) -> tuple[str, str]:
    body = style.removeprefix("ordered-")
    for delimiter in ORDERED_LIST_DELIMITERS:
        suffix = f"-{delimiter}"
        if body.endswith(suffix):
            family = body[: -len(suffix)]
            if family in ORDERED_LIST_FAMILIES:
                return family, delimiter
    raise ConversionError(f"Unsupported ordered list style {style!r}.")


def _ordered_marker_value(family: str, value: int) -> str:
    if family == "decimal":
        return str(value)
    if family in ("lower-alpha", "upper-alpha"):
        char = chr((ord("a") if family == "lower-alpha" else ord("A")) + value - 1)
        return char
    numeral = _roman(value)
    return numeral if family == "upper-roman" else numeral.lower()


def _native_ordered_markers(style: str, start: int, count: int) -> list[str] | None:
    """Return native RST markers when docutils can represent style and start.

    Probe-verified docutils constraints (decision 0054): alpha markers are
    limited to ordinals 1–26 and a leading ``i``/``I`` parses as roman;
    roman supports 1–4999 and single-letter ambiguous starts v/x/l/c/d/m
    parse as alpha. Those cases fall back to class + numeric markers.
    """
    family, delimiter = _ordered_style_parts(style)
    if count == 0:
        return []
    if family == "decimal":
        if start < 0:
            return None
    elif start < 1:
        return None
    last = start + count - 1
    if family in ("lower-alpha", "upper-alpha"):
        if last > 26 or start == 9:
            return None
    elif family in ("lower-roman", "upper-roman") and (
        last > 4999 or start in {5, 10, 50, 100, 500, 1000}
    ):
        return None
    prefix, suffix = {
        "period": ("", "."),
        "paren": ("", ")"),
        "parens": ("(", ")"),
    }[delimiter]
    markers: list[str] = []
    for value in range(start, last + 1):
        core = _ordered_marker_value(family, value)
        markers.append(f"{prefix}{core}{suffix} ")
    return markers


def _list(node: Node, indent: str, roles: set[str], *, ordered: bool) -> str:
    attrs = node.get("attrs") or {}
    kind = "orderedList" if ordered else "bulletList"
    style = canonical_list_style(kind, attrs.get("listStyle"))
    items = node.get("content") or []
    raw_start = attrs.get("start", 1)
    start = 1 if raw_start is None else int(raw_start)
    directive_class: str | None = None
    if ordered:
        numeric = [f"{start + offset}. " for offset in range(len(items))]
        if style is None:
            markers = numeric
        elif style == DEFAULT_ORDERED_LIST_STYLE:
            markers = numeric
            directive_class = list_style_class(style)
        else:
            native = _native_ordered_markers(style, start, len(items))
            if native is None:
                markers = numeric
                directive_class = list_style_class(style)
            else:
                markers = native
    else:
        if style is None:
            marker = "- "
        elif style == "bullet-disc":
            marker = "\u2022 "
        elif style == "bullet-plus":
            marker = "+ "
        else:
            marker = "- "
            directive_class = list_style_class(style)
        markers = [marker] * len(items)

    chunks: list[str] = []
    for marker, item in zip(markers, items, strict=True):
        if item.get("type") != "listItem":
            raise ConversionError(f"Expected listItem, got {item.get('type')!r}.")
        pad = " " * len(marker)
        inner = _blocks_str(item.get("content") or [], indent + pad, roles)
        lines = inner.split("\n") if inner else [""]
        first = indent + marker + lines[0].lstrip()
        chunks.append("\n".join([first, *lines[1:]]))
    body = "\n\n".join(chunks)
    if directive_class is not None:
        return f"{indent}.. rst-class:: {directive_class}\n\n{body}"
    return body


def _scan_heading_skips(blocks: list[Node], last: list[int]) -> None:
    """docutils derives levels from style-introduction order — level skips
    (e.g. h1 → h3) cannot survive reimport, so fail loud (0017)."""
    for block in blocks:
        if block.get("type") == "heading":
            level = int((block.get("attrs") or {}).get("level", 1))
            if level > last[0] + 1:
                raise ConversionError(
                    f"Heading level skip: {level} follows {last[0]}; docutils "
                    "builds levels sequentially (decision 0017 fail-loud)."
                )
            last[0] = level
        for key in ("content",):
            for sub in block.get(key) or []:
                if isinstance(sub, dict) and sub.get("type") in PARAGRAPHISH:
                    _scan_heading_skips([sub], last)
        if block.get("type") in ("bulletList", "orderedList"):
            for item in block.get("content") or []:
                _scan_heading_skips(item.get("content") or [], last)


PARAGRAPHISH = {"admonition", "paragraph", "blockquote", "bulletList", "orderedList"}


def export_rst(doc: Node, *, base_level: int = 0) -> str:
    """Render a canonical TipTap doc → reStructuredText.

    `base_level` is the heading level the surrounding staging context has
    already introduced (sourcegen prepends the page title as level 1, so a
    body may legitimately start at h2). Standalone exports keep the 0017
    default (0): a first heading above h1 is still a fail-loud skip.
    """
    if doc.get("type") != "doc":
        raise ConversionError("Expected a doc node at the root.")
    validate_text_align_tree(doc)
    validate_paragraph_format_tree(doc)
    validate_list_style_tree(doc)
    roles: set[str] = set()
    last: list[int] = [base_level]
    _scan_heading_skips(doc.get("content") or [], last)
    body = _blocks_str(doc.get("content") or [], "", roles)
    if roles:
        prelude = "\n".join(f".. role:: {role}" for role in _ROLES if role in roles)
        body = f"{prelude}\n\n{body}"
    return body + "\n"
