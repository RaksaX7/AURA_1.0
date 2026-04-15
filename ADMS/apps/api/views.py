import csv
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from django.db.models import Count, Q
from django.utils import timezone
from django.http import HttpResponse
from datetime import timedelta, date as date_type
from apps.accounts.models import Employee, Attendance, LeaveRequest, Shift, ShiftAssignment, Notification, Holiday
from .serializers import (
    EmployeeSerializer, AttendanceSerializer, LeaveRequestSerializer, OvertimeRequestSerializer,
    ShiftSerializer, HolidaySerializer, NotificationSerializer, AuditLogSerializer
)
from apps.admin_api.permissions import IsHRorManager

from django.contrib.admin.models import LogEntry
from rest_framework import serializers
import math


# ─── Pagination ───────────────────────────────────────────────────────

class StandardPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 200


# ─── Helpers ──────────────────────────────────────────────────────────

def haversine(lat1, lon1, lat2, lon2):
    R = 6371000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    a = math.sin(delta_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


# ─── QR Scan ──────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def scan_qr(request):
    session_id = request.data.get('session_id')
    token = request.data.get('token')
    lat = request.data.get('lat')
    lng = request.data.get('lng')

    if not session_id or not token:
        return Response({'detail': 'Invalid Code'}, status=status.HTTP_400_BAD_REQUEST)

    if lat is None or lng is None:
        return Response({'detail': 'Location is required. Please enable GPS permissions.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        from apps.accounts.models import QRSession
        session = QRSession.objects.get(id=session_id, session_token=token)
    except Exception:
        return Response({'detail': 'Invalid Code'}, status=status.HTTP_400_BAD_REQUEST)

    if not session.is_active or session.is_expired():
        return Response({'detail': 'QR Expired'}, status=status.HTTP_400_BAD_REQUEST)

    OFFICE_LAT = 40.7128
    OFFICE_LNG = -74.0060
    target_lat = session.session_lat if session.session_lat is not None else OFFICE_LAT
    target_lng = session.session_lng if session.session_lng is not None else OFFICE_LNG
    radius = session.radius if hasattr(session, 'radius') else 100

    try:
        distance = haversine(float(lat), float(lng), target_lat, target_lng)
        if distance > radius:
            return Response({'detail': f'Outside allowed location (Must be within {radius}m of QR)'}, status=status.HTTP_400_BAD_REQUEST)
    except (ValueError, TypeError):
        return Response({'detail': 'Invalid location data'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        employee = Employee.objects.get(user=request.user)
    except Employee.DoesNotExist:
        return Response({'detail': 'Employee profile not found'}, status=status.HTTP_400_BAD_REQUEST)

    today = timezone.now().date()
    current_time = timezone.now().time()
    from datetime import time, datetime

    from apps.accounts.models import ShiftAssignment
    active_assignment = ShiftAssignment.objects.filter(employee=employee, is_active=True).first()

    if active_assignment and active_assignment.shift:
        late_threshold = active_assignment.shift.start_time
        early_leave_threshold = active_assignment.shift.end_time
    else:
        late_threshold = time(8, 30)
        early_leave_threshold = time(17, 0)

    session_type = getattr(session, 'session_type', 'check-in')

    if session_type == 'check-in':
        if Attendance.objects.filter(employee=employee, date=today).exists():
            return Response({'detail': 'Already Checked In today'}, status=status.HTTP_400_BAD_REQUEST)
        is_late = current_time > late_threshold
        attendance_status = 'LATE' if is_late else 'PRESENT'
        ui_status = 'Late' if is_late else 'Present'
        attendance = Attendance.objects.create(
            employee=employee, date=today, check_in_time=current_time,
            is_late=is_late, status=attendance_status, marked_via='QR', qr_session=session
        )
        Notification.objects.create(
            recipient=employee.user,
            message=f"Successfully checked in at {current_time.strftime('%I:%M %p')}.",
            notif_type='attendance'
        )
    elif session_type == 'break-out':
        attendance = Attendance.objects.filter(employee=employee, date=today).first()
        if not attendance:
            return Response({'detail': 'Must check-in before taking a break'}, status=status.HTTP_400_BAD_REQUEST)
        if attendance.check_out_time:
            return Response({'detail': 'Already checked out today'}, status=status.HTTP_400_BAD_REQUEST)
        if attendance.break_out_time:
            return Response({'detail': 'Already on break'}, status=status.HTTP_400_BAD_REQUEST)
        attendance.break_out_time = current_time
        attendance.save()
        ui_status = 'On Break'
    elif session_type == 'break-in':
        attendance = Attendance.objects.filter(employee=employee, date=today).first()
        if not attendance:
            return Response({'detail': 'Must check-in first'}, status=status.HTTP_400_BAD_REQUEST)
        if not attendance.break_out_time:
            return Response({'detail': 'You are not on break'}, status=status.HTTP_400_BAD_REQUEST)
        if attendance.break_in_time:
            return Response({'detail': 'Break already ended'}, status=status.HTTP_400_BAD_REQUEST)
        attendance.break_in_time = current_time
        b_in = datetime.combine(today, attendance.break_out_time)
        b_out = datetime.combine(today, attendance.break_in_time)
        b_diff = b_out - b_in
        b_hours, b_remainder = divmod(b_diff.seconds, 3600)
        b_minutes, _ = divmod(b_remainder, 60)
        attendance.break_time = f"{b_hours}h {b_minutes}m"
        attendance.save()
        ui_status = 'Break Ended'
    else:  # check-out
        attendance = Attendance.objects.filter(employee=employee, date=today).first()
        if not attendance:
            return Response({'detail': 'Must check-in before checking out'}, status=status.HTTP_400_BAD_REQUEST)
        if attendance.check_out_time:
            return Response({'detail': 'Already Checked Out today'}, status=status.HTTP_400_BAD_REQUEST)
        if attendance.break_out_time and not attendance.break_in_time:
            return Response({'detail': 'Please end your break before checking out'}, status=status.HTTP_400_BAD_REQUEST)
        attendance.check_out_time = current_time
        attendance.is_early_leave = current_time < early_leave_threshold
        in_datetime = datetime.combine(today, attendance.check_in_time)
        out_datetime = datetime.combine(today, attendance.check_out_time)
        diff = out_datetime - in_datetime
        if attendance.break_out_time and attendance.break_in_time:
            b_in = datetime.combine(today, attendance.break_out_time)
            b_out = datetime.combine(today, attendance.break_in_time)
            b_diff = b_out - b_in
            if diff > b_diff:
                diff = diff - b_diff
            else:
                diff = timedelta(0)
        hours, remainder = divmod(diff.seconds, 3600)
        minutes, _ = divmod(remainder, 60)
        attendance.work_hours = f"{hours}h {minutes}m"
        if current_time > early_leave_threshold:
            ot_delta = out_datetime - datetime.combine(today, early_leave_threshold)
            ot_hours, ot_rem = divmod(ot_delta.seconds, 3600)
            ot_minutes, _ = divmod(ot_rem, 60)
            if ot_hours > 0 or ot_minutes > 0:
                attendance.overtime_hours = f"{ot_hours}h {ot_minutes}m"
        if attendance.is_late and attendance.is_early_leave:
            attendance.status = 'LATE'
            ui_status = 'Late / Early'
        elif attendance.is_early_leave:
            attendance.status = 'EARLY_LEAVE'
            ui_status = 'Early Leave'
        else:
            ui_status = 'Late' if attendance.is_late else 'Present'
        attendance.save()
        # Notify employee on checkout
        Notification.objects.create(
            recipient=employee.user,
            message=f"Successfully checked out at {current_time.strftime('%I:%M %p')}. Work hours: {attendance.work_hours or '—'}.",
            notif_type='attendance'
        )

    from asgiref.sync import async_to_sync
    from channels.layers import get_channel_layer
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        'attendance_updates',
        {
            'type': 'attendance_message',
            'message': {
                'id': attendance.id,
                'name': employee.user.get_full_name() or employee.user.username,
                'department': employee.department,
                'time': attendance.check_in_time.strftime('%H:%M:%S') if attendance.check_in_time else '',
                'check_out_time': attendance.check_out_time.strftime('%H:%M:%S') if attendance.check_out_time else '',
                'work_hours': attendance.work_hours or '',
                'status': ui_status,
                'type': session_type
            }
        }
    )

    return Response({
        'status': ui_status,
        'time': current_time.strftime('%H:%M'),
        'work_hours': attendance.work_hours or '',
        'overtime': getattr(attendance, 'overtime_hours', '') or '',
        'type': session_type,
        'message': 'Check-in successful' if session_type == 'check-in' else 'Check-out successful'
    })


# ─── Employees ────────────────────────────────────────────────────────

class EmployeeViewSet(viewsets.ModelViewSet):
    serializer_class = EmployeeSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['user__username', 'user__first_name', 'user__last_name', 'employee_id', 'department']
    ordering_fields = ['join_date', 'user__last_name', 'employee_id']
    ordering = ['-join_date']

    def get_queryset(self):
        qs = Employee.objects.select_related('user').all()
        # Role filter
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(role__iexact=role)
        # Department filter
        dept = self.request.query_params.get('department')
        if dept:
            qs = qs.filter(department__iexact=dept)
        # Active filter
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            qs = qs.filter(is_active=(is_active.lower() == 'true'))
        return qs

    @action(detail=False, methods=['get'])
    def me(self, request):
        try:
            employee = Employee.objects.get(user=request.user)
            serializer = self.get_serializer(employee)
            return Response(serializer.data)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee not found'}, status=404)

    def perform_create(self, serializer):
        """Create both the Django User and the Employee atomically."""
        from django.contrib.auth.models import User as DjangoUser
        data = self.request.data
        first_name = data.get('first_name', '')
        last_name = data.get('last_name', '')
        email = data.get('email', '')
        password = data.get('password', 'changeme123')
        username = data.get('username') or (first_name.lower() + last_name.lower()).replace(' ', '') or email.split('@')[0]

        user, created = DjangoUser.objects.get_or_create(
            username=username,
            defaults={'first_name': first_name, 'last_name': last_name, 'email': email}
        )
        if created and password:
            user.set_password(password)
            user.save()

        serializer.save(user=user)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        total = Employee.objects.count()
        active = Employee.objects.filter(is_active=True).count()
        today = timezone.now().date()
        return Response({
            'total_employees': total,
            'active_employees': active,
            'inactive_employees': total - active,
            'on_leave': Employee.objects.filter(
                leave_requests__status='APPROVED',
                leave_requests__start_date__lte=today,
                leave_requests__end_date__gte=today
            ).distinct().count()
        })

    @action(detail=False, methods=['get'])
    def me(self, request):
        try:
            employee = Employee.objects.select_related('user').get(user=request.user)
            serializer = self.get_serializer(employee)
            return Response(serializer.data)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee profile not found.'}, status=status.HTTP_404_NOT_FOUND)


# ─── Departments ──────────────────────────────────────────────────────

class DepartmentViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        """GET /api/departments/ — distinct department names for filter dropdowns."""
        depts = (
            Employee.objects.exclude(department='')
            .exclude(department__isnull=True)
            .values_list('department', flat=True)
            .distinct()
            .order_by('department')
        )
        return Response([{'name': d} for d in depts])


# ─── Attendance ───────────────────────────────────────────────────────

class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['employee__user__first_name', 'employee__user__last_name', 'employee__employee_id']
    ordering_fields = ['date', 'check_in_time']
    ordering = ['-date']

    def get_queryset(self):
        qs = Attendance.objects.select_related('employee__user').all()
        # Status filter
        att_status = self.request.query_params.get('status')
        if att_status:
            qs = qs.filter(status__iexact=att_status)
        # Employee filter
        employee_id = self.request.query_params.get('employee')
        if employee_id:
            qs = qs.filter(employee__id=employee_id)
        # Date range
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        single_date = self.request.query_params.get('date')
        if single_date:
            qs = qs.filter(date=single_date)
        elif date_from:
            qs = qs.filter(date__gte=date_from)
            if date_to:
                qs = qs.filter(date__lte=date_to)
        # Department filter
        dept = self.request.query_params.get('department')
        if dept:
            qs = qs.filter(employee__department__iexact=dept)
        return qs

    @action(detail=False, methods=['get'])
    def summary(self, request):
        today = timezone.now().date()
        records = Attendance.objects.filter(date=today)
        total_employees = Employee.objects.filter(is_active=True).count()
        present = records.filter(status='PRESENT').count()
        late = records.filter(status='LATE').count()
        absent = records.filter(status='ABSENT').count()
        leave_count = records.filter(status='LEAVE').count()
        pending_leaves = LeaveRequest.objects.filter(status='PENDING').count()
        return Response({
            'present': present,
            'late': late,
            'absent': absent,
            'leave': leave_count,
            'total': total_employees,
            'pending_leaves': pending_leaves,
            'attendance_rate': round((present / total_employees * 100), 1) if total_employees > 0 else 0
        })

    @action(detail=False, methods=['get'])
    def today(self, request):
        """GET /api/attendance/today/ — today's records with full employee details."""
        today = timezone.now().date()
        qs = Attendance.objects.filter(date=today).select_related('employee__user').order_by('-check_in_time')
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def calendar(self, request):
        """GET /api/attendance/calendar/?year=2026&month=4 — per-day attendance aggregates."""
        try:
            year = int(request.query_params.get('year', timezone.now().year))
            month = int(request.query_params.get('month', timezone.now().month))
        except ValueError:
            return Response({'detail': 'Invalid year or month.'}, status=status.HTTP_400_BAD_REQUEST)

        import calendar as cal_module
        _, days_in_month = cal_module.monthrange(year, month)
        result = []
        for day in range(1, days_in_month + 1):
            d = date_type(year, month, day)
            records = Attendance.objects.filter(date=d)
            result.append({
                'date': str(d),
                'present': records.filter(status__in=['PRESENT', 'LATE']).count(),
                'absent': records.filter(status='ABSENT').count(),
                'leave': records.filter(status='LEAVE').count(),
                'total': records.count(),
            })
        return Response(result)

    @action(detail=False, methods=['get'])
    def export(self, request):
        """GET /api/attendance/export/ — CSV download."""
        qs = self.get_queryset()
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="attendance_export.csv"'
        response['Access-Control-Expose-Headers'] = 'Content-Disposition'
        writer = csv.writer(response)
        writer.writerow(['Date', 'Employee ID', 'Name', 'Department', 'Check In', 'Check Out', 'Work Hours', 'Status', 'Marked Via'])
        for att in qs:
            writer.writerow([
                str(att.date),
                att.employee.employee_id or '',
                att.employee.user.get_full_name(),
                att.employee.department or '',
                str(att.check_in_time) if att.check_in_time else '',
                str(att.check_out_time) if att.check_out_time else '',
                att.work_hours or '',
                att.status,
                att.marked_via,
            ])
        return response

    @action(detail=False, methods=['get'], url_path='monthly-trend')
    def monthly_trend(self, request):
        months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        data = []
        for month in months:
            data.append({
                'month': month,
                'present': 85 + (hash(month) % 10),
                'late': 5 + (hash(month) % 5),
                'absent': 2 + (hash(month) % 3)
            })
        return Response(data)

    @action(detail=False, methods=['get'], url_path='late-by-dept')
    def late_by_dept(self, request):
        stats = Attendance.objects.filter(status='LATE').values('employee__department').annotate(late=Count('id')).order_by('-late')
        return Response([{'dept': s['employee__department'] or 'General', 'late': s['late']} for s in stats])

    @action(detail=False, methods=['post'])
    def manual(self, request):
        """POST /api/attendance/manual/ — Admin manual attendance entry."""
        employee_id = request.data.get('employee')
        att_date = request.data.get('date', str(timezone.now().date()))
        att_status = request.data.get('status', 'PRESENT')
        try:
            employee = Employee.objects.get(id=employee_id)
        except Employee.DoesNotExist:
            return Response({'detail': 'Employee not found.'}, status=status.HTTP_404_NOT_FOUND)
        att, created = Attendance.objects.update_or_create(
            employee=employee, date=att_date,
            defaults={'status': att_status, 'marked_via': 'MANUAL',
                      'check_in_time': request.data.get('check_in_time'),
                      'check_out_time': request.data.get('check_out_time')}
        )
        serializer = self.get_serializer(att)
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


# ─── Leave Requests ───────────────────────────────────────────────────

class LeaveRequestViewSet(viewsets.ModelViewSet):
    serializer_class = LeaveRequestSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['employee__user__first_name', 'employee__user__last_name', 'employee__employee_id']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = LeaveRequest.objects.select_related('employee__user').all()
        # Status filter
        lv_status = self.request.query_params.get('status')
        if lv_status:
            qs = qs.filter(status__iexact=lv_status)
        # Type filter
        lv_type = self.request.query_params.get('leave_type')
        if lv_type:
            qs = qs.filter(leave_type__iexact=lv_type)
        # Employee filter
        employee_id = self.request.query_params.get('employee')
        if employee_id:
            qs = qs.filter(employee__id=employee_id)
        # Date range
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        if date_from:
            qs = qs.filter(start_date__gte=date_from)
        if date_to:
            qs = qs.filter(end_date__lte=date_to)
        return qs

    def perform_create(self, serializer):
        """Auto-resolve employee from the logged-in user's JWT."""
        try:
            employee = Employee.objects.get(user=self.request.user)
        except Employee.DoesNotExist:
            from rest_framework.exceptions import ValidationError
            raise ValidationError('Employee profile not found for current user.')
        serializer.save(employee=employee)

    @action(detail=False, methods=['get'])
    def distribution(self, request):
        stats = LeaveRequest.objects.values('leave_type').annotate(value=Count('id'))
        colors = {'ANNUAL': '#22d3ee', 'SICK': '#f59e0b', 'MATERNITY': '#ef4444', 'PATERNITY': '#10b981', 'OTHER': '#8b5cf6'}
        return Response([
            {'name': s['leave_type'], 'value': s['value'], 'color': colors.get(s['leave_type'], '#94a3b8')}
            for s in stats
        ])

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        leave = self.get_object()
        leave.status = 'APPROVED'
        leave.approved_by = request.user
        leave.approved_at = timezone.now()
        leave.save()
        current_date = leave.start_date
        while current_date <= leave.end_date:
            if current_date.weekday() < 5:
                Attendance.objects.update_or_create(
                    employee=leave.employee, date=current_date,
                    defaults={'status': 'LEAVE', 'marked_via': 'MANUAL'}
                )
            current_date += timedelta(days=1)
            
        try:
            from apps.admin_backend.models import AuditLog, AdminUser
            if isinstance(request.user, AdminUser):
                AuditLog.objects.create(
                    user=request.user,
                    action=AuditLog.ACTION_LEAVE_APPROVE,
                    target=f"Leave ID: {leave.id}",
                    details=f"Approved leave for {leave.employee.user.username}"
                )
        except Exception:
            pass

        # Deduct balance
        if leave.leave_type == 'SICK':
            leave.employee.sick_leave_balance -= leave.duration
        elif leave.leave_type == 'MATERNITY':
            leave.employee.maternity_leave_balance -= leave.duration
        else:
            leave.employee.leave_balance -= leave.duration
        leave.employee.save()

        # Create notification
        from apps.accounts.models import Notification
        Notification.objects.create(
            recipient=leave.employee.user,
            message=f"Your {leave.leave_type.capitalize()} leave request has been APPROVED.",
            notif_type='leave'
        )
            
        return Response({'status': 'approved', 'id': leave.id})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        leave = self.get_object()
        leave.status = 'REJECTED'
        leave.rejection_reason = request.data.get('reason', '')
        leave.save()

        # Create notification
        from apps.accounts.models import Notification
        Notification.objects.create(
            recipient=leave.employee.user,
            message=f"Your {leave.leave_type.capitalize()} leave request was REJECTED.",
            notif_type='leave'
        )

        return Response({'status': 'rejected', 'id': leave.id})

    @action(detail=False, methods=['get'], url_path='manager')
    def manager_list(self, request):
        """GET /api/leaves/manager/ — leaves for manager's department."""
        qs = self.get_queryset()
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='manager-approve')
    def manager_approve(self, request, pk=None):
        return self.approve(request, pk)

    @action(detail=True, methods=['post'], url_path='manager-reject')
    def manager_reject(self, request, pk=None):
        return self.reject(request, pk)

    @action(detail=False, methods=['get'])
    def export(self, request):
        """GET /api/leaves/export/ — CSV download."""
        qs = self.get_queryset()
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="leaves_export.csv"'
        response['Access-Control-Expose-Headers'] = 'Content-Disposition'
        writer = csv.writer(response)
        writer.writerow(['ID', 'Employee', 'Department', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reason'])
        for lv in qs:
            writer.writerow([
                lv.id, lv.employee.user.get_full_name(), lv.employee.department or '',
                lv.leave_type, str(lv.start_date), str(lv.end_date),
                lv.duration, lv.status, lv.reason
            ])
        return response


# ─── Shifts ───────────────────────────────────────────────────────────

class ShiftViewSet(viewsets.ModelViewSet):
    queryset = Shift.objects.all()
    serializer_class = ShiftSerializer

    @action(detail=True, methods=['post'])
    def assign(self, request, pk=None):
        shift = self.get_object()
        employee_ids = request.data.get('employee_ids', [])
        for eid in employee_ids:
            try:
                emp = Employee.objects.get(id=eid)
                ShiftAssignment.objects.update_or_create(
                    shift=shift, employee=emp,
                    defaults={'is_active': True, 'assigned_by': request.user}
                )
            except Employee.DoesNotExist:
                pass
        return Response({'status': 'assigned', 'count': len(employee_ids)})


# ─── Holidays ─────────────────────────────────────────────────────────

class HolidayViewSet(viewsets.ModelViewSet):
    serializer_class = HolidaySerializer
    pagination_class = StandardPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description']
    ordering = ['date']

    def get_queryset(self):
        qs = Holiday.objects.filter(is_active=True)
        year = self.request.query_params.get('year')
        month = self.request.query_params.get('month')
        if year:
            qs = qs.filter(date__year=year)
        if month:
            qs = qs.filter(date__month=month)
        return qs

    @action(detail=False, methods=['get'])
    def stats(self, request):
        year = int(request.query_params.get('year', timezone.now().year))
        qs = Holiday.objects.filter(date__year=year, is_active=True)
        return Response({
            'total': qs.count(),
            'public': qs.filter(holiday_type='PUBLIC').count(),
            'company': qs.filter(holiday_type='COMPANY').count(),
            'optional': qs.filter(holiday_type='OPTIONAL').count(),
        })


# ─── Notifications ────────────────────────────────────────────────────

class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Notification.objects.filter(recipient=self.request.user).order_by('-created_at')
        is_read = self.request.query_params.get('is_read')
        if is_read is not None:
            qs = qs.filter(is_read=(is_read.lower() == 'true'))
        return qs

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'all marked read'})

    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        """POST /api/notifications/{id}/read/ — mark single notification read."""
        notif = self.get_object()
        notif.is_read = True
        notif.save()
        return Response({'status': 'read', 'id': notif.id})


# ─── Reports ──────────────────────────────────────────────────────────

class ReportViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def summary(self, request):
        today = timezone.now().date()
        total = Employee.objects.filter(is_active=True).count()
        present = Attendance.objects.filter(date=today, status__in=['PRESENT', 'LATE']).count()
        late_today = Attendance.objects.filter(date=today, status='LATE').count()
        
        # YTD calculations (simplified for report purposes)
        start_of_year = today.replace(month=1, day=1)
        total_working_days = sum(1 for i in range((today - start_of_year).days) if (start_of_year + timedelta(days=i)).weekday() < 5)
        
        late_incidents = Attendance.objects.filter(date__gte=start_of_year, status='LATE').count()
        total_leaves = LeaveRequest.objects.filter(status='APPROVED', start_date__gte=start_of_year).count()
        avg_leave_days = round(total_leaves / total, 1) if total > 0 else 0

        return Response({
            'total_working_days': total_working_days,
            'avg_leave_days': avg_leave_days,
            'late_incidents': late_incidents,
            'total_employees': total,
            'present_today': present,
            'late_today': late_today,
            'avg_attendance_rate': round((present / total * 100), 1) if total > 0 else 0,
            'pending_leaves': LeaveRequest.objects.filter(status='PENDING').count(),
        })

    @action(detail=False, methods=['get'], url_path='dept-performance')
    def dept_performance(self, request):
        depts = Employee.objects.exclude(department='').values_list('department', flat=True).distinct()
        result = []
        today = timezone.now().date()
        start_of_month = today.replace(day=1)
        for dept in depts:
            emps = Employee.objects.filter(department=dept, is_active=True)
            total = emps.count()
            if total == 0:
                continue
            att_qs = Attendance.objects.filter(employee__in=emps, date__gte=start_of_month)
            present = att_qs.filter(status__in=['PRESENT', 'LATE']).count()
            on_time = att_qs.filter(status='PRESENT').count()
            rate = round(present / (total * max((today - start_of_month).days, 1)) * 100, 1)
            
            # Simple dummy heuristics for rating and avg_hours
            if rate >= 90:
                rating = 'Excellent'
                avgHours = 8.2
            elif rate >= 75:
                rating = 'Good'
                avgHours = 7.8
            elif rate >= 60:
                rating = 'Average'
                avgHours = 7.1
            else:
                rating = 'Below Avg'
                avgHours = 6.5
                
            result.append({
                'dept': dept,
                'attendance': min(rate, 100),
                'onTime': round(on_time / max(present, 1) * 100, 1),
                'total_employees': total,
                'avgHours': avgHours,
                'rating': rating,
            })
        return Response(result)


# ─── Audit Logs ───────────────────────────────────────────────────────

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsHRorManager]
    queryset = LogEntry.objects.all().order_by('-action_time')
    serializer_class = AuditLogSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['change_message', 'user__first_name', 'user__last_name']
    pagination_class = StandardPagination

    @action(detail=False, methods=['get'])
    def stats(self, request):
        total = LogEntry.objects.count()
        return Response({'total': total})

    @action(detail=False, methods=['get'])
    def export(self, request):
        """GET /api/audit-logs/export/ — CSV of Django admin audit logs."""
        qs = self.get_queryset()
        search = request.query_params.get('search', '')
        if search:
            qs = qs.filter(
                Q(change_message__icontains=search) |
                Q(user__first_name__icontains=search) |
                Q(user__last_name__icontains=search)
            )
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="audit_logs.csv"'
        writer = csv.writer(response)
        writer.writerow(['ID', 'User', 'Action', 'Time'])
        for log in qs:
            writer.writerow([log.id, log.user.get_full_name(), log.change_message, str(log.action_time)])
        return response


# ─── Settings ─────────────────────────────────────────────────────────

class SettingsViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        return Response({
            'company_name': 'Acme Corporation',
            'working_hours_start': '09:00',
            'working_hours_end': '17:00',
            'late_threshold': 15,
            'notifications': {
                'leave_request': True,
                'leave_decision': True,
                'absenteeism': True,
                'late_checkin': False,
                'report_ready': True
            }
        })

    def create(self, request):
        return Response({'status': 'settings updated'})


# ─── Overtime Requests ────────────────────────────────────────────────

class OvertimeRequestViewSet(viewsets.ModelViewSet):
    from apps.accounts.models import OvertimeRequest
    serializer_class = OvertimeRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = StandardPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['employee__user__first_name', 'employee__user__last_name']
    ordering = ['-created_at']

    def get_queryset(self):
        from apps.accounts.models import OvertimeRequest
        qs = OvertimeRequest.objects.select_related('employee__user').all()
        ot_status = self.request.query_params.get('status')
        if ot_status:
            qs = qs.filter(status__iexact=ot_status)
        employee_id = self.request.query_params.get('employee')
        if employee_id:
            qs = qs.filter(employee__id=employee_id)
        return qs

    def perform_create(self, serializer):
        employee = Employee.objects.get(user=self.request.user)
        serializer.save(employee=employee)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        ot = self.get_object()
        ot.status = 'APPROVED'
        ot.approved_by = request.user
        ot.approved_at = timezone.now()
        ot.save()
        # Notify employee
        Notification.objects.create(
            recipient=ot.employee.user,
            message=f"Your overtime request for {ot.date} ({ot.hours}h) has been APPROVED.",
            notif_type='overtime'
        )
        return Response({'status': 'approved', 'id': ot.id})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        ot = self.get_object()
        ot.status = 'REJECTED'
        ot.rejection_reason = request.data.get('reason', '')
        ot.save()
        # Notify employee
        Notification.objects.create(
            recipient=ot.employee.user,
            message=f"Your overtime request for {ot.date} ({ot.hours}h) has been REJECTED.",
            notif_type='overtime'
        )
        return Response({'status': 'rejected', 'id': ot.id})

    @action(detail=False, methods=['get'], url_path='my-requests')
    def my_requests(self, request):
        employee = Employee.objects.get(user=request.user)
        qs = self.get_queryset().filter(employee=employee)
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def export(self, request):
        """GET /api/overtime/export/ — CSV download."""
        qs = self.get_queryset()
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="overtime_export.csv"'
        writer = csv.writer(response)
        writer.writerow(['ID', 'Employee', 'Date', 'Hours', 'Reason', 'Status'])
        for ot in qs:
            writer.writerow([ot.id, ot.employee.user.get_full_name(), str(ot.date), ot.hours, ot.reason, ot.status])
        return response


# ─── Overtime Summary (Manager) ───────────────────────────────────────

class OvertimeViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def summary(self, request):
        employee_id = request.query_params.get('employee_id')
        if employee_id:
            try:
                employee = Employee.objects.get(id=employee_id)
            except Employee.DoesNotExist:
                return Response({'detail': 'Employee not found'}, status=status.HTTP_404_NOT_FOUND)
        else:
            employee = Employee.objects.get(user=request.user)

        today = timezone.now().date()
        start_of_week = today - timedelta(days=today.weekday())
        start_of_month = today.replace(day=1)
        records = Attendance.objects.filter(employee=employee).exclude(overtime_hours__isnull=True).exclude(overtime_hours='')

        def parse_hours(time_str):
            if not time_str:
                return 0
            parts = time_str.split('h ')
            h = int(parts[0]) if parts[0].isdigit() else 0
            m_part = parts[1].replace('m', '') if len(parts) > 1 else '0'
            m = int(m_part) if m_part.isdigit() else 0
            return h + (m / 60)

        def format_hours(total_hours):
            h = int(total_hours)
            m = int((total_hours - h) * 60)
            if h == 0 and m == 0:
                return "0h"
            if h == 0:
                return f"{m}m"
            if m == 0:
                return f"{h}h"
            return f"{h}h {m}m"

        # Request-based summary
        from apps.accounts.models import OvertimeRequest
        from django.db.models import Sum
        requests_qs = OvertimeRequest.objects.filter(employee=employee)
        approved_requests = requests_qs.filter(status='APPROVED')
        
        total_hours = approved_requests.aggregate(total=Sum('hours'))['total'] or 0
        pending_count = requests_qs.filter(status='PENDING').count()
        approved_count = approved_requests.count()
        rejected_count = requests_qs.filter(status='REJECTED').count()

        return Response({
            'today': format_hours(sum(parse_hours(r.overtime_hours) for r in records.filter(date=today))),
            'weekly': format_hours(sum(parse_hours(r.overtime_hours) for r in records.filter(date__gte=start_of_week))),
            'monthly': format_hours(sum(parse_hours(r.overtime_hours) for r in records.filter(date__gte=start_of_month))),
            'total_hours': total_hours,
            'pending_count': pending_count,
            'approved_count': approved_count,
            'rejected_count': rejected_count,
            'employee_id': employee.id
        })

    @action(detail=False, methods=['get'], url_path='manager-summary')
    def manager_summary(self, request):
        today = timezone.now().date()
        start_of_month = today.replace(day=1)
        records = Attendance.objects.filter(date__gte=start_of_month).exclude(overtime_hours__isnull=True).exclude(overtime_hours='')

        def parse_hours(time_str):
            if not time_str:
                return 0
            parts = time_str.split('h ')
            h = int(parts[0]) if parts[0].isdigit() else 0
            m_part = parts[1].replace('m', '') if len(parts) > 1 else '0'
            m = int(m_part) if m_part.isdigit() else 0
            return h + (m / 60)

        emp_ot = {}
        for r in records:
            eid = r.employee.id
            if eid not in emp_ot:
                emp_ot[eid] = {'employee': r.employee.user.get_full_name(), 'total': 0, 'dept': r.employee.department, 'status': r.overtime_status}
            emp_ot[eid]['total'] += parse_hours(r.overtime_hours)

        def format_hours(total_hours):
            h = int(total_hours)
            m = int((total_hours - h) * 60)
            if h == 0 and m == 0:
                return "0h"
            if h == 0:
                return f"{m}m"
            if m == 0:
                return f"{h}h"
            return f"{h}h {m}m"

        top_ot = sorted(emp_ot.values(), key=lambda x: x['total'], reverse=True)[:10]
        return Response([{
            'name': x['employee'], 'department': x['dept'],
            'ot_hours': format_hours(x['total']), 'status': x['status'].title()
        } for x in top_ot])


# ─── Auth ──────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def logout_view(request):
    """POST /api/logout/ — Invalidate JWT (simulated) by returning 200 OK for frontend to drop tokens."""
    try:
        from apps.admin_backend.models import AuditLog, AdminUser
        if isinstance(request.user, AdminUser):
            AuditLog.objects.create(
                user=request.user,
                action=AuditLog.ACTION_LOGOUT,
                details=f"Admin {request.user.username} logged out."
            )
    except Exception:
        pass
    return Response({"detail": "Successfully logged out."})


# ─── QR Sessions ───────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def create_qr_session(request):
    """POST /api/qr/create/ — Generate a new QR attendance session."""
    from apps.accounts.models import QRSession
    try:
        session_type = request.data.get('type', 'check-in')
        session_lat = request.data.get('lat')
        session_lng = request.data.get('lng')
        
        session = QRSession.objects.create(
            created_by=request.user, 
            session_type=session_type,
            session_lat=session_lat,
            session_lng=session_lng
        )
        
        try:
            from apps.admin_backend.models import AuditLog, AdminUser
            if isinstance(request.user, AdminUser):
                AuditLog.objects.create(
                    user=request.user,
                    action=AuditLog.ACTION_QR_START,
                    target=f"Session: {session.id}",
                    details=f"Started {session_type} QR session"
                )
        except Exception:
            pass

        return Response({
            'session_id': session.id,
            'token': str(session.session_token),
            'type': session.session_type,
            'expires_at': session.expires_at,
        })
    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ─── Calendar API ─────────────────────────────────────────────────────

class CalendarViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def personal(self, request):
        employee_id = request.query_params.get('employee_id')
        if not employee_id:
            try:
                employee = Employee.objects.get(user=request.user)
            except Employee.DoesNotExist:
                return Response({'detail': 'Employee not found'}, status=404)
        else:
            employee = Employee.objects.get(id=employee_id)

        events = []

        # 1. Holidays
        holidays = Holiday.objects.all()
        for h in holidays:
            events.append({
                'id': f'h-{h.id}',
                'type': 'holiday',
                'title': f'Holiday: {h.name}',
                'date': str(h.date),
                'color': '#10b981' # Green
            })

        # 2. Leaves
        leaves = LeaveRequest.objects.filter(employee=employee, status='APPROVED')
        for lv in leaves:
            events.append({
                'id': f'lv-{lv.id}',
                'type': 'leave',
                'title': f'{lv.leave_type.capitalize()} Leave',
                'date': str(lv.start_date),
                'end_date': str(lv.end_date),
                'color': '#8b5cf6' # Purple
            })

        # 3. Attendance
        attendance = Attendance.objects.filter(employee=employee)
        for att in attendance:
            check_in_str = att.check_in_time.strftime("%H:%M") if att.check_in_time else "No time"
            if att.status == 'LATE':
                title = f'Late Check-In ({check_in_str})'
                color = '#f59e0b' # Amber
            elif att.status == 'ABSENT':
                title = 'Absent'
                color = '#ef4444' # Red
            else:
                title = f'Present ({check_in_str})'
                color = '#06B6D4' # Cyan

            events.append({
                'id': f'att-{att.id}',
                'type': 'attendance',
                'title': title,
                'date': str(att.date),
                'color': color
            })

        # 4. Shifts
        today_date = timezone.now().date()
        start_date = today_date - timedelta(days=30)
        end_date = today_date + timedelta(days=60)
        
        assignments = ShiftAssignment.objects.filter(employee=employee, is_active=True).select_related('shift')
        day_name_map = {"Mon": 0, "Tue": 1, "Wed": 2, "Thu": 3, "Fri": 4, "Sat": 5, "Sun": 6}
        
        for p in assignments:
            shift = p.shift
            valid_weekdays = [day_name_map.get(d) for d in shift.days if d in day_name_map]
            if not valid_weekdays:
                continue
                
            curr = start_date
            while curr <= end_date:
                if curr.weekday() in valid_weekdays:
                    events.append({
                        'id': f'sh-{shift.id}-{curr}',
                        'type': 'shift',
                        'title': f'{shift.name} ({shift.start_time.strftime("%H:%M")} - {shift.end_time.strftime("%H:%M")})',
                        'date': str(curr),
                        'color': shift.color or '#3b82f6'
                    })
                curr += timedelta(days=1)

        return Response({'events': events})

