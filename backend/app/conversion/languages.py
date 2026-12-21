"""Curated code-block languages and source alias normalization (0046).

A single owner-approved allowlist backs the editor picker, canonical JSON
validation, RST/MyST import normalization, and published-theme labels.
Canonical language identifiers are lowercase ASCII tokens; the display
labels are the friendly names shown in the editor badge, the picker, and
the published code-block header. Source-only shorthands normalize to the
canonical id, and `text` imports as Code (no language attribute).
"""

from __future__ import annotations

# Canonical language id -> friendly display label (41 languages).
LANGUAGE_LABELS: dict[str, str] = {
    "python": "Python",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "html": "HTML",
    "css": "CSS",
    "scss": "SCSS",
    "json": "JSON",
    "yaml": "YAML",
    "toml": "TOML",
    "xml": "XML",
    "bash": "Bash",
    "shell": "Shell",
    "console": "Console",
    "powershell": "PowerShell",
    "sql": "SQL",
    "postgresql": "PostgreSQL",
    "mysql": "MySQL",
    "c": "C",
    "cpp": "C++",
    "csharp": "C#",
    "java": "Java",
    "kotlin": "Kotlin",
    "go": "Go",
    "rust": "Rust",
    "ruby": "Ruby",
    "php": "PHP",
    "swift": "Swift",
    "scala": "Scala",
    "r": "R",
    "perl": "Perl",
    "lua": "Lua",
    "rst": "reStructuredText",
    "markdown": "Markdown",
    "latex": "LaTeX",
    "diff": "Diff",
    "dockerfile": "Dockerfile",
    "makefile": "Makefile",
    "ini": "INI",
    "graphql": "GraphQL",
    "protobuf": "Protobuf",
    "nginx": "Nginx",
}

# Approved source shorthands -> canonical id (verified against Pygments
# 2.21.0). `text` is handled separately as Code/no language.
SOURCE_ALIASES: dict[str, str] = {
    "py": "python",
    "js": "javascript",
    "ts": "typescript",
    "yml": "yaml",
    "sh": "shell",
    "ps1": "powershell",
    "postgres": "postgresql",
    "c++": "cpp",
    "cs": "csharp",
    "restructuredtext": "rst",
    "md": "markdown",
    "tex": "latex",
    "docker": "dockerfile",
    "make": "makefile",
    "proto": "protobuf",
}

TEXT_LANGUAGE = "text"


class LanguageError(ValueError):
    """Code-block language is outside the approved allowlist (fail loud)."""


def canonical_language(value: object) -> str:
    """Validate an already-canonical language id at the JSON boundary."""
    if not isinstance(value, str):
        raise LanguageError("Code block language must be a string.")
    if value not in LANGUAGE_LABELS:
        raise LanguageError(f"Unsupported code language {value!r}.")
    return value


def source_language(value: str) -> str | None:
    """Normalize a source lexer token to a canonical id (or None for Code).

    `text` (any case) imports as Code/no language. Approved shorthands map
    to their canonical id; canonical ids are accepted case-insensitively.
    Anything else fails loudly instead of guessing.
    """
    token = value.strip().lower()
    if token == TEXT_LANGUAGE:
        return None
    if token in SOURCE_ALIASES:
        return SOURCE_ALIASES[token]
    if token in LANGUAGE_LABELS:
        return token
    raise LanguageError(f"Unknown code language {value!r} in source.")


def export_language(value: object) -> str | None:
    """Validate a canonical codeBlock `language` attr for export."""
    if value is None or value == "":
        return None
    return canonical_language(value)
