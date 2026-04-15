from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.accounts.models import Employee

class Command(BaseCommand):
    help = 'Create HR user with username HR1 and password hr123'

    def handle(self, *args, **options):
        # Check if HR user already exists
        if User.objects.filter(username='HR1').exists():
            self.stdout.write(self.style.WARNING('HR user "HR1" already exists'))
            user = User.objects.get(username='HR1')
        else:
            # Create HR user
            user = User.objects.create_user(
                username='HR1',
                password='hr123',
                first_name='HR',
                last_name='Manager',
                email='hr@company.com'
            )
            self.stdout.write(self.style.SUCCESS(f'Created HR user: {user.username}'))
        
        # Create or get Employee profile with HR role
        employee, created = Employee.objects.get_or_create(
            user=user,
            defaults={
                'role': 'HR',
                'department': 'Human Resources',
                'is_active': True
            }
        )
        
        if not created:
            # Update existing employee to HR role
            employee.role = 'HR'
            employee.department = 'Human Resources'
            employee.is_active = True
            employee.save()
            self.stdout.write(self.style.SUCCESS('Updated existing employee profile to HR role'))
        else:
            self.stdout.write(self.style.SUCCESS('Created employee profile with HR role'))
        
        self.stdout.write(self.style.SUCCESS('''
===========================================
HR User Credentials:
Username: HR1
Password: hr123
===========================================
        '''))
