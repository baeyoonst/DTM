"""Production entry point: serve the built dashboard and its API at the same origin."""
from pathlib import Path

from fastapi.staticfiles import StaticFiles

from .main import app

# Hash routes (including edits and player profiles) all request the same index page.
# Register last so the existing API routes keep their methods and responses.
web_root = Path(__file__).resolve().parents[1] / 'dist'
app.mount('/', StaticFiles(directory=web_root, html=True), name='dashboard_site')
