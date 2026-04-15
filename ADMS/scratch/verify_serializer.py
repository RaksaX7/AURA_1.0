import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.api.serializers import EmployeeSerializer
from apps.accounts.models import Employee

emp = Employee.objects.first()
if emp:
    print(f"Before: {emp.user.first_name}, {emp.user.last_name}, {emp.phone}, address={emp.address}")
    data = {
        'first_name': 'NewFirst',
        'last_name': 'NewLast',
        'designation': 'Senior Tester',
        'phone': '9999999',
        'address': 'Test City'
    }
    ser = EmployeeSerializer(emp, data=data, partial=True)
    if ser.is_valid():
        ser.save()
        emp.refresh_from_db()
        emp.user.refresh_from_db()
        print(f"After: {emp.user.first_name}, {emp.user.last_name}, {emp.phone}, address={emp.address}")
        print("Serializer data:")
        print(ser.data.get('first_name'), ser.data.get('designation'))
    else:
        print("Invalid:", ser.errors)
