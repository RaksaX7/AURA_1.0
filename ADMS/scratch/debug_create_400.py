import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.admin_api.views import EmployeeAdminViewSet
from apps.accounts.models import Employee, User
import json

factory = APIRequestFactory()

print("Testing POST (Create) for new employee")

data = {
    "first_name": "New",
    "last_name": "", # Blank
    "employee_id": "EMP-NEW-999",
    "role": "USER",
    "department": "Engineering",
    "email": "", # Blank
    "username": "", # Blank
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
print("Response Data:", response.data)

if response.status_code == 201:
    # Cleanup
    Employee.objects.filter(employee_id="EMP-NEW-999").delete()
    User.objects.filter(username="EMP-NEW-999").delete()
    print("Cleanup successful.")
