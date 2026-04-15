import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.accounts.models import Attendance
from django.db.models import Q

print("Starting Backfill for Attendance Work Hours...")

# Get all records with check-in and check-out but no work_hours or '-'
# We also include records with '-' because that was the previous default display
atts = Attendance.objects.filter(
    ~Q(check_in_time=None),
    ~Q(check_out_time=None)
).filter(
    Q(work_hours__isnull=True) | Q(work_hours='') | Q(work_hours='-')
)

count = atts.count()
print(f"Found {count} records to update.")

updated = 0
for att in atts:
    try:
        # Saving triggers the new auto-calculation logic in the model's save() method
        att.save()
        updated += 1
        if updated % 10 == 0:
            print(f"Processed {updated}/{count}...")
    except Exception as e:
        print(f"Error updating record {att.id}: {e}")

print(f"\nSUCCESS: Updated {updated} attendance records with calculated work hours.")
