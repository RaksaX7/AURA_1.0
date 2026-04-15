import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.admin_api.views import AttendanceAdminViewSet
from apps.accounts.models import User, Attendance, Employee
from datetime import date, time
import json

factory = APIRequestFactory()

print("Verifying Auto-Calculation of Work Hours...")

# Create or Get a test attendance
emp = Employee.objects.first()
today = date.today()

# Ensure we have a fresh record
Attendance.objects.filter(employee=emp, date=today).delete()
att = Attendance.objects.create(
    employee=emp, 
    date=today, 
    check_in_time=time(9, 0),    # 9:00 AM
    check_out_time=time(17, 30), # 5:30 PM
    status='PRESENT'
)

print(f"Created attendance for {emp.employee_id} on {today}")
print(f"Calculated work_hours in DB: {att.work_hours}")

# Verify via API
request = factory.get('/admin_api/v1/attendance/')
admin_user = User.objects.filter(is_superuser=True).first()
force_authenticate(request, user=admin_user)

view = AttendanceAdminViewSet.as_view({'get': 'list'})
response = view(request)

if response.status_code == 200:
    results = response.data.get('results', [])
    # Find our record in results
    record = next((r for r in results if r['id'] == att.id), None)
    if record:
        print("\nAPI Response Sample:")
        print(f"  work_hours: {record.get('work_hours')}")
        
        if record.get('work_hours') == "8h 30m":
            print("\nSUCCESS: Work hours correctly calculated and returned by API.")
        else:
            print(f"\nFAILED: Expected '8h 30m', got '{record.get('work_hours')}'")
    else:
        print("\nFAILED: Test record not found in API results.")
else:
    print(f"\nFAILED: API returned status code {response.status_code}")

# Cleanup
att.delete()
print("\nTest data cleaned up.")
