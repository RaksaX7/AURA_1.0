import os
import django
import sys
from django.core.management import call_command
from django.db import connection

# Set up Django environment
sys.path.append('D:\\backup\\Final_AURA_NTAVD_Source_Code\\CODE\\ADMS')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

def fix_db():
    print("Starting DB fix...")
    
    with connection.cursor() as cursor:
        # 1. Check admin_backend_auditlog for 'name' column
        cursor.execute("PRAGMA table_info(admin_backend_auditlog)")
        cols = [col[1] for col in cursor.fetchall()]
        if 'name' not in cols:
            print("Adding 'name' column to admin_backend_auditlog...")
            cursor.execute("ALTER TABLE admin_backend_auditlog ADD COLUMN name varchar(255);")
            print("Column 'name' added.")
        else:
            print("Column 'name' already exists in admin_backend_auditlog.")

        # 2. Check accounts_employee for the controversial columns
        cursor.execute("PRAGMA table_info(accounts_employee)")
        emp_cols = [col[1] for col in cursor.fetchall()]
        print(f"Employee columns: {emp_cols}")

    # 3. Fake apply 0018 if it's causing issues
    try:
        print("\nAttempting to fake apply accounts.0018...")
        call_command('migrate', 'accounts', '0018', '--fake')
        print("Faked accounts.0018 successfully.")
    except Exception as e:
        print(f"Error faking accounts.0018: {e}")

    # 4. Final migrate to catch anything else
    try:
        print("\nFinal migration run...")
        call_command('migrate')
        print("Final migration successful.")
    except Exception as e:
        print(f"Error in final migration: {e}")

if __name__ == "__main__":
    fix_db()
