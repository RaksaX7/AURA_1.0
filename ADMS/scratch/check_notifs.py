import sqlite3
import os

db_path = 'd:\\backup\\5\\CODE\\ADMS\\db.sqlite3'

def run_query(query, params=()):
    with sqlite3.connect(db_path) as conn:
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()
        cur.execute(query, params)
        return [dict(row) for row in cur.fetchall()]

print("--- System Settings ---")
settings = run_query("SELECT key, value FROM admin_backend_systemsetting WHERE key = 'notif_leave'")
print(settings)

print("\n--- Employee Counts by Role ---")
roles = run_query("SELECT role, COUNT(*) as count FROM accounts_employee GROUP BY role")
for r in roles:
    print(f"{r['role']}: {r['count']}")

print("\n--- Managers by Department ---")
managers = run_query("SELECT department, COUNT(*) as count FROM accounts_employee WHERE role = 'MANAGER' GROUP BY department")
for m in managers:
    print(f"{m['department']}: {m['count']}")

print("\n--- Recent Notifications ---")
notifs = run_query("SELECT recipient_id, message, notif_type, created_at FROM accounts_notification ORDER BY created_at DESC LIMIT 5")
for n in notifs:
    print(n)
