"""
Run once to set up the database:
    python init_db.py

This will:
  1. Create all tables defined in app/models.py
  2. Apply the trigger functions in sql/triggers.sql
  3. Apply the reporting views in sql/views.sql
"""
import pathlib
from sqlalchemy import text

from app.database import engine, Base
from app import models  # noqa: F401  (import so models register on Base)

SQL_DIR = pathlib.Path(__file__).parent / "sql"


def run_sql_file(path: pathlib.Path):
    sql = path.read_text()
    with engine.begin() as conn:
        conn.execute(text(sql))


def main():
    print("Creating tables ...")
    Base.metadata.create_all(bind=engine)

    print("Applying triggers.sql ...")
    run_sql_file(SQL_DIR / "triggers.sql")

    print("Applying views.sql ...")
    run_sql_file(SQL_DIR / "views.sql")

    print("Database initialised successfully.")


if __name__ == "__main__":
    main()
