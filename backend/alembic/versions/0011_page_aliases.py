"""Page-level path aliases (decision 0041).

Revision ID: 0011pagealiases
Revises: 0010backup

Adds automatic per-Athenaeum page-path history. A row maps an old docname
(``{book_slug}/.../{leaf}`` or the generated ``{book_slug}/index`` master)
to a target node or grimoire; deletion cascades, and no manual alias
management exists. Existing data is untouched (no backfill is possible
from current paths).
"""

from __future__ import annotations

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0011pagealiases"
down_revision = "0010backup"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "page_aliases",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("athenaeum_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("path", sa.Text(), nullable=False),
        sa.Column("target_node_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("target_grimoire_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "path ~ '^[a-z0-9-]+(/[a-z0-9-]+)+$'",
            name="ck_page_aliases_path",
        ),
        sa.CheckConstraint(
            "(target_node_id IS NULL) <> (target_grimoire_id IS NULL)",
            name="ck_page_aliases_target",
        ),
        sa.ForeignKeyConstraint(
            ["athenaeum_id"],
            ["athenaeums.id"],
            name="fk_page_aliases_athenaeum_id",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["target_node_id"],
            ["nodes.id"],
            name="fk_page_aliases_target_node_id",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["target_grimoire_id"],
            ["grimoires.id"],
            name="fk_page_aliases_target_grimoire_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_page_aliases"),
        sa.UniqueConstraint(
            "athenaeum_id", "path", name="uq_page_aliases_path"
        ),
    )
    op.create_index("ix_page_aliases_athenaeum_id", "page_aliases", ["athenaeum_id"])
    op.create_index(
        "ix_page_aliases_target_node_id", "page_aliases", ["target_node_id"]
    )
    op.create_index(
        "ix_page_aliases_target_grimoire_id",
        "page_aliases",
        ["target_grimoire_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_page_aliases_target_grimoire_id", table_name="page_aliases"
    )
    op.drop_index("ix_page_aliases_target_node_id", table_name="page_aliases")
    op.drop_index("ix_page_aliases_athenaeum_id", table_name="page_aliases")
    op.drop_table("page_aliases")
