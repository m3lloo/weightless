"""JSON error handling and response helpers."""

from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException


def ok(data: dict | None = None, status: int = 200):
    return jsonify({"success": True, **(data or {})}), status


def fail(message: str, status: int = 400):
    return jsonify({"success": False, "error": message}), status


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(HTTPException)
    def http_error(err: HTTPException):
        return fail(err.description or err.name, err.code or 500)

    @app.errorhandler(Exception)
    def unhandled(err: Exception):
        app.logger.exception("Unhandled error: %s", err)
        return fail("Something went wrong on our side.", 500)
