import subprocess
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse

from app import models, auth
from app.config import settings

router = APIRouter(prefix="/api/backup", tags=["backup"])

BACKUP_DIR = Path(__file__).resolve().parent.parent.parent / "backups"
BACKUP_DIR.mkdir(exist_ok=True)


def _pg_conn_parts():
    # postgresql+psycopg2://user:pass@host:port/dbname
    parsed = urlparse(settings.DATABASE_URL.replace("+psycopg2", ""))
    return {
        "user": parsed.username, "password": parsed.password,
        "host": parsed.hostname, "port": str(parsed.port or 5432),
        "dbname": parsed.path.lstrip("/"),
    }


@router.post("/create")
def create_backup(current: models.User = Depends(auth.require_admin)):
    """
    Requires the PostgreSQL client tools (pg_dump) to be installed and on PATH.
    Produces a timestamped .sql dump in the backend/backups folder.
    """
    conn = _pg_conn_parts()
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    out_file = BACKUP_DIR / f"backup_{timestamp}.sql"

    env_cmd = ["pg_dump", "-h", conn["host"], "-p", conn["port"], "-U", conn["user"],
               "-d", conn["dbname"], "-F", "p", "-f", str(out_file)]
    try:
        import os
        env = os.environ.copy()
        if conn["password"]:
            env["PGPASSWORD"] = conn["password"]
        subprocess.run(env_cmd, check=True, env=env, capture_output=True, text=True)
    except FileNotFoundError:
        raise HTTPException(
            status_code=500,
            detail="pg_dump was not found on this machine. Install the PostgreSQL "
                   "client tools and ensure pg_dump is on your PATH.",
        )
    except subprocess.CalledProcessError as e:
        raise HTTPException(status_code=500, detail=f"pg_dump failed: {e.stderr}")

    return {"detail": "Backup created", "filename": out_file.name}


@router.get("/list")
def list_backups(current: models.User = Depends(auth.require_admin)):
    files = sorted(BACKUP_DIR.glob("*.sql"), key=lambda p: p.stat().st_mtime, reverse=True)
    return [{"filename": f.name, "size_bytes": f.stat().st_size} for f in files]


@router.get("/download/{filename}")
def download_backup(filename: str, current: models.User = Depends(auth.require_admin)):
    path = BACKUP_DIR / filename
    if not path.exists() or path.parent != BACKUP_DIR:
        raise HTTPException(status_code=404, detail="Backup file not found")
    return FileResponse(path, filename=filename, media_type="application/sql")


@router.post("/restore")
def restore_backup(file: UploadFile = File(...), current: models.User = Depends(auth.require_admin)):
    """
    Requires psql on PATH. Restores the uploaded .sql dump into the current database.
    WARNING: this will apply the contents of the dump on top of the existing database.
    """
    conn = _pg_conn_parts()
    tmp_path = BACKUP_DIR / f"restore_upload_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.sql"
    with open(tmp_path, "wb") as f:
        f.write(file.file.read())

    cmd = ["psql", "-h", conn["host"], "-p", conn["port"], "-U", conn["user"],
           "-d", conn["dbname"], "-f", str(tmp_path)]
    try:
        import os
        env = os.environ.copy()
        if conn["password"]:
            env["PGPASSWORD"] = conn["password"]
        subprocess.run(cmd, check=True, env=env, capture_output=True, text=True)
    except FileNotFoundError:
        raise HTTPException(
            status_code=500,
            detail="psql was not found on this machine. Install the PostgreSQL "
                   "client tools and ensure psql is on your PATH.",
        )
    except subprocess.CalledProcessError as e:
        raise HTTPException(status_code=500, detail=f"Restore failed: {e.stderr}")

    return {"detail": "Database restored successfully"}
