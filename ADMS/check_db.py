import os
import django
import sys

# Set up Django environment
sys.path.append('D:\\backup\\Final_AURA_NTAVD_Source_Code\\CODE\\ADMS')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.db import connection

def check_columns():
    with connection.cursor() as cursor:
        cursor.execute("PRAGMA table_info(accounts_employee)")
        columns = cursor.fetchall()
        for col in columns:
            print(f"ID: {col[0]}, Name: {col[1]}, Type: {col[2]}")

if __name__ == "__main__":
    check_columns()
