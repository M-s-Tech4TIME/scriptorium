"""TipTap JSON helpers (tiptap@1, decision 0010/0017/0045).

Minimal typed builders plus `canon_doc`, the canonicalizer that makes
round-trips deterministic: sorted marks, no empty paragraphs, no falsy
attrs (`start` 1, empty language), trailing newlines stripped from code
blocks, a validated canonical code-block language (0046), paragraph/
heading `textAlign` (`left` omitted; 0047), and one canonical admonition
shape (`{type: "admonition", attrs: {kind, title?}, content: [...]}`).
Import and export both funnel through these helpers.
"""

from __future__ import annotations

from collections.abc import Iterable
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
        if kind in ("paragraph", "heading") and "textAlign" in attrs:
            align = canonical_text_align(attrs["textAlign"])
            if align is None:
                attrs = {k: v for k, v in attrs.items() if k != "textAlign"}
            else:
                attrs = {**attrs, "textAlign": align}
        elif kind not in ("paragraph", "heading") and "textAlign" in attrs:
            raise ConversionError(
                "textAlign is only supported on paragraph and heading nodes."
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
