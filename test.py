from sqlalchemy import create_engine

DB_URL = "postgresql+psycopg2://postgres.cvoaqkusjnvojwawhriv:Root%401234khan@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"

try:
    engine = create_engine(DB_URL)
    conn = engine.connect()
    print("✅ Connection successful!")
    conn.close()
except Exception as e:
    print("❌ Connection failed:")
    print(e)