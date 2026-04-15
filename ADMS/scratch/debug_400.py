import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.admin_api.views import EmployeeAdminViewSet
from apps.accounts.models import Employee, User
import json

factory = APIRequestFactory()
# Mock the data sent from frontend
# If it's a PATCH to /employees/10/
emp_id = 10 # or another valid ID
try:
    employee = Employee.objects.get(id=emp_id)
except Employee.DoesNotExist:
    # Use any employee
    employee = Employee.objects.first()
    if not employee:
        print("No employees found.")
        sys.exit(1)
    emp_id = employee.id

print(f"Testing PATCH for employee {emp_id} (Username: {employee.user.username})")

data = {
    "first_name": employee.user.first_name,
    "last_name": employee.user.last_name,
    "employee_id": employee.employee_id,
    "role": employee.role,
    "department": employee.department,
    "email": employee.user.email,
    "username": employee.user.username,
    "is_active": employee.is_active,
    "gender": "Male",
    "marital_status": "Single"
}

request = factory.patch(f'/admin_api/v1/employees/{emp_id}/', data=data, format='json')
admin_user = User.objects.filter(is_superuser=True).first()
force_authenticate(request, user=admin_user)

view = EmployeeAdminViewSet.as_view({'patch': 'partial_update'})
response = view(request, pk=emp_id)

print("Status Code:", response.status_code)
print("Response Data:", response.data)
