from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.accounts.models import Employee

class Command(BaseCommand):
    help = 'Creates a manager user for testing'

    def handle(self, *args, **kwargs):
        username = 'manager'
        password = 'manager123'
        user, created = User.objects.get_or_create(username=username)
        user.set_password(password)
        user.first_name = 'Manager'
        user.last_name = 'User'
        user.email = 'manager@company.com'
        user.is_staff = False
        user.save()
        self.stdout.write(f'User: {"created" if created else "updated"} - {username}')

        emp, emp_created = Employee.objects.get_or_create(user=user)
        emp.role = 'MANAGER'
        emp.department = 'Management'
        emp.is_active = True
        if not emp.employee_id:
            emp.employee_id = 'MGR001'
        emp.save()
        self.stdout.write(f'Employee: {"created" if emp_created else "updated"} - role=MANAGER')
        self.stdout.write('Manager user ready: username=manager / password=manager123')
