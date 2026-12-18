"""Page-level path aliases — backup, restore, CLI move/verify (decision 0041).

Editorial and Full snapshots carry the additive ``page_aliases`` field
(and matching manifest count); restores remap node/grimoire target ids,
validate paths/targets/duplicates/XOR/counts, and old archives without
the field restore with an empty alias table. CLI export/restore preserves
aliases and ``verify`` rejects cross-Athenaeum alias targets.
"""

from __future__ import annotations

import asyncio
import copy
import hashlib
import io
import json
import os
import uuid
import zipfile
from collections.abc import Coroutine
from pathlib import Path
from typing import Any, cast

import httpx
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app import cli
from app.auth import create_token_pair
from app.main import app
from app.models import Athenaeum, Grimoire, Node, PageAlias, User
from tests.conftest import LIVE_DB_URL, app_teardown, needs_db

_SECRET = "m3-test-only-secret-not-a-real-credential"
_DOC = {
    "type": "doc",
    "content": [
        {
            "type": "paragraph",
            "content": [{"type": "text", "text": "Backup body"}],
        }
    ],
}


def _headers(user: dict[str, Any]) -> dict[str, str]:
    access, _r, _f, _j = create_token_pair(uuid.UUID(str(user["id"])), _SECRET)
    return {"Authorization": f"Bearer {access}"}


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
                email = f"pabk-{uuid.uuid4().hex[:12]}-{n}@example.test"
                row = User(email=email, pw_hash="x", display=f"Owner {n}")
                session.add(row)
                await session.commit()
                users.append({"id": str(row.id), "email": email})
    finally:
        await engine.dispose()
    return users


def _paths(tmp_path: Path) -> dict[str, str]:
    return {
        "SC_ARTIFACT_ROOT": str(tmp_path / "artifacts"),
        "SC_BUILD_ROOT": str(tmp_path / "builds"),
        "SC_MEDIA_ROOT": str(tmp_path / "media"),
        "SC_BACKUP_ROOT": str(tmp_path / "backups"),
        "SC_BUILD_DISPATCH": "inline",
        "SC_BACKUP_DISPATCH": "inline",
    }


async def _db(fn: Any) -> Any:
    engine = create_async_engine(LIVE_DB_URL)
    maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    try:
        async with maker() as session:
            return await fn(session)
    finally:
        await engine.dispose()


