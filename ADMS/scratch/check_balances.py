import os
import django
import sys

# Add project root to path
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ADMS.settings')

# Mock analytics if it's missing to avoid setup failures
import sys
from unittest.mock import MagicMock
if 'analytics' not in sys.modules:
    sys.modules['analytics'] = MagicMock()
    sys.modules['analytics.urls'] = MagicMock()

django.setup()

from apps.accounts.models import Employee

print("ID | Username | Annual Leave (leave_balance) | Sick Leave (sick_leave_balance)")
print("-" * 75)
for e in Employee.objects.all():
    print(f"{e.id:<2} | {e.user.username:<8} | {e.leave_balance:<26} | {e.sick_leave_balance}")
