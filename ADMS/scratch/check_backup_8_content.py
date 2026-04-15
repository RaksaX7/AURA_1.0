import sqlite3
import os

PATHS = [
    r'D:\backup\8\CODE\ADMS\db.sqlite3',
    r'D:\backup\8\CODE\ADMS\ADMS\db.sqlite3'
]

def check_dbs():
    for path in PATHS:
        if not os.path.exists(path):
            print(f"File {path} not found.")
            continue
        
        try:
            conn = sqlite3.connect(path)
            cursor = conn.cursor()
            cursor.execute("SELECT count(*) FROM accounts_leaverequest;")
            leaves = cursor.fetchone()[0]
            cursor.execute("SELECT count(*) FROM accounts_attendance;")
            attendance = cursor.fetchone()[0]
            print(f"DB: {path}")
            print(f"  Leaves: {leaves}")
            print(f"  Attendance: {attendance}")
            conn.close()
        except sqlite3.OperationalError as e:
            print(f"Error reading {path}: {e}")
        except Exception as e:
            print(f"Unexpected error for {path}: {e}")

if __name__ == "__main__":
    check_dbs()
