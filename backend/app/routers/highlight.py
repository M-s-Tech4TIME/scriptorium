"""Live code-block highlighting endpoint (0049).

Authenticated POST returning inert JSON token segments for the editor's
ProseMirror decorations. The published site is fully static and never
calls this route; no database is touched.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.auth import get_current_user_id
from app.conversion.languages import LanguageError
from app.highlighting import HighlightError, highlight_segments

router = APIRouter(prefix="/api/v1", tags=["highlight"])


class HighlightIn(BaseModel):
    language: str
    code: str


@router.post("/highlight")
def highlight(
    body: HighlightIn,
    _user_id: Annotated[uuid.UUID, Depends(get_current_user_id)],
) -> dict[str, object]:
    try:
        tokens = highlight_segments(body.language, body.code)
    except (LanguageError, HighlightError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    return {"language": body.language, "tokens": tokens}
