from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.accounts.models import Employee, Attendance, LeaveRequest

class Command(BaseCommand):
    help = 'Automatically marks active employees absent or on leave if they have not checked in for the day.'

    def handle(self, *args, **kwargs):
        today = timezone.now().date()
        employees = Employee.objects.filter(is_active=True)
        count_absent = 0
        count_leave = 0
        
        for emp in employees:
            if not Attendance.objects.filter(employee=emp, date=today).exists():
                is_on_leave = LeaveRequest.objects.filter(
                    employee=emp,
                    status=LeaveRequest.STATUS_APPROVED,
                    start_date__lte=today,
                    end_date__gte=today
                ).exists()

                if is_on_leave:
                    Attendance.objects.create(
                        employee=emp,
                        date=today,
                        status=Attendance.STATUS_LEAVE,
                        marked_via='MANUAL'
                    )
                    count_leave += 1
                else:
                    Attendance.objects.create(
                        employee=emp,
                        date=today,
                        status=Attendance.STATUS_ABSENT,
                        marked_via='MANUAL'
                    )
                    count_absent += 1
                
        self.stdout.write(self.style.SUCCESS(f'Successfully marked {count_absent} absent and {count_leave} on leave for {today}.'))
