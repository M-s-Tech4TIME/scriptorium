"""Page-level path aliases — live serving regressions (decision 0041).

Covers the serving contract on top of real published Sphinx artifacts:
only ``latest``/``stable`` redirect, real files always beat aliases, the
target must exist in the same resolved build artifact, page chains flatten
to the current path, query strings survive, authorization runs before the
redirect, 0036 header rules apply, numbered ``/b/{n}/`` builds stay
immutable, emptied targets 404, freed paths are reusable, and a moved
grimoire leaves no aliases on either site.
"""

from __future__ import annotations

import asyncio
import os
import uuid
from collections.abc import Coroutine
from pathlib import Path
from typing import Any, cast

import httpx
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.auth import create_token_pair
from app.main import app
from app.models import Membership, User
from tests.conftest import LIVE_DB_URL, app_teardown, needs_db

_SECRET = "m3-test-only-secret-not-a-real-credential"
_DOC = {
    "type": "doc",
    "content": [
        {
            "type": "paragraph",
            "content": [{"type": "text", "text": "Hello paragraph"}],
        }
    ],
}


def _headers(user: dict[str, Any]) -> dict[str, str]:
    access, _r, _f, _j = create_token_pair(uuid.UUID(str(user["id"])), _SECRET)
    return {"Authorization": f"Bearer {access}"}


def _access(user: dict[str, Any]) -> str:
    access, _r, _f, _j = create_token_pair(uuid.UUID(str(user["id"])), _SECRET)
    return access


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    )


def _run(test: Coroutine[Any, Any, None]) -> None:
    async def wrapped() -> None:
        try:
            await test
        finally:
            await app_teardown()

    try:
        asyncio.run(wrapped())
    finally:
        from app import db, limiter

        db.reset_engine()
        limiter.reset_client()


async def _seed_users(count: int) -> list[dict[str, Any]]:
    engine = create_async_engine(LIVE_DB_URL)
    maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    users: list[dict[str, Any]] = []
    try:
        async with maker() as session:
            for n in range(count):
                email = f"pales-{uuid.uuid4().hex[:12]}-{n}@example.test"
                row = User(email=email, pw_hash="x", display=f"Reader {n}")
                session.add(row)
                await session.commit()
                users.append({"id": str(row.id), "email": email})
    finally:
        await engine.dispose()
    return users


async def _add_member(user_id: str, grimoire_id: str) -> None:
    engine = create_async_engine(LIVE_DB_URL)
    maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    try:
        async with maker() as session:
            session.add(
                Membership(
                    user_id=uuid.UUID(user_id),
                    grimoire_id=uuid.UUID(grimoire_id),
                    role="viewer",
                )
            )
            await session.commit()
    finally:
        await engine.dispose()


def _paths(tmp_path: Path) -> dict[str, str]:
    return {
        "SC_ARTIFACT_ROOT": str(tmp_path / "artifacts"),
        "SC_BUILD_ROOT": str(tmp_path / "builds"),
        "SC_MEDIA_ROOT": str(tmp_path / "media"),
        "SC_BACKUP_ROOT": str(tmp_path / "backups"),
        "SC_BUILD_DISPATCH": "inline",
        "SC_BACKUP_DISPATCH": "inline",
    }


async def _mk_lib(
    client: httpx.AsyncClient, user: dict[str, Any], slug: str
) -> dict[str, Any]:
    made = await client.post(
        "/api/v1/athenaeums",
        json={"slug": f"{slug}-{uuid.uuid4().hex[:8]}", "title": "Works"},
        headers=_headers(user),
    )
    assert made.status_code == 201, made.text
    return cast(dict[str, Any], made.json())


async def _mk_book(
    client: httpx.AsyncClient, user: dict[str, Any], aid: str, slug: str
) -> dict[str, Any]:
    made = await client.post(
        "/api/v1/grimoires",
        json={"athenaeum_id": aid, "slug": slug, "title": "Book"},
        headers=_headers(user),
    )
    assert made.status_code == 201, made.text
    return cast(dict[str, Any], made.json())


