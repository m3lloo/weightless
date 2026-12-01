"""Weightless Flask application factory."""

import logging

from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from .api import bp as api_bp
from .config import Config
from .errors import fail, register_error_handlers
from .store import build_store

limiter = Limiter(key_func=get_remote_address)


def create_app(config: type = Config) -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config.from_object(config)
    logging.basicConfig(level=logging.INFO)

    store = build_store(config)
    app.extensions["store"] = store
    app.logger.info("Storage backend: %s", store.name)
    if store.name == "memory" and config.ENV == "production":
        app.logger.warning("Production without Supabase credentials: data will not persist.")

    if config.CORS_ORIGINS:
        CORS(app, resources={r"/api/*": {"origins": config.CORS_ORIGINS}})
    limiter.init_app(app)
    limiter.limit("20 per minute", methods=["POST"])(api_bp)

    register_error_handlers(app)
    app.register_blueprint(api_bp)

    dist = config.FRONTEND_DIST

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def spa(path: str):
        if path.startswith("api/"):
            return fail("Not found.", 404)
        if not dist.exists():
            return fail("Frontend not built. Run `npm run build` in /frontend, or use the Vite dev server.", 404)
        if path and (dist / path).is_file():
            return send_from_directory(dist, path)
        return send_from_directory(dist, "index.html")

    return app
