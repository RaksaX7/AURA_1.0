import sqlite3
import os

db_path = 'db.sqlite3'
if not os.path.exists(db_path):
    print(f"Error: {db_path} not found")
else:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check Employee table
    print("Columns in accounts_employee:")
    try:
        cursor.execute("PRAGMA table_info(accounts_employee)")
        columns = cursor.fetchall()
        for col in columns:
            print(f" - {col[1]}")
    except Exception as e:
        print(f"Error checking accounts_employee: {e}")
        
    conn.close()
