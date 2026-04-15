import os
import django
import sys

# Set up Django environment
sys.path.append('D:\\backup\\Final_AURA_NTAVD_Source_Code\\CODE\\ADMS')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.db import connection

def check_tables():
    with connection.cursor() as cursor:
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [t[0] for t in cursor.fetchall()]
        print(f"Tables: {tables}")
        
        for table in tables:
            if 'setting' in table.lower() or 'system' in table.lower():
                cursor.execute(f"PRAGMA table_info({table})")
                cols = cursor.fetchall()
                print(f"\nTable: {table}")
                for col in cols:
                    print(f"  Col: {col[1]}")
                
                try:
                    cursor.execute(f"SELECT COUNT(*) FROM {table}")
                    count = cursor.fetchone()[0]
                    print(f"  Count: {count}")
                except Exception as e:
                    print(f"  Error counting: {e}")

if __name__ == "__main__":
    check_tables()
