import os
import django
import sys

# Setup Django environment
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if base_dir not in sys.path:
    sys.path.insert(0, base_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth.models import User
from apps.accounts.models import Employee  # type: ignore[import-untyped]
from apps.admin_api.permissions import IsHRorManager  # type: ignore[import-untyped]
from unittest.mock import MagicMock

def test_manager_permission():
    permission = IsHRorManager()
    
    # Create or get a test user
    username = 'test_manager_perm'
    user, _ = User.objects.get_or_create(username=username)
    user.is_staff = False
    user.is_superuser = False
    user.save()
    
    # Mock request
    request = MagicMock()
    request.user = user
    # request.user.is_authenticated is already True for real User objects.
    
    # Mock Employee.objects.get
    from apps.accounts.models import Employee  # type: ignore[import-untyped]
    mock_employee = MagicMock(spec=Employee)
    mock_employee.role = 'MANAGER'
    
    # Patch Employee.objects.get
    from unittest.mock import patch
    with patch('accounts.models.Employee.objects.get', return_value=mock_employee):
        # Check permission
        has_perm = permission.has_permission(request, None)
        print(f"User: {username}, Mock Role: {mock_employee.role}, is_staff: {user.is_staff}")
        print(f"Has Permission: {has_perm}")
        
        assert has_perm == True, "Manager should have access!"
        
        # Test non-manager
        mock_employee.role = 'DEVELOPER'
        has_perm = permission.has_permission(request, None)
        print(f"User: {username}, Mock Role: {mock_employee.role}, is_staff: {user.is_staff}")
        print(f"Has Permission: {has_perm}")
        
        assert has_perm == False, "Developer should NOT have access!"

    # Clean up (optional)
    # employee.delete()
    # user.delete()

if __name__ == "__main__":
    try:
        test_manager_permission()
        print("\nVerification SUCCESSFUL!")
    except Exception as e:
        print(f"\nVerification FAILED: {e}")
