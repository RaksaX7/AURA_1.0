import os
import django
import json
import sys

# Setup Django environment
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if base_dir not in sys.path:
    sys.path.insert(0, base_dir)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.api.serializers import EmployeeSerializer  # type: ignore[import-untyped]
from apps.accounts.models import Employee  # type: ignore[import-untyped]
from django.contrib.auth.models import User

# Get an employee
emp = Employee.objects.first()
if not emp:
    print("No employees found")
    exit()

print(f"Testing update for employee {emp.id}")

data = {
    "first_name": "UpdatedName",
    "gender": "Female",
    "department": "Engineering"
}

# The frontend payload might be nested or flat. 
# DRF normally nests them if using source='user.xxx'.
# Let's test both flat and nested to be sure our update method is robust.

print("\n--- Testing Partial Update (Flat) ---")
serializer = EmployeeSerializer(instance=emp, data=data, partial=True)
if serializer.is_valid():
    print("Data is valid")
    try:
        updated_emp = serializer.save()
        print("Update successful")
        print(f"New first name: {updated_emp.user.first_name}")
        print(f"Address with meta: {updated_emp.address}")
    except Exception as e:
        print(f"Update failed: {e}")
        import traceback
        traceback.print_exc()
else:
    print(f"Data invalid: {serializer.errors}")

print("\n--- Testing Partial Update (Nested) ---")
nested_data = {
    "user": {"first_name": "NestedName"},
    "marital_status": "Married"
}
serializer = EmployeeSerializer(instance=emp, data=nested_data, partial=True)
if serializer.is_valid():
    print("Data is valid")
    try:
        updated_emp = serializer.save()
        print("Update successful")
        print(f"New first name: {updated_emp.user.first_name}")
        print(f"Address with meta: {updated_emp.address}")
    except Exception as e:
        print(f"Update failed: {e}")
        import traceback
        traceback.print_exc()
else:
    print(f"Data invalid: {serializer.errors}")
