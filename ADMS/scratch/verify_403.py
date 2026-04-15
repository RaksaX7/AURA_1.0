import os
import sys
import django

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory
from apps.accounts.models import Employee
from django.contrib.auth.models import User
from admin_backend.views import settings_list_create
from rest_framework.test import force_authenticate

factory = APIRequestFactory()

def test_settings_endpoint():
    print("Testing `/api/admin/settings/` endpoint...")
    
    users = User.objects.all()
    print(f"Total Users: {users.count()}")
    for user in users:
        print(f"\nUser: {user.username}, is_staff={user.is_staff}, is_superuser={user.is_superuser}")
        try:
            emp = Employee.objects.get(user=user)
            print(f"  Employee Role: {emp.role}")
        except Employee.DoesNotExist:
            print(f"  No Employee profile")
        
        request = factory.get('/api/admin/settings/')
        force_authenticate(request, user=user)
        try:
            response = settings_list_create(request)
            print(f"  GET response status: {response.status_code}")
        except Exception as e:
            print(f"  Error: {e}")

test_settings_endpoint()
