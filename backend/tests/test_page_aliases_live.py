"""Page-level path aliases — API mutation regressions (decision 0041) — live PG18.

Path-changing owner edits record alias rows in the same transaction:
node slug renames, node re-parents (including the whole moved subtree),
grimoire slug renames (including the generated book master), and no-ops/
failed edits record nothing. Cross-Athenaeum moves drop old-site aliases
and create none on the target. Deletes cascade aliases (no tombstones),
and freed paths retarget an existing alias when a replacement moves.
"""

from __future__ import annotations

import asyncio
import uuid
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.models import PageAlias
from tests.conftest import LIVE_DB_URL, needs_db
from tests.test_document_api import (
    _client,
    _headers,
    _mk_grimoire,
    _mk_lib,
    _run,
    _seed_users,
)


async def _mk_node(
    client: httpx.AsyncClient,
    user: dict[str, Any],
    grimoire_id: str,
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
        f"/api/v1/grimoires/{grimoire_id}/nodes",
        json=payload,
        headers=_headers(user),
    )
    assert made.status_code == 201, made.text
    body: dict[str, Any] = made.json()
    return body


async def _list_aliases(athenaeum_id: str) -> dict[str, dict[str, str | None]]:
    engine = create_async_engine(LIVE_DB_URL)
    maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    try:
        async with maker() as session:
            rows = list(
                (
                    await session.scalars(
                        select(PageAlias)
                        .where(PageAlias.athenaeum_id == uuid.UUID(athenaeum_id))
                        .order_by(PageAlias.path)
                    )
                ).all()
            )
            return {
                row.path: {
                    "node": str(row.target_node_id)
                    if row.target_node_id is not None
                    else None,
                    "grimoire": str(row.target_grimoire_id)
                    if row.target_grimoire_id is not None
                    else None,
                }
                for row in rows
            }
    finally:
        await engine.dispose()


@needs_db
def test_tree_and_grimoire_path_changes_record_aliases() -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        async with _client() as client:
            aid = await _mk_lib(client, me, "aliasapi")
            book = f"book-{uuid.uuid4().hex[:8]}"
            g = await _mk_grimoire(client, me, aid, book, "Book")
            gid = str(g["id"])

            root = await _mk_node(
                client, me, gid, kind="chapter", slug="root", title="Root"
            )
            root_id = str(root["id"])
            leaf = await _mk_node(
                client,
                me,
                gid,
                kind="folio",
                slug="leaf",
                title="Leaf",
                parent_id=root_id,
            )
            leaf_id = str(leaf["id"])
            index_node = await _mk_node(
                client,
                me,
                gid,
                kind="folio",
                slug="index",
                title="Index",
                parent_id=root_id,
            )
            index_id = str(index_node["id"])
            assert await _list_aliases(aid) == {}

            # Leaf slug rename records the escaped leaf path.
            renamed = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{leaf_id}",
                json={"slug": "renamed-leaf"},
                headers=_headers(me),
            )
            assert renamed.status_code == 200, renamed.text
            assert await _list_aliases(aid) == {
                f"{book}/root/leaf": {"node": leaf_id, "grimoire": None},
            }

            # Title-only and same-slug edits are not path changes.
            title_only = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{leaf_id}",
                json={"title": "Leaf two"},
                headers=_headers(me),
            )
            assert title_only.status_code == 200, title_only.text
            same_slug = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{leaf_id}",
                json={"slug": "renamed-leaf"},
                headers=_headers(me),
            )
            assert same_slug.status_code == 200, same_slug.text
            assert set(await _list_aliases(aid)) == {f"{book}/root/leaf"}

            # A conflicting rename fails before recording anything.
            dup = await _mk_node(
                client,
                me,
                gid,
                slug="dup",
                title="Dup",
                parent_id=root_id,
            )
            dup_id = str(dup["id"])
            conflict = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{leaf_id}",
                json={"slug": "dup"},
                headers=_headers(me),
            )
            assert conflict.status_code == 409, conflict.text
            assert set(await _list_aliases(aid)) == {f"{book}/root/leaf"}

            # The `index` leaf mangles to `index-p` in its old path.
            renamed_index = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{index_id}",
                json={"slug": "home"},
                headers=_headers(me),
            )
            assert renamed_index.status_code == 200, renamed_index.text
            assert await _list_aliases(aid) == {
                f"{book}/root/index-p": {"node": index_id, "grimoire": None},
                f"{book}/root/leaf": {"node": leaf_id, "grimoire": None},
            }

            # Re-parenting a chapter records every moved node in the subtree.
            parent = await _mk_node(
                client, me, gid, kind="chapter", slug="parent", title="Parent"
            )
            parent_id = str(parent["id"])
            moved = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{root_id}",
                json={"parent_id": parent_id},
                headers=_headers(me),
            )
            assert moved.status_code == 200, moved.text
            expected_after_reparent = {
                f"{book}/root/index-p": {"node": index_id, "grimoire": None},
                f"{book}/root/leaf": {"node": leaf_id, "grimoire": None},
                f"{book}/root": {"node": root_id, "grimoire": None},
                f"{book}/root/renamed-leaf": {
                    "node": leaf_id,
                    "grimoire": None,
                },
                f"{book}/root/home": {"node": index_id, "grimoire": None},
                f"{book}/root/dup": {"node": dup_id, "grimoire": None},
            }
            assert await _list_aliases(aid) == expected_after_reparent

            # Re-parenting to the same parent is a no-op for path history.
            same_parent = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{root_id}",
                json={"parent_id": parent_id},
                headers=_headers(me),
            )
            assert same_parent.status_code == 200, same_parent.text
            assert await _list_aliases(aid) == expected_after_reparent

            # A grimoire slug rename moves every node path plus the master.
            new_book = f"tome-{uuid.uuid4().hex[:8]}"
            retitled = await client.patch(
                f"/api/v1/grimoires/{gid}",
                json={"slug": new_book},
                headers=_headers(me),
            )
            assert retitled.status_code == 200, retitled.text
            expected_after_book = dict(expected_after_reparent)
            expected_after_book.update(
                {
                    f"{book}/index": {"node": None, "grimoire": gid},
                    f"{book}/parent": {"node": parent_id, "grimoire": None},
                    f"{book}/parent/root": {"node": root_id, "grimoire": None},
                    f"{book}/parent/root/renamed-leaf": {
                        "node": leaf_id,
                        "grimoire": None,
                    },
                    f"{book}/parent/root/home": {
                        "node": index_id,
                        "grimoire": None,
                    },
                    f"{book}/parent/root/dup": {
                        "node": dup_id,
                        "grimoire": None,
                    },
                }
            )
            assert await _list_aliases(aid) == expected_after_book
            assert f"{new_book}/parent" not in expected_after_book

            # A grimoire title-only patch records nothing.
            patched = await client.patch(
                f"/api/v1/grimoires/{gid}",
                json={"title": "Book two"},
                headers=_headers(me),
            )
            assert patched.status_code == 200, patched.text
            assert await _list_aliases(aid) == expected_after_book

    _run(run())


