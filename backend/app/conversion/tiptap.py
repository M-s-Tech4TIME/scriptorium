"""TipTap JSON helpers (tiptap@1, decision 0010/0017/0045).

Minimal typed builders plus `canon_doc`, the canonicalizer that makes
round-trips deterministic: sorted marks, no empty paragraphs, no falsy
attrs (`start` 1, empty language), trailing newlines stripped from code
blocks, a validated canonical code-block language (0046), paragraph/
heading `textAlign` (`left` omitted; 0047), paragraph/heading indentation,
spacing, and line-height primitives (0050, refined 0051), and one canonical admonition
shape (`{type: "admonition", attrs: {kind, title?}, content: [...]}`).
Import and export both funnel through these helpers.
"""

from __future__ import annotations

import math
from collections.abc import Iterable
from decimal import Decimal
from typing import Any

from .languages import LanguageError, canonical_language

type Node = dict[str, Any]
type Mark = dict[str, Any]


class ConversionError(Exception):
    """Source (or JSON) uses constructs outside the approved converter set."""


# Eleven published callout kinds: ten fixed-title Sphinx/directive kinds
# plus the generic `admonition` kind with an authored title.
ADMONITION_KINDS = frozenset(
    {
        "admonition",
        "attention",
        "caution",
        "danger",
        "error",
        "hint",
        "important",
        "note",
        "seealso",
        "tip",
        "warning",
    }
)

# Canonical mark order (alphabetical by type; link keeps its attrs).
_MARK_ORDER = ("bold", "code", "italic", "link", "strike", "underline")

# Text alignment (0047): paragraphs and headings accept left|center|right|
# justify, with `left` (the default) omitted from canonical JSON. Source
# class directives use the sd-align-* class names.
TEXT_ALIGN_VALUES = frozenset({"left", "center", "right", "justify"})
TEXT_ALIGN_CLASSES = {
    "center": "sd-align-center",
    "right": "sd-align-right",
    "justify": "sd-align-justify",
}
ALIGNMENT_CLASSES = {
    "sd-align-left": "left",
    "sd-align-center": "center",
    "sd-align-right": "right",
    "sd-align-justify": "justify",
}

