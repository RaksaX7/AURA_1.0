import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.db import connection
from django.core.management import call_command

def check_field():
    with connection.cursor() as cursor:
        cursor.execute("PRAGMA table_info(admin_backend_auditlog)")
        columns = [row[1] for row in cursor.fetchall()]
        print("Columns in admin_backend_auditlog:", columns)
        if 'name' in columns:
            print("SUCCESS: 'name' column exists.")
        else:
            print("FAILURE: 'name' column is MISSING.")
            print("Attempting to run migrate...")
            try:
                call_command('migrate', 'admin_backend')
                print("Migrate command executed.")
            except Exception as e:
                print(f"Error running migrate: {e}")

check_field()