async def _mk_lib(
    client: httpx.AsyncClient, user: dict[str, Any], slug: str
) -> dict[str, Any]:
    made = await client.post(
        "/api/v1/athenaeums",
        json={"slug": f"{slug}-{uuid.uuid4().hex[:8]}", "title": "Backup"},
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


async def _export_editorial(
    client: httpx.AsyncClient, user: dict[str, Any], aid: str
) -> bytes:
    made = await client.post(
        f"/api/v1/athenaeums/{aid}/backups",
        json={"mode": "editorial", "format": "zip"},
        headers=_headers(user),
    )
    assert made.status_code == 200, made.text
    return made.content


async def _delete_site(
    client: httpx.AsyncClient,
    user: dict[str, Any],
    aid: str,
    gids: list[str],
) -> None:
    for gid in gids:
        deleted = await client.delete(
            f"/api/v1/grimoires/{gid}", headers=_headers(user)
        )
        assert deleted.status_code == 204, deleted.text
    deleted_site = await client.delete(
        f"/api/v1/athenaeums/{aid}", headers=_headers(user)
    )
    assert deleted_site.status_code == 204, deleted_site.text


def _archive_parts(
    archive: bytes,
) -> tuple[dict[str, Any], dict[str, Any], list[tuple[str, bytes]]]:
    with zipfile.ZipFile(io.BytesIO(archive)) as zf:
        manifest = cast(dict[str, Any], json.loads(zf.read("manifest.json")))
        data = cast(dict[str, Any], json.loads(zf.read("data.json")))
        other = [
            (info.filename, zf.read(info.filename))
            for info in zf.infolist()
            if info.filename not in ("manifest.json", "data.json")
        ]
    return manifest, data, other


def _rebuild_archive(
    manifest: dict[str, Any],
    data: dict[str, Any],
    other: list[tuple[str, bytes]],
) -> bytes:
    rebuilt = copy.deepcopy(manifest)
    data_bytes = (
        json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        + "\n"
    ).encode("utf-8")
    rebuilt["files"]["data.json"] = {
        "sha256": hashlib.sha256(data_bytes).hexdigest(),
        "bytes": len(data_bytes),
    }
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as zf:
        zf.writestr("data.json", data_bytes)
        zf.writestr("manifest.json", json.dumps(rebuilt))
        for name, content in other:
            zf.writestr(name, content)
    return out.getvalue()


async def _count_athenaeums(session: AsyncSession) -> int:
    rows = await session.scalars(select(Athenaeum.id))
    return len(list(rows))


async def _setup_renamed_site(
    client: httpx.AsyncClient, me: dict[str, Any]
) -> dict[str, Any]:
    lib = await _mk_lib(client, me, "pabk")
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
    renamed_node = await client.patch(
        f"/api/v1/grimoires/{gid}/nodes/{page['id']}",
        json={"slug": "renamed"},
        headers=_headers(me),
    )
    assert renamed_node.status_code == 200, renamed_node.text
    renamed_book = await client.patch(
        f"/api/v1/grimoires/{gid}",
        json={"slug": new_book},
        headers=_headers(me),
    )
    assert renamed_book.status_code == 200, renamed_book.text
    return {
        "aid": aid,
        "public": public,
        "gid": gid,
        "old_book": old_book,
        "new_book": new_book,
        "chapter_id": str(chapter["id"]),
        "page_id": str(page["id"]),
    }


@needs_db
def test_editorial_backup_restores_aliases_and_remaps_targets(
    tmp_path: Path,
) -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            site = await _setup_renamed_site(client, me)
            built = await _build(client, me, site["aid"])
            await _publish(client, me, site["aid"], str(built["id"]), "both")
            archive = await _export_editorial(client, me, site["aid"])

            manifest, data, _other = _archive_parts(archive)
            assert manifest["format"] == "scriptorium-backup@1"
            aliases = data["page_aliases"]
            alias_paths = {row["path"] for row in aliases}
            assert manifest["counts"]["page_aliases"] == len(aliases)
            assert len(aliases) >= 4
            assert any(row["target_node_id"] for row in aliases)
            assert any(row["target_grimoire_id"] for row in aliases)
            old_node_ids = {
                row["target_node_id"] for row in aliases if row["target_node_id"]
            }
            assert old_node_ids == {site["page_id"], site["chapter_id"]}
            exported_grimoire_id = next(
                row["target_grimoire_id"]
                for row in aliases
                if row["target_grimoire_id"]
            )

            await _delete_site(client, me, site["aid"], [site["gid"]])
            restored = await client.post(
                "/api/v1/backups/restore",
                content=archive,
                headers=_headers(me),
            )
            assert restored.status_code == 201, restored.text
            body = cast(dict[str, Any], restored.json())
            new_aid = str(body["athenaeum_id"])
            assert body["public_slug"] == site["public"]
            assert body["counts"]["page_aliases"] == len(aliases)

            async def inspect(session: AsyncSession) -> dict[str, Any]:
                rows = list(
                    (
                        await session.scalars(
                            select(PageAlias)
                            .where(PageAlias.athenaeum_id == uuid.UUID(new_aid))
                            .order_by(PageAlias.path)
                        )
                    ).all()
                )
                grimoire = await session.scalar(
                    select(Grimoire).where(Grimoire.athenaeum_id == uuid.UUID(new_aid))
                )
                assert grimoire is not None
                node_rows = list(
                    (
                        await session.scalars(
                            select(Node).where(Node.grimoire_id == grimoire.id)
                        )
                    ).all()
                )
                return {
                    "aliases": rows,
                    "grimoire": grimoire,
                    "nodes": {row.slug: row for row in node_rows},
                }

            state = await _db(inspect)
            restored_grimoire = state["grimoire"]
            assert restored_grimoire.slug == site["new_book"]
            assert str(restored_grimoire.id) != exported_grimoire_id
            restored_node = state["nodes"]["renamed"]
            assert str(restored_node.id) != site["page_id"]
            assert {row.path for row in state["aliases"]} == alias_paths
            for row in state["aliases"]:
                if row.target_grimoire_id is not None:
                    assert row.target_node_id is None
                    assert row.target_grimoire_id == restored_grimoire.id
                else:
                    assert row.target_node_id is not None
                    assert row.target_node_id in {
                        restored_node.id,
                        state["nodes"]["guide"].id,
                    }

            # Restored aliases serve against the restored artifact.
            served = await client.get(
                f"/a/{site['public']}/latest/{site['old_book']}/guide/page.html",
                headers=_headers(me),
            )
            assert served.status_code == 308, served.text
            assert served.headers["location"] == (
                f"/a/{site['public']}/latest/{site['new_book']}/guide/renamed.html"
            )
            master = await client.get(
                f"/a/{site['public']}/latest/{site['old_book']}/",
                headers=_headers(me),
            )
            assert master.status_code == 308, master.text
            assert master.headers["location"] == (
                f"/a/{site['public']}/latest/{site['new_book']}/index.html"
            )

            # Clean live aliases pass the read-only CLI verify checks.
            report = await cli._verify_database(
                LIVE_DB_URL,
                str(Path(__file__).resolve().parent.parent / "alembic.ini"),
            )
            assert not any(e.startswith("Page alias") for e in report.errors)

    _run(run())


@needs_db
def test_full_cli_move_preserves_aliases_and_verify_flags_bad_target(
    tmp_path: Path,
) -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            site = await _setup_renamed_site(client, me)
            built = await _build(client, me, site["aid"])
            await _publish(client, me, site["aid"], str(built["id"]), "both")

            archive = tmp_path / "full-move.zip"
            path, size, digest = await cli._backup_export(
                site["public"], "full", "zip", archive
            )
            assert path == archive
            assert size > 0 and len(digest) == 64
            raw = archive.read_bytes()
            manifest, data, _other = _archive_parts(raw)
            alias_count = len(data["page_aliases"])
            assert manifest["counts"]["page_aliases"] == alias_count
            alias_paths = {row["path"] for row in data["page_aliases"]}

            await _delete_site(client, me, site["aid"], [site["gid"]])
            restored = await cli._restore(archive, str(me["email"]), force=True)
            assert restored.public_slug == site["public"]
            assert restored.warnings == []
            assert restored.counts["page_aliases"] == alias_count

            async def inspect(session: AsyncSession) -> dict[str, Any]:
                rows = list(
                    (
                        await session.scalars(
                            select(PageAlias).where(
                                PageAlias.athenaeum_id == restored.athenaeum_id
                            )
                        )
                    ).all()
                )
                grimoire = await session.scalar(
                    select(Grimoire).where(
                        Grimoire.athenaeum_id == restored.athenaeum_id
                    )
                )
                assert grimoire is not None
                node = await session.scalar(
                    select(Node).where(
                        Node.grimoire_id == grimoire.id, Node.slug == "renamed"
                    )
                )
                assert node is not None
                return {
                    "paths": {row.path for row in rows},
                    "rows": rows,
                    "grimoire": grimoire,
                    "node": node,
                }

            state = await _db(inspect)
            assert state["paths"] == alias_paths
            assert any(row.target_node_id == state["node"].id for row in state["rows"])
            assert any(
                row.target_grimoire_id == state["grimoire"].id for row in state["rows"]
            )

            served = await client.get(
                f"/a/{site['public']}/latest/{site['new_book']}/guide/renamed.html",
                headers=_headers(me),
            )
            assert served.status_code == 200, served.text
            old = await client.get(
                f"/a/{site['public']}/latest/{site['old_book']}/guide/page.html",
                headers=_headers(me),
            )
            assert old.status_code == 308, old.text
            assert old.headers["location"] == (
                f"/a/{site['public']}/latest/{site['new_book']}/guide/renamed.html"
            )

            alembic_ini = str(Path(__file__).resolve().parent.parent / "alembic.ini")
            clean = await cli._verify_database(LIVE_DB_URL, alembic_ini)
            assert not any(e.startswith("Page alias") for e in clean.errors)

            # Raw-insert an alias whose target node lives in another Athenaeum.
            other = await _setup_renamed_site(client, me)
            other_gid = other["gid"]
            other_page = other["page_id"]

            async def add_bad(session: AsyncSession) -> None:
                grimoire = await session.get(Grimoire, uuid.UUID(other_gid))
                assert grimoire is not None
                node = await session.get(Node, uuid.UUID(other_page))
                assert node is not None
                session.add(
                    PageAlias(
                        athenaeum_id=restored.athenaeum_id,
                        path="bad/cross",
                        target_node_id=node.id,
                    )
                )
                await session.commit()

            await _db(add_bad)
            flagged = await cli._verify_database(LIVE_DB_URL, alembic_ini)
            assert any(
                "Page alias bad/cross" in error and "outside its Athenaeum" in error
                for error in flagged.errors
            ), flagged.errors

            async def remove_bad(session: AsyncSession) -> None:
                await session.execute(
                    delete(PageAlias).where(PageAlias.path == "bad/cross")
                )
                await session.commit()

            await _db(remove_bad)

    _run(run())


@needs_db
def test_restore_validates_page_aliases_and_legacy_archives(tmp_path: Path) -> None:
    users = asyncio.run(_seed_users(1))
    me = users[0]

    async def run() -> None:
        os.environ.update(_paths(tmp_path))
        async with _client() as client:
            site = await _setup_renamed_site(client, me)
            archive = await _export_editorial(client, me, site["aid"])

            base_manifest, base_data, base_other = _archive_parts(archive)
            original_paths = [row["path"] for row in base_data["page_aliases"]]
            assert len(original_paths) >= 4

            def mutate_bad_path(manifest: dict[str, Any], data: dict[str, Any]) -> None:
                data["page_aliases"][0]["path"] = "Bad/Path"

            def mutate_duplicate(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                data["page_aliases"][1]["path"] = data["page_aliases"][0]["path"]

            def mutate_unknown_node(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                row = next(row for row in data["page_aliases"] if row["target_node_id"])
                row["target_node_id"] = str(uuid.uuid4())
                row["target_grimoire_id"] = None

            def mutate_unknown_grimoire(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                row = next(
                    row for row in data["page_aliases"] if row["target_grimoire_id"]
                )
                row["target_grimoire_id"] = str(uuid.uuid4())
                row["target_node_id"] = None

            def mutate_both_targets(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                row = data["page_aliases"][0]
                row["target_node_id"] = str(uuid.uuid4())
                row["target_grimoire_id"] = str(uuid.uuid4())

            def mutate_no_target(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                row = data["page_aliases"][0]
                row["target_node_id"] = None
                row["target_grimoire_id"] = None

            def mutate_count(manifest: dict[str, Any], data: dict[str, Any]) -> None:
                manifest["counts"]["page_aliases"] = len(data["page_aliases"]) + 1

            def mutate_missing_count(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                del manifest["counts"]["page_aliases"]

            def mutate_missing_data(
                manifest: dict[str, Any], data: dict[str, Any]
            ) -> None:
                del data["page_aliases"]

            cases = [
                (mutate_bad_path, "not a valid page path"),
                (mutate_duplicate, "duplicate path"),
                (mutate_unknown_node, "unknown node"),
                (mutate_unknown_grimoire, "unknown grimoire"),
                (mutate_both_targets, "exactly one node or grimoire"),
                (mutate_no_target, "exactly one node or grimoire"),
                (mutate_count, "counts do not match its rows"),
                (mutate_missing_count, "counts do not match its rows"),
                (mutate_missing_data, "counts do not match its rows"),
            ]

            before = await _db(_count_athenaeums)
            for mutate, expected in cases:
                manifest = copy.deepcopy(base_manifest)
                data = copy.deepcopy(base_data)
                mutate(manifest, data)
                tampered = _rebuild_archive(manifest, data, base_other)
                rejected = await client.post(
                    "/api/v1/backups/restore",
                    content=tampered,
                    headers=_headers(me),
                )
                assert rejected.status_code == 422, rejected.text
                assert expected in rejected.json()["detail"], rejected.text
                assert await _db(_count_athenaeums) == before

            # An older archive without the optional field restores empty.
            legacy_manifest = copy.deepcopy(base_manifest)
            legacy_data = copy.deepcopy(base_data)
            del legacy_data["page_aliases"]
            del legacy_manifest["counts"]["page_aliases"]
            legacy = _rebuild_archive(legacy_manifest, legacy_data, base_other)
            restored = await client.post(
                "/api/v1/backups/restore",
                content=legacy,
                headers=_headers(me),
            )
            assert restored.status_code == 201, restored.text
            body = cast(dict[str, Any], restored.json())
            assert "page_aliases" not in body["counts"]
            new_aid = uuid.UUID(str(body["athenaeum_id"]))

            async def alias_count(session: AsyncSession) -> int:
                rows = await session.scalars(
                    select(PageAlias.id).where(PageAlias.athenaeum_id == new_aid)
                )
                return len(list(rows))

            assert await _db(alias_count) == 0
            assert await _db(_count_athenaeums) == before + 1

    _run(run())
