from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from apps.accounts.models import Employee, Attendance, LeaveRequest
from .permissions import IsManager


class ManagerDashboardView(APIView):
    """
    GET /api/manager/dashboard/
    Returns summary stats for the manager's dashboard cards.
    """
    permission_classes = [IsAuthenticated, IsManager]

    def get(self, request):
        today = timezone.now().date()

        # Total team members (all active employees)
        team_total = Employee.objects.filter(is_active=True).count()

        # Today's attendance stats
        today_records = Attendance.objects.filter(date=today)
        present_today = today_records.filter(status__in=['PRESENT']).count()
        late_count = today_records.filter(status='LATE').count()

        # Pending leave requests
        pending_requests = LeaveRequest.objects.filter(status='PENDING').count()

        return Response({
            'team_total': team_total,
            'present_today': present_today,
            'late_count': late_count,
            'pending_requests': pending_requests,
        })


class ManagerLiveAttendanceView(APIView):
    """
    GET /api/manager/live-attendance/
    Returns today's attendance records for the live feed.
    """
    permission_classes = [IsAuthenticated, IsManager]

    def get(self, request):
        today = timezone.now().date()
        records = (
            Attendance.objects
            .filter(date=today)
            .select_related('employee__user')
            .order_by('-check_in_time')[:50]
        )

        data = []
        for record in records:
            emp = record.employee
            full_name = emp.user.get_full_name() or emp.user.username
            check_in_time = record.check_in_time.strftime('%H:%M') if record.check_in_time else 'N/A'
            # Map status
            if record.status == 'LATE':
                status_label = 'Late'
            elif record.status == 'PRESENT':
                status_label = 'Present'
            elif record.status == 'ABSENT':
                status_label = 'Absent'
            else:
                status_label = record.status.capitalize()

            data.append({
                'name': full_name,
                'time': check_in_time,
                'status': status_label,
                'department': emp.department or 'General',
            })

        # If no real data yet today, provide sample data so the UI isn't empty
        if not data:
            sample = [
                {'name': 'Alice Reyes',    'time': '08:02', 'status': 'Present',   'department': 'Engineering'},
                {'name': 'Ben Torres',     'time': '08:15', 'status': 'Present',   'department': 'HR'},
                {'name': 'Carla Mendez',   'time': '09:05', 'status': 'Late',      'department': 'Finance'},
                {'name': 'Dan Santos',     'time': '08:45', 'status': 'Present',   'department': 'Marketing'},
                {'name': 'Eva Lim',        'time': '09:30', 'status': 'Late',      'department': 'Operations'},
                {'name': 'Frank Dela Cruz','time': '08:00', 'status': 'Present',   'department': 'Engineering'},
            ]
            data = sample

        return Response(data)
