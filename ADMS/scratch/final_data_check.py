import requests
import json

# Since I just started the server on port 5327 in the background
# I'll try to hit the dashboard stats endpoint
# Note: This might require auth if the user session is active, 
# but I'll check if I can hit it or just check the count directly in DB for "Today"

def check_live_status():
    # As an alternative, let's just check the DB content for TODAY'S date
    from datetime import datetime
    import sqlite3
    
    DB_PATH = r'd:\backup\5\CODE\ADMS\db.sqlite3'
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get the latest date in the attendance table
    cursor.execute("SELECT MAX(date) FROM accounts_attendance")
    latest_date = cursor.fetchone()[0]
    
    print(f"Latest Date in Restoration: {latest_date}")
    
    cursor.execute("SELECT count(*) FROM accounts_attendance WHERE date=?", (latest_date,))
    present = cursor.fetchone()[0]
    
    print(f"Attendance on {latest_date}: {present}")
    
    cursor.execute("SELECT count(*) FROM accounts_leaverequest")
    leaves = cursor.fetchone()[0]
    print(f"Total Leaves: {leaves}")
    
    conn.close()

if __name__ == "__main__":
    check_live_status()
