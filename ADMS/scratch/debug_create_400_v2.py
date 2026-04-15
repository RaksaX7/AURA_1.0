import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.admin_api.views import EmployeeAdminViewSet
from apps.accounts.models import Employee, User
import json
import uuid

factory = APIRequestFactory()

unique_id = str(uuid.uuid4())[:8]
emp_id = f"EMP-{unique_id}"

print(f"Testing POST (Create) for new employee with ID: {emp_id}")

data = {
    "first_name": "New",
    "last_name": "", 
    "employee_id": emp_id,
    "role": "USER",
    "department": "Engineering",
    "email": "", 
    "username": "", 
    "is_active": True,
    "gender": "Male",
    "marital_status": "Single"
}

request = factory.post('/admin_api/v1/employees/', data=data, format='json')
admin_user = User.objects.filter(is_superuser=True).first()
force_authenticate(request, user=admin_user)

view = EmployeeAdminViewSet.as_view({'post': 'create'})
response = view(request)

print("Status Code:", response.status_code)
if response.status_code == 201:
    print("SUCCESS: Employee created!")
    # Cleanup
    Employee.objects.filter(employee_id=emp_id).delete()
    User.objects.filter(username=emp_id).delete() # Default fallback username
    print("Cleanup successful.")
else:
    print("FAILED:", response.data)
