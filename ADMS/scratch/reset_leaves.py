import sqlite3
import os

db_path = 'ADMS/db.sqlite3'
if not os.path.exists(db_path):
    # Fallback to current directory for testing or if relative path fails
    db_path = 'db.sqlite3'

try:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute('UPDATE accounts_employee SET leave_balance = 3')
    conn.commit()
    print(f"Success: Updated {cursor.rowcount} employees' annual leave to 3 days.")
    
    # Verify
    cursor.execute('SELECT id, leave_balance FROM accounts_employee')
    print("New balances:", cursor.fetchall())
    conn.close()
except Exception as e:
    print(f"Error: {e}")
