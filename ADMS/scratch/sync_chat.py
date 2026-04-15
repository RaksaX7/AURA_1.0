import os
import django
import sys

# Setup Django environment
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if project_root not in sys.path:
    sys.path.append(project_root)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.chat.admin_broadcast_utils import sync_all_rooms  # type: ignore[import-untyped]

def main():
    print("Starting chat synchronization...")
    try:
        broadcast_count, dept_count = sync_all_rooms()
        print(f"Synchronization complete!")
        print(f" - Added {broadcast_count} participants to Global Announcements")
        print(f" - Added {dept_count} participants to Department rooms")
    except Exception as e:
        print(f"Error during synchronization: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
