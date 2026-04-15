from rest_framework import permissions
from apps.accounts.models import Employee

class IsHRorManager(permissions.BasePermission):
    """
    Allows access to users who are 'is_staff' OR have a 'MANAGER', 'HR', or 'ADMIN' role in their Employee profile.
    """
    def has_permission(self, request, view):
        # 1. User must be authenticated
        if not request.user or not request.user.is_authenticated:
            return False
            
        # 2. Staff/Superusers are always allowed
        if request.user.is_staff or request.user.is_superuser:
            return True
            
        # 3. Check role-based access for non-staff
        try:
            employee = Employee.objects.get(user=request.user)
            # Allow MANAGER, HR, ADMIN roles
            allowed_roles = ['MANAGER', 'HR', 'ADMIN', 'TEAM_LEAD']
            return employee.role in allowed_roles
        except Employee.DoesNotExist:
            return False
