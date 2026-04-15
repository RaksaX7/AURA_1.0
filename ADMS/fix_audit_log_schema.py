import os
import django
import sys

# Set up Django environment
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.db import connection, transaction
from apps.admin_backend.models import AuditLog

def fix_schema():
    print("Starting AuditLog schema fix...")
    
    with connection.cursor() as cursor:
        try:
            # 1. Add the column if it doesn't exist
            print("Checking if 'name' column exists...")
            cursor.execute("PRAGMA table_info(admin_backend_auditlog)")
            columns = [col[1] for col in cursor.fetchall()]
            
            if 'name' not in columns:
                print("Adding 'name' column to admin_backend_auditlog...")
                cursor.execute("ALTER TABLE admin_backend_auditlog ADD COLUMN name varchar(255)")
                print("Column added successfully.")
            else:
                print("'name' column already exists.")
                
            # 2. Backfill data
            print("Backfilling 'name' data for existing records...")
            with transaction.atomic():
                logs = AuditLog.objects.filter(name__isnull=True).select_related('user')
                count = 0
                for log in logs:
                    if log.user:
                        log.name = log.user.get_full_name() or log.user.username
                        log.save(update_fields=['name'])
                        count += 1
                print(f"Propagated names to {count} records.")
                
        except Exception as e:
            print(f"Error during schema fix: {e}")
            sys.exit(1)

    print("Schema fix complete!")

if __name__ == "__main__":
    fix_schema()
