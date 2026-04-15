import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.admin_api.views import admin_global_search
from apps.accounts.models import User
import json

factory = APIRequestFactory()

print("Verifying Global Search API...")

# Search for "so" (from the user's logs)
request = factory.get('/admin_api/v1/search/?q=so')
admin_user = User.objects.filter(is_superuser=True).first()
force_authenticate(request, user=admin_user)

response = admin_global_search(request)

if response.status_code == 200:
    print(f"SUCCESS: Search API returned 200. Results found:")
    print(f"  Employees: {len(response.data.get('employees', []))}")
    print(f"  Attendance: {len(response.data.get('attendance', []))}")
    
    # Check if Soth is in the results
    employees = response.data.get('employees', [])
    found_soth = any('Soth' in str(e) for e in employees)
    if found_soth:
        print("  Confirmed: 'Soth' found in employee results.")
    else:
        print("  Note: 'Soth' was not found in the limited search results.")
else:
    print(f"FAILED: Search API returned status code {response.status_code}")
