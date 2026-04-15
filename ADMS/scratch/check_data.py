import os
import django
import sys
from django.utils import timezone

# Setup Django
BASE_DIR = 'd:\\backup\\5\\CODE\\ADMS'
sys.path.append(BASE_DIR)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.accounts.models import Employee, Attendance, LeaveRequest

def check_data():
    print("--- Employees ---")
    for e in Employee.objects.all():
        print(f"ID: {e.id}, Name: {e.user.username}, Dept: {e.department}")

    print("\n--- Recent Leave Requests ---")
    for l in LeaveRequest.objects.all().order_by('-created_at')[:10]:
        print(f"ID: {l.id}, User: {l.employee.user.username}, Start: {l.start_date}, End: {l.end_date}, Status: {l.status}")

    print("\n--- Recent Attendance ---")
    for a in Attendance.objects.all().order_by('-date')[:10]:
        print(f"ID: {a.id}, User: {a.employee.user.username}, Date: {a.date}, Status: {a.status}, In: {a.check_in_time}, Out: {a.check_out_time}")

if __name__ == "__main__":
    check_data()