@needs_db
def test_alias_upsert_retargets_freed_node_and_master_paths() -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        async with _client() as client:
            aid = await _mk_lib(client, me, "aliasreuse")
            base = f"g-{uuid.uuid4().hex[:8]}"
            first = await _mk_grimoire(client, me, aid, base, "First")
            gid = str(first["id"])
            node_a = await _mk_node(client, me, gid, slug="draft", title="A")
            a_id = str(node_a["id"])
            moved = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{a_id}",
                json={"slug": "moved"},
                headers=_headers(me),
            )
            assert moved.status_code == 200, moved.text
            assert (await _list_aliases(aid))[f"{base}/draft"] == {
                "node": a_id,
                "grimoire": None,
            }

            # Replacement page takes the freed path, then moves: the alias
            # retargets to the replacement rather than duplicating the path.
            node_b = await _mk_node(client, me, gid, slug="draft", title="B")
            b_id = str(node_b["id"])
            replacement = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{b_id}",
                json={"slug": "later"},
                headers=_headers(me),
            )
            assert replacement.status_code == 200, replacement.text
            aliases = await _list_aliases(aid)
            assert aliases[f"{base}/draft"] == {
                "node": b_id,
                "grimoire": None,
            }
            assert sum(1 for path in aliases if path == f"{base}/draft") == 1

            # Master alias upsert follows the same freed-path rule.
            renamed = await client.patch(
                f"/api/v1/grimoires/{gid}",
                json={"slug": f"{base}-two"},
                headers=_headers(me),
            )
            assert renamed.status_code == 200, renamed.text
            aliases = await _list_aliases(aid)
            assert aliases[f"{base}/index"] == {"node": None, "grimoire": gid}

            second = await _mk_grimoire(client, me, aid, base, "Replacement")
            second_id = str(second["id"])
            second_renamed = await client.patch(
                f"/api/v1/grimoires/{second_id}",
                json={"slug": f"{base}-three"},
                headers=_headers(me),
            )
            assert second_renamed.status_code == 200, second_renamed.text
            aliases = await _list_aliases(aid)
            assert aliases[f"{base}/index"] == {
                "node": None,
                "grimoire": second_id,
            }

    _run(run())


