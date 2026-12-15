import os
import secrets
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.routes import router
from .config import Settings
from .services.llm_client import invalid_response
from .services.market_intelligence_service import MarketQueryCache
from .utils.exceptions import AppError, InvalidOutput
from .utils.logging import logger


def create_app(settings: Settings | None = None, transport=None):
    settings = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        async with httpx.AsyncClient(transport=transport, follow_redirects=False) as http:
            app.state.http = http
            app.state.market_cache = MarketQueryCache(http)
            try:
                yield
            finally:
                await app.state.market_cache.close()

    app = FastAPI(title="HiringLens AI", version="1.0.0", lifespan=lifespan)
    app.state.settings = settings
    configured_secret = os.environ.get("ANALYSIS_SIGNING_KEY", "").strip()
    workers = os.environ.get("WEB_CONCURRENCY", "")
    if not configured_secret and workers.isdigit() and int(workers) > 1:
        raise RuntimeError("ANALYSIS_SIGNING_KEY is required when running multiple workers (WEB_CONCURRENCY > 1).")
    app.state.analysis_secret = configured_secret.encode() if configured_secret else secrets.token_bytes(32)
    app.add_middleware(CORSMiddleware, allow_origins=list(settings.cors), allow_methods=["GET", "POST"],
                       allow_headers=["Content-Type"])

    @app.exception_handler(AppError)
    async def app_error(_: Request, exc: AppError):
        return JSONResponse({"error": exc.detail()}, status_code=exc.status)

    @app.exception_handler(InvalidOutput)
    async def invalid_output(_: Request, __: InvalidOutput):
        return await app_error(_, invalid_response())

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_: Request, exc: RequestValidationError):
        error = AppError(422, "invalid_input", "Some fields are missing or contain invalid values.",
                         "Check the hiring request length (20–4,000 characters), field limits and budget range.")
        details = [{"field": ".".join(map(str, item["loc"][1:])), "code": item["type"]} for item in exc.errors()[:12]]
        return JSONResponse({"error": {**error.detail(), "fields": details}}, status_code=422)

    @app.exception_handler(Exception)
    async def unexpected(_: Request, exc: Exception):
        logger.error("Unexpected error type=%s", type(exc).__name__)
        return await app_error(_, AppError(500, "unexpected_error", "The backend could not complete this step.",
                                          "Retry the current step. If the issue persists, check the backend health endpoint."))

    @app.middleware("http")
    async def no_store(request: Request, call_next):
        try:
            response = await call_next(request)
        except Exception as exc:
            response = await unexpected(request, exc)
        if request.url.path.startswith("/api"):
            response.headers["Cache-Control"] = "no-store"
        return response

    app.include_router(router)
    return app


app = create_app()

