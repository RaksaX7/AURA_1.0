from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Adds is_staff, username, and employee_role to the JWT payload."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['is_staff'] = user.is_staff
        token['first_name'] = user.first_name
        token['last_name'] = user.last_name
        token['email'] = user.email

        # Embed the Employee profile parameters dynamically into the active token
        try:
            employee = user.employee
            token['employee_role'] = employee.role
            token['department'] = employee.department
            token['phone'] = getattr(employee, 'phone', 'N/A')
            
            from apps.accounts.models import ShiftAssignment
            assignment = ShiftAssignment.objects.filter(employee=employee, is_active=True).first()
            if assignment and assignment.shift:
                token['shift'] = assignment.shift.name
            else:
                token['shift'] = 'Not Assigned'
        except Exception:
            token['employee_role'] = 'ADMIN' if user.is_staff else 'USER'
            token['department'] = 'Management'
            token['phone'] = 'N/A'
            token['shift'] = 'General'

        try:
            from apps.admin_backend.models import AuditLog, AdminUser
            if isinstance(user, AdminUser):
                AuditLog.objects.create(
                    user=user,
                    action=AuditLog.ACTION_LOGIN,
                    details=f"Admin {user.username} logged in."
                )
        except Exception:
            pass

        return token


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
