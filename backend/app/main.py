"""
FastAPI application entrypoint.

For Step 1 this is intentionally minimal: it creates the app, exposes a
root endpoint, and a /health endpoint that verifies we can actually reach
MySQL. Feature routers (auth, employees, ...) will be included here later.
"""

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api import analytics, auth, departments, employees, projects, tasks
from app.db.session import get_db

# Create the FastAPI application instance.
app = FastAPI(
    title="Employee Management & Analytics API",
    version="0.1.0",
    description="Backend for the Employee Management & Analytics System.",
)

# --- CORS ---
# The React dev server (Vite) runs on a DIFFERENT origin (port 5173) than this
# API (port 8000). Browsers block such cross-origin requests unless the server
# explicitly allows them. We whitelist the Vite dev origins here.
# (For production you'd lock this down to your real frontend domain.)
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],   # GET, POST, PUT, DELETE, OPTIONS, ...
    allow_headers=["*"],   # allow Authorization, Content-Type, ...
)

# --- Feature routers ---
app.include_router(auth.router)
app.include_router(departments.router)
app.include_router(employees.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(analytics.router)


@app.get("/", tags=["meta"])
def read_root() -> dict:
    """Simple liveness check: confirms the API process is up."""
    return {"message": "Employee Management API is running."}


@app.get("/health", tags=["meta"])
def health_check(db: Session = Depends(get_db)) -> dict:
    """Readiness check: confirms the API can talk to MySQL.

    Runs a trivial `SELECT 1`. If the DB is unreachable or misconfigured,
    this endpoint raises and returns a 500, which is exactly what we want
    for monitoring.
    """
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