async def _mk_node(
    client: httpx.AsyncClient,
    user: dict[str, Any],
    gid: str,
    *,
    kind: str = "folio",
    slug: str,
    title: str,
    parent_id: str | None = None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {"kind": kind, "slug": slug, "title": title}
    if parent_id is not None:
        payload["parent_id"] = parent_id
    made = await client.post(
        f"/api/v1/grimoires/{gid}/nodes", json=payload, headers=_headers(user)
    )
    assert made.status_code == 201, made.text
    return cast(dict[str, Any], made.json())


async def _save_doc(
    client: httpx.AsyncClient, user: dict[str, Any], gid: str, node_id: str
) -> None:
    saved = await client.put(
        f"/api/v1/grimoires/{gid}/nodes/{node_id}/document",
        json={"tiptap_json": _DOC, "expected_version": 0},
        headers=_headers(user),
    )
    assert saved.status_code == 200, saved.text


async def _rename_node(
    client: httpx.AsyncClient, user: dict[str, Any], gid: str, node_id: str, slug: str
) -> None:
    changed = await client.patch(
        f"/api/v1/grimoires/{gid}/nodes/{node_id}",
        json={"slug": slug},
        headers=_headers(user),
    )
    assert changed.status_code == 200, changed.text


async def _rename_book(
    client: httpx.AsyncClient, user: dict[str, Any], gid: str, slug: str
) -> None:
    changed = await client.patch(
        f"/api/v1/grimoires/{gid}", json={"slug": slug}, headers=_headers(user)
    )
    assert changed.status_code == 200, changed.text


async def _build(
    client: httpx.AsyncClient, user: dict[str, Any], aid: str
) -> dict[str, Any]:
    made = await client.post(
        f"/api/v1/athenaeums/{aid}/builds", json={}, headers=_headers(user)
    )
    assert made.status_code == 201, made.text
    body = cast(dict[str, Any], made.json())
    assert body["status"] == "ok", body
    return body


async def _publish(
    client: httpx.AsyncClient,
    user: dict[str, Any],
    aid: str,
    build_id: str,
    channel: str,
) -> None:
    made = await client.post(
        f"/api/v1/athenaeums/{aid}/publish",
        json={"build_id": build_id, "channel": channel},
        headers=_headers(user),
    )
    assert made.status_code == 200, made.text


async def _set_public(
    client: httpx.AsyncClient, user: dict[str, Any], aid: str
) -> None:
    made = await client.patch(
        f"/api/v1/athenaeums/{aid}",
        json={"is_public": True},
        headers=_headers(user),
    )
    assert made.status_code == 200, made.text


def _assert_private_alias(response: httpx.Response) -> None:
    assert response.status_code == 308, response.text
    assert response.headers["cache-control"] == "private, no-store"
    assert response.headers["vary"] == "Cookie"
    assert response.headers["x-robots-tag"] == "noindex, nofollow"


def _assert_public_alias(response: httpx.Response) -> None:
    assert response.status_code == 308, response.text
    assert response.headers["cache-control"] == "no-cache"
    assert "x-robots-tag" not in response.headers
    assert "vary" not in response.headers


@needs_db
def test_page_alias_serving_headers_auth_and_channels(tmp_path: Path) -> None:
    users = asyncio.run(_seed_users(3))
    me, member, stranger = users

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            lib = await _mk_lib(client, me, "pales")
            aid = str(lib["id"])
            public = str(lib["public_slug"])
            old_book = f"book-{uuid.uuid4().hex[:8]}"
            new_book = f"tome-{uuid.uuid4().hex[:8]}"
            book = await _mk_book(client, me, aid, old_book)
            gid = str(book["id"])
            chapter = await _mk_node(
                client, me, gid, kind="chapter", slug="guide", title="Guide"
            )
            page = await _mk_node(
                client,
                me,
                gid,
                slug="page",
                title="Page",
                parent_id=str(chapter["id"]),
            )
            await _save_doc(client, me, gid, str(page["id"]))
            await _rename_node(client, me, gid, str(page["id"]), "middle")
            await _rename_node(client, me, gid, str(page["id"]), "final")
            await _rename_book(client, me, gid, new_book)

            built = await _build(client, me, aid)
            await _publish(client, me, aid, str(built["id"]), "both")

            old_page = f"/a/{public}/latest/{old_book}/guide/page.html"
            # Private library: auth is checked before the alias redirect.
            assert (await client.get(old_page)).status_code == 404
            assert (
                await client.get(old_page, headers=_headers(stranger))
            ).status_code == 404

            response = await client.get(f"{old_page}?utm=1&x=2", headers=_headers(me))
            _assert_private_alias(response)
            assert response.headers["location"] == (
                f"/a/{public}/latest/{new_book}/guide/final.html?utm=1&x=2"
            )

            stable = await client.get(
                f"/a/{public}/stable/{old_book}/guide/middle.html?m=1",
                headers=_headers(me),
            )
            _assert_private_alias(stable)
            assert stable.headers["location"] == (
                f"/a/{public}/stable/{new_book}/guide/final.html?m=1"
            )

            member_view = await client.get(
                f"/a/{public}/latest/{old_book}/guide/page.html",
                headers={"Cookie": f"scriptorium_access={_access(member)}"},
            )
            assert member_view.status_code == 404  # not a member yet
            await _add_member(str(member["id"]), gid)
            member_view = await client.get(
                f"/a/{public}/latest/{old_book}/guide/page.html",
                headers={"Cookie": f"scriptorium_access={_access(member)}"},
            )
            _assert_private_alias(member_view)

            # Master aliases work from all three canonical URL forms.
            for suffix in ("/", "/index.html", ""):
                master = await client.get(
                    f"/a/{public}/latest/{old_book}{suffix}", headers=_headers(me)
                )
                _assert_private_alias(master)
                assert master.headers["location"] == (
                    f"/a/{public}/latest/{new_book}/index.html"
                )

            # Public library: redirects carry the public 0036 headers.
            await _set_public(client, me, aid)
            public_redirect = await client.get(f"{old_page}?utm=1&x=2")
            _assert_public_alias(public_redirect)
            assert public_redirect.headers["location"] == (
                f"/a/{public}/latest/{new_book}/guide/final.html?utm=1&x=2"
            )

            # Retired public name composes with the page alias (two hops).
            next_public = f"{public}-next"
            renamed_public = await client.patch(
                f"/api/v1/athenaeums/{aid}/public-slug",
                json={"public_slug": next_public},
                headers=_headers(me),
            )
            assert renamed_public.status_code == 200, renamed_public.text
            first_hop = await client.get(
                f"/a/{public}/latest/{old_book}/guide/page.html?z=1"
            )
            assert first_hop.status_code == 308
            assert first_hop.headers["location"] == (
                f"/a/{next_public}/latest/{old_book}/guide/page.html?z=1"
            )
            second_hop = await client.get(first_hop.headers["location"])
            _assert_public_alias(second_hop)
            assert second_hop.headers["location"] == (
                f"/a/{next_public}/latest/{new_book}/guide/final.html?z=1"
            )

    _run(run())


@needs_db
def test_numbered_immutability_stable_lag_and_emptied_target(
    tmp_path: Path,
) -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            lib = await _mk_lib(client, me, "palag")
            aid = str(lib["id"])
            public = str(lib["public_slug"])
            await _set_public(client, me, aid)
            book_slug = f"book-{uuid.uuid4().hex[:8]}"
            book = await _mk_book(client, me, aid, book_slug)
            gid = str(book["id"])
            original = await _mk_node(
                client, me, gid, slug="original", title="Original"
            )
            original_id = str(original["id"])
            await _save_doc(client, me, gid, original_id)

            b1 = await _build(client, me, aid)
            await _publish(client, me, aid, str(b1["id"]), "stable")

            await _rename_node(client, me, gid, original_id, "renamed")
            fresh = await _mk_node(client, me, gid, slug="fresh", title="Fresh")
            fresh_id = str(fresh["id"])
            await _save_doc(client, me, gid, fresh_id)
            await _rename_node(client, me, gid, fresh_id, "fresh2")

            b2 = await _build(client, me, aid)
            await _publish(client, me, aid, str(b2["id"]), "latest")

            # Numbered build 1 is immutable: real old file stays, no aliases.
            old_numbered = await client.get(
                f"/a/{public}/b/1/{book_slug}/original.html"
            )
            assert old_numbered.status_code == 200
            assert "Hello paragraph" in old_numbered.text
            assert (
                old_numbered.headers["cache-control"]
                == "public, max-age=31536000, immutable"
            )
            assert (
                await client.get(f"/a/{public}/b/1/{book_slug}/renamed.html")
            ).status_code == 404
            assert (
                await client.get(f"/a/{public}/b/1/{book_slug}/fresh.html")
            ).status_code == 404

            # Latest has the new artifact; both old paths redirect there.
            latest = await client.get(
                f"/a/{public}/latest/{book_slug}/original.html?q=1"
            )
            _assert_public_alias(latest)
            assert latest.headers["location"] == (
                f"/a/{public}/latest/{book_slug}/renamed.html?q=1"
            )
            latest_fresh = await client.get(
                f"/a/{public}/latest/{book_slug}/fresh.html"
            )
            _assert_public_alias(latest_fresh)
            assert latest_fresh.headers["location"] == (
                f"/a/{public}/latest/{book_slug}/fresh2.html"
            )

            # Stable still points to b1: the real old file wins, and an alias
            # whose target is absent from b1's artifact must not redirect.
            stable_old = await client.get(
                f"/a/{public}/stable/{book_slug}/original.html"
            )
            assert stable_old.status_code == 200
            assert "Hello paragraph" in stable_old.text
            assert (
                await client.get(f"/a/{public}/stable/{book_slug}/fresh.html")
            ).status_code == 404

            # After publishing b2 to stable, stable aliases redirect normally.
            await _publish(client, me, aid, str(b2["id"]), "stable")
            stable_redirect = await client.get(
                f"/a/{public}/stable/{book_slug}/original.html"
            )
            _assert_public_alias(stable_redirect)
            assert stable_redirect.headers["location"] == (
                f"/a/{public}/stable/{book_slug}/renamed.html"
            )
            stable_fresh = await client.get(
                f"/a/{public}/stable/{book_slug}/fresh.html"
            )
            _assert_public_alias(stable_fresh)
            assert stable_fresh.headers["location"] == (
                f"/a/{public}/stable/{book_slug}/fresh2.html"
            )

            # An emptied page is not emitted; its alias target no longer exists.
            cleared = await client.put(
                f"/api/v1/grimoires/{gid}/nodes/{original_id}/document",
                json={
                    "tiptap_json": {"type": "doc", "content": []},
                    "expected_version": 1,
                },
                headers=_headers(me),
            )
            assert cleared.status_code == 200, cleared.text
            b3 = await _build(client, me, aid)
            await _publish(client, me, aid, str(b3["id"]), "latest")
            assert (
                await client.get(f"/a/{public}/latest/{book_slug}/original.html")
            ).status_code == 404

    _run(run())


@needs_db
def test_real_files_beat_aliases_and_freed_paths_retarget(tmp_path: Path) -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            lib = await _mk_lib(client, me, "pareuse")
            aid = str(lib["id"])
            public = str(lib["public_slug"])
            await _set_public(client, me, aid)
            book_slug = f"book-{uuid.uuid4().hex[:8]}"
            book = await _mk_book(client, me, aid, book_slug)
            gid = str(book["id"])
            node_a = await _mk_node(client, me, gid, slug="draft", title="Draft")
            a_id = str(node_a["id"])
            await _save_doc(client, me, gid, a_id)
            await _rename_node(client, me, gid, a_id, "moved")

            replacement = await _mk_node(
                client, me, gid, slug="draft", title="Replacement"
            )
            b_id = str(replacement["id"])
            await _save_doc(client, me, gid, b_id)
            b1 = await _build(client, me, aid)
            await _publish(client, me, aid, str(b1["id"]), "both")

            real = await client.get(f"/a/{public}/latest/{book_slug}/draft.html")
            assert real.status_code == 200
            assert "Hello paragraph" in real.text

            # The replacement moves; the old path alias retargets to it.
            await _rename_node(client, me, gid, b_id, "next")
            b2 = await _build(client, me, aid)
            await _publish(client, me, aid, str(b2["id"]), "latest")
            redirected = await client.get(f"/a/{public}/latest/{book_slug}/draft.html")
            _assert_public_alias(redirected)
            assert redirected.headers["location"] == (
                f"/a/{public}/latest/{book_slug}/next.html"
            )
            moved = await client.get(f"/a/{public}/latest/{book_slug}/moved.html")
            assert moved.status_code == 200

    _run(run())


@needs_db
def test_cross_athenaeum_move_serves_no_aliases_on_either_site(
    tmp_path: Path,
) -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            source = await _mk_lib(client, me, "pamovefrom")
            target = await _mk_lib(client, me, "pamoveto")
            source_aid = str(source["id"])
            target_aid = str(target["id"])
            source_public = str(source["public_slug"])
            target_public = str(target["public_slug"])
            await _set_public(client, me, source_aid)
            await _set_public(client, me, target_aid)

            keep_book = await _mk_book(
                client, me, source_aid, f"keep-{uuid.uuid4().hex[:8]}"
            )
            keep_gid = str(keep_book["id"])
            keep_node = await _mk_node(client, me, keep_gid, slug="keep", title="Keep")
            await _save_doc(client, me, keep_gid, str(keep_node["id"]))

            book_slug = f"moving-{uuid.uuid4().hex[:8]}"
            moving = await _mk_book(client, me, source_aid, book_slug)
            moving_gid = str(moving["id"])
            page = await _mk_node(client, me, moving_gid, slug="before", title="Before")
            page_id = str(page["id"])
            await _save_doc(client, me, moving_gid, page_id)
            await _rename_node(client, me, moving_gid, page_id, "after")

            moved = await client.patch(
                f"/api/v1/grimoires/{moving_gid}",
                json={"athenaeum_id": target_aid},
                headers=_headers(me),
            )
            assert moved.status_code == 200, moved.text

            source_build = await _build(client, me, source_aid)
            await _publish(client, me, source_aid, str(source_build["id"]), "both")
            target_build = await _build(client, me, target_aid)
            await _publish(client, me, target_aid, str(target_build["id"]), "both")

            # The old site drops aliases; the target never gains them.
            assert (
                await client.get(f"/a/{source_public}/latest/{book_slug}/before.html")
            ).status_code == 404
            assert (
                await client.get(f"/a/{source_public}/latest/{book_slug}/after.html")
            ).status_code == 404
            assert (
                await client.get(f"/a/{target_public}/latest/{book_slug}/before.html")
            ).status_code == 404
            served = await client.get(
                f"/a/{target_public}/latest/{book_slug}/after.html"
            )
            assert served.status_code == 200
            assert "Hello paragraph" in served.text

    _run(run())
