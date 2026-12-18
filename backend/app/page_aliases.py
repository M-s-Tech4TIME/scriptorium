"""Page-level path history recording and resolution (decision 0041).

Aliases are automatic history only: path-changing node/grimoire edits
write ``page_aliases`` rows in the same transaction. There is no manual
create/delete API. Aliases target a node or a grimoire master document;
serving computes the target's current docname, so chains flatten to the
current path. Deletion cascades aliases through the foreign keys; no
page tombstones exist.
"""

from __future__ import annotations

import uuid

from sqlalchemy import delete, func, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Grimoire, Node, PageAlias
from app.serving.paths import (
    NodePathRow,
    all_node_docnames,
    book_master_docname,
)


async def lock_grimoire(
    session: AsyncSession, grimoire_id: uuid.UUID
) -> Grimoire | None:
    """Row-lock the grimoire for the transaction (serializes path edits)."""
    return await session.scalar(
        select(Grimoire)
        .where(Grimoire.id == grimoire_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )


async def grimoire_nodes(session: AsyncSession, grimoire_id: uuid.UUID) -> list[Node]:
    return list(
        await session.scalars(select(Node).where(Node.grimoire_id == grimoire_id))
    )


def docnames_for(book_slug: str, nodes: list[Node]) -> dict[uuid.UUID, str]:
    rows = [
        NodePathRow(id=node.id, parent_id=node.parent_id, slug=node.slug)
        for node in nodes
    ]
    return all_node_docnames(book_slug, rows)


async def _upsert_alias(
    session: AsyncSession,
    *,
    athenaeum_id: uuid.UUID,
    path: str,
    target_node_id: uuid.UUID | None = None,
    target_grimoire_id: uuid.UUID | None = None,
) -> None:
    stmt = (
        pg_insert(PageAlias)
        .values(
            id=uuid.uuid4(),
            athenaeum_id=athenaeum_id,
            path=path,
            target_node_id=target_node_id,
            target_grimoire_id=target_grimoire_id,
        )
        .on_conflict_do_update(
            constraint="uq_page_aliases_path",
            set_={
                "target_node_id": target_node_id,
                "target_grimoire_id": target_grimoire_id,
                "updated_at": func.now(),
            },
        )
    )
    await session.execute(stmt)


async def record_path_aliases(
    session: AsyncSession,
    *,
    athenaeum_id: uuid.UUID,
    grimoire_id: uuid.UUID,
    old_book_slug: str,
    new_book_slug: str,
    old_docnames: dict[uuid.UUID, str],
    new_docnames: dict[uuid.UUID, str],
    nodes: list[Node],
) -> int:
    """Upsert aliases for every path that changed in one edit."""
    recorded = 0
    for node in nodes:
        old_path = old_docnames.get(node.id)
        new_path = new_docnames.get(node.id)
        if old_path is not None and new_path is not None and old_path != new_path:
            await _upsert_alias(
                session,
                athenaeum_id=athenaeum_id,
                path=old_path,
                target_node_id=node.id,
            )
            recorded += 1
    old_master = book_master_docname(old_book_slug)
    new_master = book_master_docname(new_book_slug)
    if old_master != new_master:
        await _upsert_alias(
            session,
            athenaeum_id=athenaeum_id,
            path=old_master,
            target_grimoire_id=grimoire_id,
        )
        recorded += 1
    return recorded


async def drop_grimoire_aliases(
    session: AsyncSession, athenaeum_id: uuid.UUID, grimoire_id: uuid.UUID
) -> None:
    """A moved grimoire leaves no aliases on its old site."""
    node_ids = select(Node.id).where(Node.grimoire_id == grimoire_id)
    await session.execute(
        delete(PageAlias).where(
            PageAlias.athenaeum_id == athenaeum_id,
            or_(
                PageAlias.target_grimoire_id == grimoire_id,
                PageAlias.target_node_id.in_(node_ids),
            ),
        )
    )


async def resolve_alias_docname(
    session: AsyncSession,
    athenaeum_id: uuid.UUID,
    alias: PageAlias,
) -> str | None:
    """Return the alias target's current docname in this Athenaeum."""
    if alias.target_node_id is not None:
        node = await session.get(Node, alias.target_node_id)
        if node is None:
            return None
        grimoire = await session.get(Grimoire, node.grimoire_id)
        if grimoire is None or grimoire.athenaeum_id != athenaeum_id:
            return None
        nodes = await grimoire_nodes(session, grimoire.id)
        return docnames_for(grimoire.slug, nodes).get(node.id)
    if alias.target_grimoire_id is not None:
        grimoire = await session.get(Grimoire, alias.target_grimoire_id)
        if grimoire is None or grimoire.athenaeum_id != athenaeum_id:
            return None
        return book_master_docname(grimoire.slug)
    return None
