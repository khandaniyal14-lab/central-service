"""
Day 2: add multi-app columns on existing databases.
create_all() does not ALTER old tables, so we add columns if missing.
"""

from __future__ import annotations

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def _add_column_if_missing(engine: Engine, table: str, column: str, ddl_type: str) -> None:
    inspector = inspect(engine)
    if table not in inspector.get_table_names():
        return

    existing = {col["name"] for col in inspector.get_columns(table)}
    if column in existing:
        return

    dialect = engine.dialect.name
    # SQLite and PostgreSQL both accept this simple ADD COLUMN form
    sql = f"ALTER TABLE {table} ADD COLUMN {column} {ddl_type}"
    with engine.begin() as conn:
        conn.execute(text(sql))
    print(f"[migrate] Added {table}.{column} ({dialect})")


def migrate_day2_columns(engine: Engine) -> None:
    # Licenses: bind to app project + customer machine
    _add_column_if_missing(engine, "licenses", "project_id", "INTEGER")
    _add_column_if_missing(engine, "licenses", "machine_id", "VARCHAR(255)")

    # Subscriptions: same multi-app fields for later trial/lifetime flows
    _add_column_if_missing(engine, "subscriptions", "project_id", "INTEGER")
    _add_column_if_missing(engine, "subscriptions", "machine_id", "VARCHAR(255)")
