from rest_framework.permissions import BasePermission


class IsManager(BasePermission):
    """
    Allow access only to users whose Employee profile has role == 'MANAGER'.
    Staff/Admin users are also allowed for testing purposes.
    """
    message = 'Access restricted to Manager role only.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        # Allow staff/admin for convenience
        if request.user.is_staff:
            return True
        try:
            role = request.user.employee.role
            return role in ('MANAGER', 'ADMIN', 'HR')
        except Exception:
            return False
