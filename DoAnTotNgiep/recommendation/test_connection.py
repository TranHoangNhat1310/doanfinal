"""
test_connection.py
Run this script to verify DB connection before starting Flask.
  python test_connection.py
"""
import os
import sys
from dotenv import load_dotenv

load_dotenv()

DB_SERVER   = os.getenv("DB_SERVER",   "localhost")
DB_PORT     = os.getenv("DB_PORT",     "1433")
DB_NAME     = os.getenv("DB_NAME",     "final")
DB_USER     = os.getenv("DB_USER",     "admin")
DB_PASSWORD = os.getenv("DB_PASSWORD", "123456")

print(f"Connecting to: {DB_SERVER}:{DB_PORT}/{DB_NAME} (user={DB_USER})")

try:
    from sqlalchemy import create_engine, text

    conn_str = (
        f"mssql+pyodbc://{DB_USER}:{DB_PASSWORD}@{DB_SERVER}:{DB_PORT}/{DB_NAME}"
        "?driver=ODBC+Driver+18+for+SQL+Server&TrustServerCertificate=yes"
    )
    engine = create_engine(conn_str)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT COUNT(*) FROM product_detail WHERE deleted = 0"))
        count = result.scalar()
    print(f"[OK] Connected! ProductDetail count: {count}")
except Exception as e:
    print(f"[ERROR] Connection failed: {e}")
    sys.exit(1)

