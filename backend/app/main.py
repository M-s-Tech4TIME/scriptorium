"""FastAPI application. Health/version only in M1 (no DB touch so they work pre-migrate)."""

from __future__ import annotations

from fastapi import FastAPI

from app.routers import athenaeums as athenaeums_router
from app.routers import auth as auth_router
from app.routers import backups as backups_router
from app.routers import builds as builds_router
from app.routers import categories as categories_router
from app.routers import documents as documents_router
from app.routers import grimoires as grimoires_router
from app.routers import highlight as highlight_router
from app.routers import media as media_router
from app.routers import nodes as nodes_router
from app.routers import publications as publications_router
from app.routers import site as site_router
from app.tls.middleware import HstsMiddleware

APP_VERSION = "0.0.0"


def create_app() -> FastAPI:
    app = FastAPI(title="Scriptorium", version=APP_VERSION)
    app.add_middleware(HstsMiddleware)
    app.include_router(auth_router.router)
    app.include_router(athenaeums_router.router)
    app.include_router(backups_router.router)
    app.include_router(builds_router.router)
    app.include_router(categories_router.router)
    app.include_router(grimoires_router.router)
    app.include_router(highlight_router.router)
    app.include_router(media_router.router)
    app.include_router(nodes_router.router)
    app.include_router(documents_router.router)
    app.include_router(publications_router.router)
    app.include_router(site_router.router)

    @app.get("/api/v1/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/v1/version")
    def version() -> dict[str, str]:
        return {"version": APP_VERSION}

    return app


app = create_app()
