"""Live code-block highlighting tests (0049) — pure/offline.

Pins the shared Pygments token/class mapping (exact round-trip, canonical
language validation, size cap, multi-class token strings) and the
authenticated JSON API route without touching a database.
"""

from __future__ import annotations

import asyncio
import uuid
from pathlib import Path

import httpx
import pytest

from app.auth import create_token_pair
from app.conversion.languages import LANGUAGE_LABELS, LanguageError
from app.highlighting import (
    MAX_HIGHLIGHT_CODE_CHARS,
    HighlightError,
    highlight_segments,
)
from app.main import create_app

_SECRET = "highlight-test-only-secret-not-a-real-credential"


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=create_app()),
        base_url="http://testserver",
    )


def _auth_headers() -> dict[str, str]:
    access, _refresh, _family, _jti = create_token_pair(uuid.uuid4(), _SECRET)
    return {"Authorization": f"Bearer {access}"}


def test_python_segments_match_source_and_token_classes() -> None:
    code = "def flame(x):\n    return x + 1\n"
    segments = highlight_segments("python", code)
    assert "".join(str(segment["text"]) for segment in segments) == code
    assert {"text": "def", "class": "k"} in segments
    assert {"text": "flame", "class": "nf"} in segments
    assert {"text": "return", "class": "k"} in segments
    assert {"text": "+", "class": "o"} in segments
    assert {"text": "1", "class": "mi"} in segments
    # Plain text tokens carry no class; multi-class Pygments strings survive.
    assert any(segment["class"] is None for segment in segments)
    yaml_segments = highlight_segments("yaml", "a: 1\n")
    assert {"text": "1", "class": "l l-Scalar l-Scalar-Plain"} in yaml_segments


@pytest.mark.parametrize("language", list(LANGUAGE_LABELS))
def test_all_canonical_languages_preserve_text_exactly(language: str) -> None:
    for code in ("", "x = 1\n", "\nlead = 1\ntrail\n", "a\n\nb\n"):
        segments = highlight_segments(language, code)
        assert "".join(str(segment["text"]) for segment in segments) == code
        assert all(
            isinstance(segment["text"], str)
            and segment["text"]
            and (
                segment["class"] is None
                or isinstance(segment["class"], str)
                and segment["class"].strip() == segment["class"]
            )
            for segment in segments
        )


@pytest.mark.parametrize(
    "language",
    ["py", "Python", "PYTHON", "text", "code", "default", "none", "", "mystery", 1],
)
def test_noncanonical_and_unknown_languages_fail_loud(language: object) -> None:
    with pytest.raises(LanguageError):
        highlight_segments(language, "x = 1\n")


def test_code_cap_is_exact_and_oversize_fails_loud() -> None:
    at_cap = "a" * MAX_HIGHLIGHT_CODE_CHARS
    segments = highlight_segments("python", at_cap)
    assert "".join(str(segment["text"]) for segment in segments) == at_cap
    with pytest.raises(HighlightError, match="100,000"):
        highlight_segments("python", at_cap + "a")


def test_direct_exact_pygments_pin() -> None:
    backend = Path(__file__).resolve().parents[1]
    pyproject = (backend / "pyproject.toml").read_text(encoding="utf-8")
    assert '"Pygments==2.21.0"' in pyproject
    for lock in ("requirements.lock", "requirements.prod.lock"):
        assert "pygments==2.21.0" in (backend / lock).read_text(encoding="utf-8")


def test_highlight_requires_authentication() -> None:
    async def run() -> None:
        async with _client() as client:
            response = await client.post(
                "/api/v1/highlight",
                json={"language": "python", "code": "print('ok')"},
            )
            assert response.status_code == 401
            assert response.json()["detail"] == "Not authenticated."

    asyncio.run(run())


def test_highlight_route_returns_json_segments(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SECRET_KEY", _SECRET)

    async def run() -> None:
        async with _client() as client:
            response = await client.post(
                "/api/v1/highlight",
                json={"language": "python", "code": "print('ok')"},
                headers=_auth_headers(),
            )
            assert response.status_code == 200
            body = response.json()
            assert body["language"] == "python"
            assert body["tokens"]
            assert "".join(token["text"] for token in body["tokens"]) == "print('ok')"
            assert {"text": "print", "class": "nb"} in body["tokens"]
            # JSON segments, never raw HTML.
            assert all(set(token) == {"text", "class"} for token in body["tokens"])
            assert "<span" not in response.text

    asyncio.run(run())


@pytest.mark.parametrize(
    ("language", "code"),
    [
        ("py", "x = 1"),
        ("Python", "x = 1"),
        ("text", "x = 1"),
        ("unknown", "x = 1"),
        ("python", "a" * (MAX_HIGHLIGHT_CODE_CHARS + 1)),
    ],
)
def test_highlight_route_rejects_bad_language_and_oversize(
    monkeypatch: pytest.MonkeyPatch, language: str, code: str
) -> None:
    monkeypatch.setenv("SECRET_KEY", _SECRET)

    async def run() -> None:
        async with _client() as client:
            response = await client.post(
                "/api/v1/highlight",
                json={"language": language, "code": code},
                headers=_auth_headers(),
            )
            assert response.status_code == 422
            assert isinstance(response.json()["detail"], str)

    asyncio.run(run())


def test_highlight_route_rejects_malformed_body(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SECRET_KEY", _SECRET)

    async def run() -> None:
        async with _client() as client:
            response = await client.post(
                "/api/v1/highlight",
                json={"language": "python", "code": 5},
                headers=_auth_headers(),
            )
            assert response.status_code == 422

    asyncio.run(run())
