"""Server-side code-block highlighting for the editorial panel (0049).

The endpoint returns plain JSON token segments (``text`` + Pygments CSS
class) — never HTML. Tokenization and class mapping reuse the exact pinned
Pygments 2.21.0 lexers and ``ScriptoriumStyle`` behavior the Sphinx build
uses for published code blocks, so editor colors match the static site.
No language detection and no database access live here.
"""

from __future__ import annotations

from typing import Protocol, cast

from pygments.formatters.html import HtmlFormatter
from pygments.lexers import get_lexer_by_name
from pygments.token import _TokenType
from pygments.util import ClassNotFound

from app.conversion.languages import LanguageError, canonical_language
from app.sphinx.theme.scriptorium.style import ScriptoriumStyle

MAX_HIGHLIGHT_CODE_CHARS = 100_000


class HighlightError(ValueError):
    """Highlight input rejected (over the size cap or unpreserved text)."""


class _ClassFormatter(Protocol):
    """The Pygments formatter surface used for token classes (private)."""

    def _get_css_classes(self, ttype: _TokenType) -> str: ...


def highlight_segments(language: object, code: str) -> list[dict[str, str | None]]:
    """Tokenize ``code`` and return ``{text, class}`` segments.

    ``language`` must be an exact canonical id from the shared 0046
    allowlist; aliases, uppercase, unknown values, and Code/no language
    are rejected loudly with ``LanguageError``. Input over the approved
    100,000-character cap raises ``HighlightError``. ``stripnl`` /
    ``stripall`` / ``ensurenl`` are disabled so concatenating the segment
    text reproduces the source byte-for-byte (including edge newlines).
    """
    canonical = canonical_language(language)
    if len(code) > MAX_HIGHLIGHT_CODE_CHARS:
        raise HighlightError(
            f"Code exceeds the {MAX_HIGHLIGHT_CODE_CHARS:,}-character highlight cap."
        )
    try:
        lexer = get_lexer_by_name(
            canonical,
            stripnl=False,
            stripall=False,
            ensurenl=False,
        )
    except ClassNotFound as exc:
        raise LanguageError(f"Unsupported code language {canonical!r}.") from exc

    formatter = cast(
        _ClassFormatter, HtmlFormatter(nowrap=True, style=ScriptoriumStyle)
    )
    segments: list[dict[str, str | None]] = []
    parts: list[str] = []
    for ttype, value in lexer.get_tokens(code):
        if not value:
            continue
        parts.append(value)
        css_class = formatter._get_css_classes(ttype).strip() or None
        segments.append({"text": value, "class": css_class})
    if "".join(parts) != code:
        raise HighlightError("Lexer did not preserve the source text.")
    return segments
