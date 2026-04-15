import sqlite3
import os

DB_PATH = r'D:\backup\5\CODE\.cocoindex_code\target_sqlite.db'

def check_db():
    if not os.path.exists(DB_PATH):
        print(f"File {DB_PATH} not found.")
        return
    
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = cursor.fetchall()
        print(f"Tables in {DB_PATH}:")
        for t in tables:
            print(f"  {t[0]}")
        conn.close()
    except Exception as e:
        print(f"Error reading DB: {e}")

if __name__ == "__main__":
    check_db()