# List styles (0054): canonical `listStyle` on bulletList/orderedList only.
# Each token maps 1:1 to a static source class `sd-list-<token>`; absence means
# automatic depth cycling in the editor and published theme.
BULLET_LIST_STYLES: dict[str, str] = {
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
ORDERED_LIST_FAMILIES = (
    "upper-roman",
    "upper-alpha",
    "decimal",
    "lower-alpha",
    "lower-roman",
)
ORDERED_LIST_DELIMITERS = ("period", "paren", "parens")
ORDERED_LIST_STYLES: tuple[str, ...] = tuple(
    f"ordered-{family}-{delimiter}"
    for family in ORDERED_LIST_FAMILIES
    for delimiter in ORDERED_LIST_DELIMITERS
)
LIST_STYLES = frozenset((*BULLET_LIST_STYLES, *ORDERED_LIST_STYLES))
LIST_STYLE_CLASSES = {token: f"sd-list-{token}" for token in LIST_STYLES}
LIST_CLASS_STYLES = {cls: token for token, cls in LIST_STYLE_CLASSES.items()}
DEFAULT_ORDERED_LIST_STYLE = "ordered-decimal-period"
DEFAULT_BULLET_LIST_STYLE = "bullet-disc"


def canonical_list_style(kind: str, value: object) -> str | None:
    """Validate/canonicalize one `listStyle` attribute for a list node."""
    if kind not in ("bulletList", "orderedList"):
        raise ConversionError(
            "listStyle is only supported on bulletList and orderedList nodes."
        )
    if value is None:
        return None
    if not isinstance(value, str):
        raise ConversionError("listStyle must be a string.")
    if value not in LIST_STYLES:
        raise ConversionError(f"Unsupported listStyle {value!r}.")
    is_bullet = value.startswith("bullet-")
    if kind == "bulletList" and not is_bullet:
        raise ConversionError(f"listStyle {value!r} is not valid on a bulletList node.")
    if kind == "orderedList" and is_bullet:
        raise ConversionError(
            f"listStyle {value!r} is not valid on an orderedList node."
        )
    return value


def list_style_class(value: object) -> str | None:
    """Return the source/theme class token for a validated listStyle."""
    if value is None:
        return None
    if not isinstance(value, str) or value not in LIST_STYLES:
        raise ConversionError(f"Unsupported listStyle {value!r}.")
    return LIST_STYLE_CLASSES[value]


def list_style_from_classes(
    classes: Iterable[object], *, kind: str
) -> tuple[str | None, list[str]]:
    """Extract authoritative `sd-list-*` classes and return unrelated classes.

    Source classes in the reserved `sd-list-` namespace must be recognized,
    match the node type, and not conflict. Unrelated classes are returned so
    the importer can keep existing ignore behavior for them (0047).
    """
    tokens: list[str] = []
    other: list[str] = []
    for raw in classes:
        cls = str(raw)
        if not cls.startswith("sd-list-"):
            other.append(cls)
            continue
        token = cls[len("sd-list-") :]
        if token not in LIST_STYLES:
            raise ConversionError(f"Unknown list style class {cls!r} (fail-loud).")
        canonical_list_style(kind, token)
        if token not in tokens:
            tokens.append(token)
    if len(tokens) > 1:
        raise ConversionError(
            f"Conflicting list style classes {tokens!r} on {kind} (fail-loud)."
        )
    return (tokens[0] if tokens else None), other


def validate_list_style_tree(node: object) -> None:
    """Validate every `listStyle` attribute in a raw TipTap tree (0054)."""
    if not isinstance(node, dict):
        return
    attrs = node.get("attrs")
    kind = node.get("type")
    if isinstance(attrs, dict) and "listStyle" in attrs:
        if kind not in ("bulletList", "orderedList"):
            raise ConversionError(
                "listStyle is only supported on bulletList and orderedList nodes."
            )
        canonical_list_style(str(kind), attrs["listStyle"])
    content = node.get("content")
    if isinstance(content, list):
        for child in content:
            validate_list_style_tree(child)


# Paragraph formatting (0050, extended by 0051): CSS-native relative
# primitives on paragraph/heading nodes only. Values are bounded finite grids
# so every canonical value maps to one static sd-* utility class. Unset
# indentation and text-indent are zero; spaceBefore/spaceAfter keep an
# explicit 0 and lineHeight keeps an explicit 1 because those differ from
# theme defaults. lineHeightAtLeast/lineHeightExact are rem lengths and are
# mutually exclusive with lineHeight.
FORMAT_ATTRS = (
    "indentStart",
    "indentEnd",
    "textIndent",
    "spaceBefore",
    "spaceAfter",
    "lineHeight",
    "lineHeightAtLeast",
    "lineHeightExact",
)
LINE_SPACING_ATTRS = ("lineHeight", "lineHeightAtLeast", "lineHeightExact")
_QUARTER = Decimal("0.25")
_LINE_STEP = Decimal("0.05")


def _format_number(d: Decimal) -> int | float:
    if d == d.to_integral_value():
        return int(d)
    return float(d)


def _format_decimal(value: object, attr: str) -> Decimal:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ConversionError(f"{attr} must be a number.")
    if isinstance(value, float) and not math.isfinite(value):
        raise ConversionError(f"{attr} must be finite.")
    return Decimal(str(value))


def _encoded_value(d: Decimal) -> str:
    return format(d.normalize(), "f").replace(".", "p")


def _grid_values(lo: Decimal, hi: Decimal, step: Decimal) -> list[Decimal]:
    count = int((hi - lo) / step)
    return [lo + step * i for i in range(count + 1)]


def _build_format_class_table() -> dict[str, tuple[str, int | float]]:
    table: dict[str, tuple[str, int | float]] = {}
    for attr, prefix in (
        ("indentStart", "sd-indent-start-"),
        ("indentEnd", "sd-indent-end-"),
    ):
        for d in _grid_values(Decimal(0), Decimal(6), _QUARTER):
            if d == 0:
                continue
            table[prefix + _encoded_value(d)] = (attr, _format_number(d))
    for d in _grid_values(Decimal("0.25"), Decimal(4), _QUARTER):
        table["sd-text-indent-" + _encoded_value(d)] = (
            "textIndent",
            _format_number(d),
        )
        table["sd-text-indent-h" + _encoded_value(d)] = (
            "textIndent",
            _format_number(-d),
        )
    for attr, prefix in (
        ("spaceBefore", "sd-space-before-"),
        ("spaceAfter", "sd-space-after-"),
    ):
        for d in _grid_values(Decimal(0), Decimal(4), _QUARTER):
            table[prefix + _encoded_value(d)] = (attr, _format_number(d))
    for d in _grid_values(Decimal(1), Decimal(3), _LINE_STEP):
        table["sd-line-height-" + _encoded_value(d)] = (
            "lineHeight",
            _format_number(d),
        )
    for attr, prefix in (
        ("lineHeightAtLeast", "sd-line-height-at-least-"),
        ("lineHeightExact", "sd-line-height-exact-"),
    ):
        for d in _grid_values(Decimal("0.25"), Decimal(4), _QUARTER):
            table[prefix + _encoded_value(d)] = (attr, _format_number(d))
    return table


# class token -> (canonical attr, canonical value). Shared by import and
# export/tests; 187 finite classes (0050 + 0051).
FORMAT_CLASS_TABLE = _build_format_class_table()


def _format_class(attr: str, canonical: float) -> str:
    d = Decimal(str(canonical))
    if attr == "textIndent" and d < 0:
        return "sd-text-indent-h" + _encoded_value(-d)
    prefix = {
        "indentStart": "sd-indent-start-",
        "indentEnd": "sd-indent-end-",
        "textIndent": "sd-text-indent-",
        "spaceBefore": "sd-space-before-",
        "spaceAfter": "sd-space-after-",
        "lineHeight": "sd-line-height-",
        "lineHeightAtLeast": "sd-line-height-at-least-",
        "lineHeightExact": "sd-line-height-exact-",
    }[attr]
    return prefix + _encoded_value(d)


def canonical_format_attr(attr: str, value: object) -> int | float | None:
    """Validate one canonical paragraph-format attribute (0050/0051).

    `None`/unset returns None. Indent start/end and text-indent omit zero;
    space before/after preserve explicit zero; lineHeight preserves 1.
    lineHeightAtLeast/lineHeightExact accept 0.25–4 rem in 0.25 rem steps.
    Non-numbers, non-finite values, off-grid values, and out-of-range values
    fail loudly with ConversionError.
    """
    if attr not in FORMAT_ATTRS:
        raise ConversionError(f"Unsupported paragraph formatting attr {attr!r}.")
    if value is None:
        return None
    d = _format_decimal(value, attr)
    if attr in ("indentStart", "indentEnd"):
        if d < 0 or d > Decimal(6) or d % _QUARTER != 0:
            raise ConversionError(
                f"{attr} must be 0–6 rem in 0.25 rem steps (got {value!r})."
            )
        return None if d == 0 else _format_number(d)
    if attr == "textIndent":
        magnitude = abs(d)
        if (
            magnitude > Decimal(4)
            or magnitude % _QUARTER != 0
            or (d != 0 and magnitude < _QUARTER)
        ):
            raise ConversionError(
                f"textIndent must be +/−0.25–4 rem in 0.25 rem steps (got {value!r})."
            )
        return None if d == 0 else _format_number(d)
    if attr in ("spaceBefore", "spaceAfter"):
        if d < 0 or d > Decimal(4) or d % _QUARTER != 0:
            raise ConversionError(
                f"{attr} must be 0–4 rem in 0.25 rem steps (got {value!r})."
            )
        return _format_number(d)
    if attr == "lineHeight":
        if d < 1 or d > 3 or d % _LINE_STEP != 0:
            raise ConversionError(
                f"lineHeight must be 1–3 in 0.05 steps (got {value!r})."
            )
        return _format_number(d)
    if d < _QUARTER or d > Decimal(4) or d % _QUARTER != 0:
        raise ConversionError(
            f"{attr} must be 0.25–4 rem in 0.25 rem steps (got {value!r})."
        )
    return _format_number(d)


def _canonical_paragraph_format_attrs(attrs: dict[str, Any]) -> dict[str, Any]:
    """Validate/canonicalize format attrs and enforce line-mode exclusivity."""
    canonical: dict[str, Any] = {}
    active_line_attr: str | None = None
    for attr in FORMAT_ATTRS:
        if attr not in attrs:
            continue
        value = canonical_format_attr(attr, attrs[attr])
        if value is None:
            continue
        if attr in LINE_SPACING_ATTRS:
            if active_line_attr is not None:
                raise ConversionError(
                    f"Conflicting line-spacing attrs {active_line_attr} and {attr}."
                )
            active_line_attr = attr
        canonical[attr] = value
    return canonical


def paragraph_attrs_from_classes(
    classes: Iterable[object], *, context: str
) -> dict[str, Any]:
    """Map combined alignment + formatting classes to canonical attrs.

    Unknown classes, conflicting values for the same property, and malformed
    off-grid format class tokens fail loudly. Alignment remains in the same
    native rst-class namespace; classes are order-independent.
    """
    items = [str(cls) for cls in classes]
    unknown = [
        cls
        for cls in items
        if cls not in ALIGNMENT_CLASSES and cls not in FORMAT_CLASS_TABLE
    ]
    if unknown:
        raise ConversionError(
            f"Unsupported classes {unknown!r} on {context} (fail-loud)."
        )
    selected: dict[str, list[object]] = {}
    for cls in items:
        if cls in ALIGNMENT_CLASSES:
            attr = "textAlign"
            value: object = ALIGNMENT_CLASSES[cls]
        else:
            attr, value = FORMAT_CLASS_TABLE[cls]
        values = selected.setdefault(attr, [])
        if value not in values:
            values.append(value)
    for attr, values in selected.items():
        if len(values) > 1:
            if attr == "textAlign":
                raise ConversionError(
                    f"Conflicting alignment classes {items!r} on {context}."
                )
            raise ConversionError(f"Conflicting {attr} classes {items!r} on {context}.")
    attrs: dict[str, Any] = {}
    align_values = selected.pop("textAlign", [])
    if align_values and align_values[0] != "left":
        attrs["textAlign"] = align_values[0]
    active_line_attrs = [attr for attr in LINE_SPACING_ATTRS if selected.get(attr)]
    if len(active_line_attrs) > 1:
        raise ConversionError(
            f"Conflicting line-spacing classes {items!r} on {context}."
        )
    for attr in FORMAT_ATTRS:
        attr_values = selected.get(attr)
        if attr_values:
            canonical = canonical_format_attr(attr, attr_values[0])
            if canonical is not None:
                attrs[attr] = canonical
    return attrs


def paragraph_export_classes(node: Node) -> list[str]:
    """Validate and return source classes in canonical deterministic order."""
    attrs = node.get("attrs") or {}
    if not isinstance(attrs, dict):
        raise ConversionError("Node attrs must be a JSON object.")
    classes: list[str] = []
    align = text_align_export_class(node)
    if align is not None:
        classes.append(align)
    format_attrs = _canonical_paragraph_format_attrs(
        {attr: attrs[attr] for attr in FORMAT_ATTRS if attr in attrs}
    )
    for attr in FORMAT_ATTRS:
        if attr not in format_attrs:
            continue
        classes.append(_format_class(attr, format_attrs[attr]))
    return classes


def validate_paragraph_format_tree(node: object) -> None:
    """Validate every paragraph/heading formatting attr in a raw tree (0050/0051)."""
    if not isinstance(node, dict):
        return
    attrs = node.get("attrs")
    if isinstance(attrs, dict):
        present = [attr for attr in FORMAT_ATTRS if attr in attrs]
        if present and node.get("type") not in ("paragraph", "heading"):
            raise ConversionError(
                f"{present[0]} is only supported on paragraph and heading nodes."
            )
        if present:
            _canonical_paragraph_format_attrs({attr: attrs[attr] for attr in present})
    content = node.get("content")
    if isinstance(content, list):
        for child in content:
            validate_paragraph_format_tree(child)


def canonical_text_align(value: object) -> str | None:
    """Validate a canonical `textAlign` value, returning None for default.

    Absent/`null` and `left` normalize to None (the attribute is omitted);
    center/right/justify are returned verbatim. Any other value — including
    non-strings, uppercase, or unknown strings — fails loudly.
    """
    if value is None:
        return None
    if not isinstance(value, str):
        raise ConversionError("textAlign must be a string.")
    if value not in TEXT_ALIGN_VALUES:
        raise ConversionError(f"Unsupported textAlign {value!r}.")
    if value == "left":
        return None
    return value


def text_align_from_classes(classes: Iterable[object], *, context: str) -> str | None:
    """Map source alignment classes to canonical textAlign (None = default).

    Unknown classes and conflicting alignment classes fail loudly; the
    `sd-align-left` class normalizes to the default/no-attribute form.
    """
    items = [str(cls) for cls in classes]
    unknown = [cls for cls in items if cls not in ALIGNMENT_CLASSES]
    if unknown:
        raise ConversionError(
            f"Unsupported classes {unknown!r} on {context} (fail-loud)."
        )
    selected = {ALIGNMENT_CLASSES[cls] for cls in items}
    if len(selected) > 1:
        raise ConversionError(f"Conflicting alignment classes {items!r} on {context}.")
    if not selected:
        return None
    value = next(iter(selected))
    return None if value == "left" else value


def text_align_export_class(node: Node) -> str | None:
    """Validate a node's canonical textAlign and return its source class."""
    attrs = node.get("attrs") or {}
    if not isinstance(attrs, dict):
        raise ConversionError("Node attrs must be a JSON object.")
    if "textAlign" not in attrs:
        return None
    align = canonical_text_align(attrs["textAlign"])
    return TEXT_ALIGN_CLASSES.get(align) if align else None


def validate_text_align_tree(node: object) -> None:
    """Validate every `textAlign` attribute in a raw TipTap tree for export.

    Only paragraph and heading nodes may carry `textAlign`; any present
    value must be a recognized alignment string (0047). This runs at the
    exporter boundary so invalid raw JSON fails loudly even before blocks
    are rendered, including nodes such as `doc`/`listItem` that are not
    passed directly to a block writer.
    """
    if not isinstance(node, dict):
        return
    attrs = node.get("attrs")
    if isinstance(attrs, dict) and "textAlign" in attrs:
        kind = node.get("type")
        if kind not in ("paragraph", "heading"):
            raise ConversionError(
                "textAlign is only supported on paragraph and heading nodes."
            )
        canonical_text_align(attrs["textAlign"])
    content = node.get("content")
    if isinstance(content, list):
        for child in content:
            validate_text_align_tree(child)


def new_node(
    type_: str,
    *,
    attrs: dict[str, Any] | None = None,
    content: list[Node] | None = None,
) -> Node:
    node: Node = {"type": type_}
    if attrs:
        node["attrs"] = attrs
    if content is not None:
        node["content"] = content
    return node


def new_text(text: str, *, marks: list[Mark] | None = None) -> Node:
    node: Node = {"type": "text", "text": text}
    if marks:
        node["marks"] = marks
    return node


def _admonition_attrs(node: Node) -> dict[str, Any]:
    """Validate and canonicalize admonition attrs at the trust boundary."""
    raw_attrs = node.get("attrs")
    if not isinstance(raw_attrs, dict):
        raise ConversionError("Admonition node requires attrs with a kind.")
    unknown = sorted(set(raw_attrs) - {"kind", "title"})
    if unknown:
        raise ConversionError(f"Admonition node has unsupported attrs {unknown}.")
    kind = raw_attrs.get("kind")
    if not isinstance(kind, str) or kind not in ADMONITION_KINDS:
        raise ConversionError(f"Unknown admonition kind {kind!r}.")
    if kind == "admonition":
        title = raw_attrs.get("title")
        if not isinstance(title, str):
            raise ConversionError("Custom admonition requires a plain-text title.")
        if "\n" in title or "\r" in title:
            raise ConversionError("Admonition title must be a single line.")
        title = title.strip()
        if not title:
            raise ConversionError("Custom admonition title must not be empty.")
        return {"kind": kind, "title": title}
    if "title" in raw_attrs:
        raise ConversionError("Typed admonitions omit the title attribute.")
    return {"kind": kind}


def _canon_node(node: Node, *, in_admonition: bool = False) -> Node | None:
    """Canonicalize one node; return None when the node must be dropped."""
    if not isinstance(node, dict):
        raise ConversionError("TipTap node must be a JSON object.")
    kind = node.get("type")
    if not isinstance(kind, str) or not kind:
        raise ConversionError("Node is missing a type.")
    if kind == "heading" and in_admonition:
        raise ConversionError("Headings are not allowed inside admonitions.")
    out: Node = {"type": kind}

    if kind == "admonition":
        out["attrs"] = _admonition_attrs(node)
    else:
        raw_attrs = node.get("attrs")
        if raw_attrs is not None and not isinstance(raw_attrs, dict):
            raise ConversionError("Node attrs must be a JSON object.")
        attrs = raw_attrs or {}
        if kind == "orderedList" and attrs.get("start", 1) == 1:
            attrs = {k: v for k, v in attrs.items() if k != "start"}
        if kind in ("bulletList", "orderedList"):
            if "listStyle" in attrs:
                style = canonical_list_style(kind, attrs["listStyle"])
                if style is None:
                    attrs = {k: v for k, v in attrs.items() if k != "listStyle"}
                else:
                    attrs = {**attrs, "listStyle": style}
        elif "listStyle" in attrs:
            raise ConversionError(
                "listStyle is only supported on bulletList and orderedList nodes."
            )
        if kind == "codeBlock" and "language" in attrs:
            raw_language = attrs["language"]
            if raw_language is None or raw_language == "":
                attrs = {k: v for k, v in attrs.items() if k != "language"}
            else:
                try:
                    language = canonical_language(raw_language)
                except LanguageError as exc:
                    raise ConversionError(str(exc)) from exc
                attrs = {**attrs, "language": language}
        if kind in ("paragraph", "heading"):
            if "textAlign" in attrs:
                align = canonical_text_align(attrs["textAlign"])
                if align is None:
                    attrs = {k: v for k, v in attrs.items() if k != "textAlign"}
                else:
                    attrs = {**attrs, "textAlign": align}
            raw_format = {attr: attrs[attr] for attr in FORMAT_ATTRS if attr in attrs}
            if raw_format:
                canonical_format = _canonical_paragraph_format_attrs(raw_format)
                attrs = {k: v for k, v in attrs.items() if k not in FORMAT_ATTRS}
                attrs = {**attrs, **canonical_format}
        else:
            if "textAlign" in attrs:
                raise ConversionError(
                    "textAlign is only supported on paragraph and heading nodes."
                )
            for attr in FORMAT_ATTRS:
                if attr in attrs:
                    raise ConversionError(
                        f"{attr} is only supported on paragraph and heading nodes."
                    )
        if attrs:
            out["attrs"] = attrs

    if kind == "text":
        text = node.get("text", "")
        if not isinstance(text, str):
            raise ConversionError("Text node must carry a string text value.")
        if not text:
            return None
        out["text"] = text
        marks = node.get("marks") or []
        if marks:
            if not isinstance(marks, list) or any(
                not isinstance(mark, dict) or not isinstance(mark.get("type"), str)
                for mark in marks
            ):
                raise ConversionError("Text marks must be a list of mark objects.")
            out["marks"] = sorted(
                marks,
                key=lambda m: (
                    _MARK_ORDER.index(m["type"]) if m["type"] in _MARK_ORDER else 99,
                    str(m.get("attrs", "")),
                ),
            )
        return out

    raw_content = node.get("content")
    if raw_content is not None and not isinstance(raw_content, list):
        raise ConversionError("Node content must be a JSON array.")
    content = raw_content or []
    child_in_admonition = in_admonition or kind == "admonition"
    canon_content = [
        c
        for c in (
            _canon_node(child, in_admonition=child_in_admonition) for child in content
        )
        if c is not None
    ]
    if kind == "codeBlock":
        text = canon_content[0].get("text", "") if canon_content else ""
        text = text.rstrip("\n")
        canon_content = [new_text(text)] if text else []
    if kind in ("paragraph", "heading") and not canon_content:
        return None
    if (
        kind
        in (
            "admonition",
            "blockquote",
            "bulletList",
            "orderedList",
            "listItem",
            "codeBlock",
        )
        and not canon_content
    ):
        return None
    if canon_content:
        out["content"] = canon_content
    return out


def canon_doc(doc: Node) -> Node:
    """Return the canonical form of a TipTap document.

    Raises `ConversionError` for invalid canonical JSON (for example an
    admonition with an unknown kind, a missing/invalid generic title, a
    title on a typed kind, a heading inside an admonition, a code-block
    language outside the approved canonical allowlist, or an invalid
    `textAlign` value/node type).
    """
    canon = _canon_node(doc)
    if canon is None:
        return new_node("doc", content=[])
    return canon
