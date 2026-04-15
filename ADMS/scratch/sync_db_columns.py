import sqlite3
import os

db_path = 'db.sqlite3'
if not os.path.exists(db_path):
    print(f"Error: {db_path} not found")
else:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check current columns
    cursor.execute("PRAGMA table_info(accounts_employee)")
    columns = [col[1] for col in cursor.fetchall()]
    print(f"Current columns in accounts_employee: {columns}")
    
    missing_cols = [
        ('gender', 'varchar(10)'),
        ('marital_status', 'varchar(20)'),
        ('maternity_leave_balance', 'integer DEFAULT 90 NOT NULL')
    ]
    
    for col_name, col_def in missing_cols:
        if col_name not in columns:
            print(f"Adding missing column: {col_name}")
            try:
                # Some versions of SQLite handle DEFAULT nicely, let's be safe.
                # First add the column
                cursor.execute(f"ALTER TABLE accounts_employee ADD COLUMN {col_name} {col_def}")
                print(f"Successfully added {col_name}")
            except Exception as e:
                print(f"Error adding {col_name}: {e}")
        else:
            print(f"Column {col_name} already exists.")
            
    conn.commit()
    conn.close()
    print("Database sync complete.")
