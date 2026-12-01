"""Entry point.

Development:  python wsgi.py            (from backend/)
Production:   gunicorn wsgi:app         (from backend/)
Vercel:       backend.wsgi:app          (see pyproject.toml)
"""

import sys
from pathlib import Path

# Make `app` importable no matter which directory the server starts from.
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app import create_app  # noqa: E402

app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=app.config["ENV"] != "production")
