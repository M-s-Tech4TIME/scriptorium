"""TipTap JSON helpers (tiptap@1, decision 0010/0017/0045).

Minimal typed builders plus `canon_doc`, the canonicalizer that makes
round-trips deterministic: sorted marks, no empty paragraphs, no falsy
attrs (`start` 1, empty language), trailing newlines stripped from code
blocks, a validated canonical code-block language (0046), and one canonical
admonition shape (`{type: "admonition", attrs: {kind, title?},
content: [...]}`). Import and export both funnel through these helpers.
"""

from __future__ import annotations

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
    title on a typed kind, a heading inside an admonition, or a code-block
    language outside the approved canonical allowlist).
    """
    canon = _canon_node(doc)
    if canon is None:
        return new_node("doc", content=[])
    return canon