@needs_db
def test_cross_athenaeum_move_drops_old_aliases_and_creates_none_on_target() -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        async with _client() as client:
            source_aid = await _mk_lib(client, me, "movefrom")
            target_aid = await _mk_lib(client, me, "moveto")
            book = f"book-{uuid.uuid4().hex[:8]}"
            g = await _mk_grimoire(client, me, source_aid, book, "Moving")
            gid = str(g["id"])
            root = await _mk_node(
                client, me, gid, kind="chapter", slug="root", title="Root"
            )
            root_id = str(root["id"])
            folio = await _mk_node(
                client,
                me,
                gid,
                slug="page",
                title="Page",
                parent_id=root_id,
            )
            page_id = str(folio["id"])
            assert (
                await client.patch(
                    f"/api/v1/grimoires/{gid}/nodes/{page_id}",
                    json={"slug": "renamed"},
                    headers=_headers(me),
                )
            ).status_code == 200
            new_book = f"{book}-moved"
            assert (
                await client.patch(
                    f"/api/v1/grimoires/{gid}",
                    json={"slug": new_book},
                    headers=_headers(me),
                )
            ).status_code == 200

            # A sibling grimoire's aliases must survive the move untouched.
            other = await _mk_grimoire(
                client, me, source_aid, f"other-{uuid.uuid4().hex[:8]}", "Other"
            )
            other_gid = str(other["id"])
            other_book = str(other["slug"])
            other_node = await _mk_node(
                client, me, other_gid, slug="keep", title="Keep"
            )
            assert (
                await client.patch(
                    f"/api/v1/grimoires/{other_gid}/nodes/{other_node['id']}",
                    json={"slug": "kept"},
                    headers=_headers(me),
                )
            ).status_code == 200
            source_before = await _list_aliases(source_aid)
            assert f"{other_book}/keep" in source_before
            assert any(path.startswith(f"{book}/") for path in source_before)
            assert await _list_aliases(target_aid) == {}

            moved = await client.patch(
                f"/api/v1/grimoires/{gid}",
                json={"athenaeum_id": target_aid},
                headers=_headers(me),
            )
            assert moved.status_code == 200, moved.text
            assert moved.json()["athenaeum_id"] == target_aid

            source_after = await _list_aliases(source_aid)
            assert set(source_after) == {f"{other_book}/keep"}
            assert await _list_aliases(target_aid) == {}

    _run(run())


@needs_db
def test_node_and_grimoire_delete_cascade_aliases_without_tombstones() -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        async with _client() as client:
            aid = await _mk_lib(client, me, "aliascascade")
            book = f"book-{uuid.uuid4().hex[:8]}"
            g = await _mk_grimoire(client, me, aid, book, "Book")
            gid = str(g["id"])
            node = await _mk_node(client, me, gid, slug="gone", title="Gone")
            node_id = str(node["id"])
            rename = await client.patch(
                f"/api/v1/grimoires/{gid}/nodes/{node_id}",
                json={"slug": "away"},
                headers=_headers(me),
            )
            assert rename.status_code == 200, rename.text
            assert set(await _list_aliases(aid)) == {f"{book}/gone"}

            deleted = await client.delete(
                f"/api/v1/grimoires/{gid}/nodes/{node_id}",
                headers=_headers(me),
            )
            assert deleted.status_code == 204
            assert await _list_aliases(aid) == {}

            # The freed path has no tombstone and can be reused.
            reused = await _mk_node(client, me, gid, slug="gone", title="Gone 2")
            reused_id = str(reused["id"])
            assert (
                await client.patch(
                    f"/api/v1/grimoires/{gid}/nodes/{reused_id}",
                    json={"slug": "newer"},
                    headers=_headers(me),
                )
            ).status_code == 200
            renamed_book = f"{book}-two"
            assert (
                await client.patch(
                    f"/api/v1/grimoires/{gid}",
                    json={"slug": renamed_book},
                    headers=_headers(me),
                )
            ).status_code == 200
            aliases = await _list_aliases(aid)
            assert f"{book}/index" in aliases
            assert aliases[f"{book}/index"]["grimoire"] == gid

            # Deleting the grimoire removes both node-targeted and master aliases.
            assert (
                await client.delete(f"/api/v1/grimoires/{gid}", headers=_headers(me))
            ).status_code == 204
            assert await _list_aliases(aid) == {}

    _run(run())
