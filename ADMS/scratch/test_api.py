import os
import sys

# Set up Django environment
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

import django
django.setup()

from django.test import Client
from apps.accounts.models import Employee
from django.contrib.auth.models import User
from apps.admin_backend.models import AdminUser

print("Setting up test client...")
client = Client()

# Need to log in as an admin or HR
try:
    user = AdminUser.objects.filter(is_superuser=True).first()
    if not user:
        user = User.objects.filter(is_superuser=True).first()
        
    if user:
        client.force_login(user)
        print(f"Logged in as {user.username}")
        
        print("Testing GET /admin_api/v1/employees/")
        response = client.get('/admin_api/v1/employees/')
        print(f"Status Code: {response.status_code}")
        
        print("Testing GET /admin_api/v1/audit-logs/")
        res2 = client.get('/admin_api/v1/audit-logs/')
        print(f"Status Code: {res2.status_code}")
        
    else:
        print("No superuser found to log in.")
except Exception as e:
    print(f"Error: {e}")
