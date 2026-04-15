import sqlite3
import os

DB_PATH = r'd:\backup\5\CODE\ADMS\db.sqlite3'

def verify():
    if not os.path.exists(DB_PATH):
        print(f"File {DB_PATH} not found.")
        return
    
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT count(*) FROM accounts_leaverequest;")
        leaves = cursor.fetchone()[0]
        cursor.execute("SELECT count(*) FROM accounts_attendance;")
        attendance = cursor.fetchone()[0]
        cursor.execute("SELECT count(*) FROM accounts_employee;")
        employees = cursor.fetchone()[0]
        print(f"VERIFICATION SUCCESSFUL")
        print(f"  Employees: {employees}")
        print(f"  Leaves: {leaves}")
        print(f"  Attendance: {attendance}")
        conn.close()
    except Exception as e:
        print(f"Verification failed: {e}")

if __name__ == "__main__":
    verify()
