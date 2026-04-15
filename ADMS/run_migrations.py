import os
import django
import sys
from django.core.management import call_command

# Set up Django environment
sys.path.append('D:\\backup\\Final_AURA_NTAVD_Source_Code\\CODE\\ADMS')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

def run_migrations():
    print("Starting migrations...")
    try:
        print("\n--- Makemigrations admin_backend ---")
        call_command('makemigrations', 'admin_backend')
        
        print("\n--- Makemigrations accounts ---")
        call_command('makemigrations', 'accounts')
        
        print("\n--- Migrate ---")
        call_command('migrate')
        
        print("\nMigrations completed successfully.")
    except Exception as e:
        print(f"\nError running migrations: {e}")

if __name__ == "__main__":
    run_migrations()
