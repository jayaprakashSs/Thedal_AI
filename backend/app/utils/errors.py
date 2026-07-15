"""
errors.py — Centralised FastAPI exception handlers.

Register all handlers in main.py via `register_exception_handlers(app)`.
"""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from .logger import get_logger

logger = get_logger(__name__)


class AppException(Exception):
    """Base application exception with HTTP status code."""

    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


class NotFoundError(AppException):
    def __init__(self, detail: str = "Resource not found") -> None:
        super().__init__(404, detail)


class UnauthorizedError(AppException):
    def __init__(self, detail: str = "Not authenticated") -> None:
        super().__init__(401, detail)


class ForbiddenError(AppException):
    def __init__(self, detail: str = "Permission denied") -> None:
        super().__init__(403, detail)


class ConflictError(AppException):
    def __init__(self, detail: str = "Resource already exists") -> None:
        super().__init__(409, detail)


class ValidationError(AppException):
    def __init__(self, detail: str = "Validation failed") -> None:
        super().__init__(422, detail)


def register_exception_handlers(app: FastAPI) -> None:
    """Attach all global exception handlers to the FastAPI app."""

    @app.exception_handler(AppException)
    async def app_exception_handler(
        request: Request, exc: AppException
    ) -> JSONResponse:
        logger.warning(
            "Application error",
            extra={
                "status_code": exc.status_code,
                "detail": exc.detail,
                "path": request.url.path,
            },
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": exc.detail, "status_code": exc.status_code},
        )

    @app.exception_handler(ValueError)
    async def value_error_handler(
        request: Request, exc: ValueError
    ) -> JSONResponse:
        logger.warning(
            "ValueError", extra={"detail": str(exc), "path": request.url.path}
        )
        return JSONResponse(
            status_code=422,
            content={"error": str(exc), "status_code": 422},
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.error(
            "Unhandled exception",
            extra={"type": type(exc).__name__, "detail": str(exc), "path": request.url.path},
            exc_info=True,
        )
        return JSONResponse(
            status_code=500,
            content={"error": "An internal server error occurred.", "status_code": 500},
        )
