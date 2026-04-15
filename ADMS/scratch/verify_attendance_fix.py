import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.admin_api.views import AttendanceAdminViewSet
from apps.accounts.models import User
import json

factory = APIRequestFactory()

print("Verifying Attendance API response format...")

request = factory.get('/admin_api/v1/attendance/')
admin_user = User.objects.filter(is_superuser=True).first()
force_authenticate(request, user=admin_user)

view = AttendanceAdminViewSet.as_view({'get': 'list'})
response = view(request)

if response.status_code == 200:
    results = response.data.get('results', [])
    if results:
        first = results[0]
        print("API Result Sample:")
        print(f"  employee_name: {first.get('employee_name')}")
        print(f"  employee_id:   {first.get('employee_id')}")
        print(f"  employee_dept: {first.get('employee_dept')}")
        
        if 'employee_name' in first and 'employee_dept' in first:
            print("\nSUCCESS: Both employee_name and employee_dept are present in the response.")
        else:
            print("\nFAILED: Missing required fields in response.")
    else:
        print("No results found in attendance.")
else:
    print(f"FAILED: API returned status code {response.status_code}")
