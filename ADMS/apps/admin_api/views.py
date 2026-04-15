from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from .permissions import IsHRorManager
from apps.accounts.models import Employee, Attendance, LeaveRequest, QRSession, OvertimeRequest, Notification
from django.contrib.admin.models import LogEntry, ADDITION, CHANGE
from django.contrib.contenttypes.models import ContentType
from .serializers import EmployeeAdminSerializer, AttendanceAdminSerializer, LeaveAdminSerializer, OvertimeAdminSerializer
from django.utils import timezone
from django.db.models import Q

@api_view(['GET'])
@permission_classes([IsHRorManager])
def admin_global_search(request):
    query = request.GET.get('q', '').strip()
    if not query:
        return Response({'employees': [], 'attendance': [], 'leaves': [], 'qr_sessions': []})

    employees = Employee.objects.filter(
        Q(user__first_name__icontains=query) |
        Q(user__last_name__icontains=query) |
        Q(employee_id__icontains=query) |
        Q(department__icontains=query) |
        Q(role__icontains=query)
    )[:15]

    attendance = Attendance.objects.filter(
        Q(employee__user__first_name__icontains=query) |
        Q(employee__user__last_name__icontains=query) |
        Q(status__icontains=query)
    ).order_by('-date')[:15]

    leaves = LeaveRequest.objects.filter(
        Q(employee__user__first_name__icontains=query) |
        Q(employee__user__last_name__icontains=query) |
        Q(leave_type__icontains=query) |
        Q(status__icontains=query)
    ).order_by('-created_at')[:15]

    qr_sessions = QRSession.objects.filter(
        Q(description__icontains=query) |
        Q(created_by__username__icontains=query) |
        Q(session_type__icontains=query)
    ).order_by('-created_at')[:15]

    return Response({
        'employees': EmployeeAdminSerializer(employees, many=True).data,
        'attendance': AttendanceAdminSerializer(attendance, many=True).data,
        'leaves': LeaveAdminSerializer(leaves, many=True).data,
        'qr_sessions': [{
            'id': qr.id,
            'session_type': qr.session_type,
            'description': qr.description,
            'created_by': qr.created_by.username,
            'created_at': qr.created_at,
            'is_active': qr.is_active
        } for qr in qr_sessions]
    })

class EmployeeAdminViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all().select_related('user').order_by('-created_at')
    serializer_class = EmployeeAdminSerializer
    permission_classes = [IsHRorManager]

    def get_queryset(self):
        qs = super().get_queryset()
        
        # Search (Name, ID, Role)
        query = self.request.query_params.get('search', '').strip()
        if query:
            qs = qs.filter(
                Q(user__first_name__icontains=query) |
                Q(user__last_name__icontains=query) |
                Q(employee_id__icontains=query) |
                Q(role__icontains=query)
            )
            
        # Filter (Role, Department)
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(role__iexact=role)
            
        dept = self.request.query_params.get('department')
        if dept:
            qs = qs.filter(department__icontains=dept)
            
        return qs

class AttendanceAdminViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all().select_related('employee__user').order_by('-date', '-check_in_time')
    serializer_class = AttendanceAdminSerializer
    permission_classes = [IsHRorManager]

    def get_queryset(self):
        qs = super().get_queryset()
        
        # 1. Search (Name, Employee ID, Role, Dept)
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(employee__user__first_name__icontains=search) |
                Q(employee__user__last_name__icontains=search) |
                Q(employee__employee_id__icontains=search) |
                Q(employee__role__icontains=search) |
                Q(employee__department__icontains=search)
            )
            
        # 2. Filter by date
        date = self.request.query_params.get('date')
        if date:
            qs = qs.filter(date=date)
            
        # 3. Filter by status, role, dept
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status__iexact=status_filter)
            
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(employee__role__iexact=role)
            
        dept = self.request.query_params.get('department')
        if dept:
            qs = qs.filter(employee__department__icontains=dept)
            
        return qs

    def perform_create(self, serializer):
        attendance = serializer.save(marked_via='MANUAL')
        LogEntry.objects.create(
            user_id=self.request.user.id,
            content_type_id=ContentType.objects.get_for_model(Attendance).pk,
            object_id=str(attendance.pk),
            object_repr=f"{attendance.employee} - {attendance.date}",
            action_flag=ADDITION,
            change_message=f"Manual Attendance added for {attendance.employee} on {attendance.date}"
        )

    def perform_update(self, serializer):
        attendance = serializer.save(marked_via='MANUAL')
        LogEntry.objects.create(
            user_id=self.request.user.id,
            content_type_id=ContentType.objects.get_for_model(Attendance).pk,
            object_id=str(attendance.pk),
            object_repr=f"{attendance.employee} - {attendance.date}",
            action_flag=CHANGE,
            change_message=f"Manual Attendance updated for {attendance.employee} on {attendance.date}"
        )

class LeaveAdminViewSet(viewsets.ModelViewSet):
    queryset = LeaveRequest.objects.all().select_related('employee__user').order_by('-created_at')
    serializer_class = LeaveAdminSerializer
    permission_classes = [IsHRorManager]

    def get_queryset(self):
        qs = super().get_queryset()
        
        # Search (Name, ID, Dept)
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(employee__user__first_name__icontains=search) |
                Q(employee__user__last_name__icontains=search) |
                Q(employee__employee_id__icontains=search) |
                Q(employee__department__icontains=search)
            )
            
        # Filter (Leave Type, Status)
        leave_type = self.request.query_params.get('leave_type')
        if leave_type:
            qs = qs.filter(leave_type__iexact=leave_type)
            
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status__iexact=status_filter)
            
        return qs

class OvertimeAdminViewSet(viewsets.ModelViewSet):
    queryset = OvertimeRequest.objects.all().order_by('-created_at')
    serializer_class = OvertimeAdminSerializer
    permission_classes = [IsHRorManager]

@api_view(['POST'])
@permission_classes([IsHRorManager])
def approve_leave(request, pk):
    try:
        leave = LeaveRequest.objects.get(pk=pk)
        leave.status = 'APPROVED'
        leave.approved_by = request.user
        leave.approved_at = timezone.now()
        leave.save()
        
        from datetime import timedelta
        current_date = leave.start_date
        while current_date <= leave.end_date:
            if current_date.weekday() < 5:  # Mon-Fri
                Attendance.objects.update_or_create(
                    employee=leave.employee,
                    date=current_date,
                    defaults={'status': 'LEAVE', 'marked_via': 'MANUAL'}
                )
            current_date += timedelta(days=1)
            
        Notification.objects.create(
            recipient=leave.employee.user,
            message=f"Your leave request from {leave.start_date} to {leave.end_date} has been approved.",
            notif_type='leave'
        )
        
        LogEntry.objects.create(
            user_id=request.user.id,
            content_type_id=ContentType.objects.get_for_model(LeaveRequest).pk,
            object_id=str(leave.pk),
            object_repr=f"Leave {leave.id}",
            action_flag=CHANGE,
            change_message=f"Leave approved for {leave.employee.user.username}"
        )

        # Audit Log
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
            
        return Response({'status': 'Leave approved'})
    except LeaveRequest.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

@api_view(['POST'])
@permission_classes([IsHRorManager])
def reject_leave(request, pk):
    try:
        leave = LeaveRequest.objects.get(pk=pk)
        leave.status = 'REJECTED'
        leave.save()
        return Response({'status': 'Leave rejected'})
    except LeaveRequest.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

@api_view(['POST'])
@permission_classes([IsHRorManager])
def approve_overtime(request, pk):
    try:
        overtime = OvertimeRequest.objects.get(pk=pk)
        overtime.status = 'APPROVED'
        overtime.approved_by = request.user
        overtime.approved_at = timezone.now()
        overtime.save()
        
        # update attendance
        attendance, created = Attendance.objects.get_or_create(
            employee=overtime.employee,
            date=overtime.date,
            defaults={'status': 'PRESENT', 'marked_via': 'MANUAL'}
        )
        attendance.overtime_hours = overtime.hours
        attendance.overtime_status = 'APPROVED'
        attendance.save()
        
        Notification.objects.create(
            recipient=overtime.employee.user,
            message=f"Your overtime request for {overtime.hours} on {overtime.date} has been approved.",
            notif_type='overtime'
        )
            
        return Response({'status': 'Overtime approved'})
    except OvertimeRequest.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

@api_view(['POST'])
@permission_classes([IsHRorManager])
def reject_overtime(request, pk):
    try:
        overtime = OvertimeRequest.objects.get(pk=pk)
        overtime.status = 'REJECTED'
        overtime.save()
        return Response({'status': 'Overtime rejected'})
    except OvertimeRequest.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

@api_view(['GET'])
@permission_classes([IsHRorManager])
def dashboard_stats(request):
    date_str = request.GET.get('date')
    if date_str:
        try:
            from datetime import datetime
            today = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            today = timezone.now().date()
    else:
        today = timezone.now().date()
    
    total_employees = Employee.objects.count()
    present_today = Attendance.objects.filter(date=today, status__in=['Present', 'PRESENT']).count()
    on_leave_today = LeaveRequest.objects.filter(start_date__lte=today, end_date__gte=today, status__in=['Approved', 'APPROVED']).count()
    late_today = Attendance.objects.filter(date=today, status__in=['Late', 'LATE']).count()
    absent_today = max(0, total_employees - (present_today + on_leave_today))
    
    # Combined pending: Leave + Overtime
    pending_leaves = LeaveRequest.objects.filter(status__in=['Pending', 'PENDING']).count()
    pending_overtimes = OvertimeRequest.objects.filter(status__in=['Pending', 'PENDING']).count()
    
    attendance_rate = 0
    if total_employees > 0:
        attendance_rate = round((present_today / total_employees) * 100, 1)

    return Response({
        'total_employees': total_employees,
        'present_today':   present_today,
        'on_leave_today':  on_leave_today,
        'late_today':      late_today,
        'absent_today':    absent_today,
        'pending_requests': pending_leaves + pending_overtimes,
        'attendance_rate': attendance_rate,
    })


@api_view(['GET'])
@permission_classes([IsHRorManager])
def employee_stats(request):
    """
    Counts for Employee Management cards.
    """
    total = Employee.objects.count()
    active = Employee.objects.filter(is_active=True).count()
    inactive = Employee.objects.filter(is_active=False).count()
    
    return Response({
        'total': total,
        'active': active,
        'inactive': inactive,
    })


@api_view(['GET'])
@permission_classes([IsHRorManager])
def holiday_stats(request):
    """
    Counts for Holiday Calendar cards.
    """
    from apps.accounts.models import Holiday
    today = timezone.now().date()
    
    public = Holiday.objects.filter(holiday_type=Holiday.TYPE_PUBLIC).count()
    optional = Holiday.objects.filter(holiday_type=Holiday.TYPE_OPTIONAL).count()
    upcoming = Holiday.objects.filter(date__gte=today, date__lte=today + timezone.timedelta(days=4)).count()
    
    return Response({
        'total_holidays': public + optional,
        'public_holidays': public,
        'optional_days': optional,
        'upcoming': upcoming,
    })


@api_view(['GET'])
@permission_classes([IsHRorManager])
def audit_log_stats(request):
    """
    Counts for Audit Log cards.
    """
    from apps.admin_backend.models import AuditLog
    today = timezone.now().date()
    
    total = AuditLog.objects.count()
    logins = AuditLog.objects.filter(action=AuditLog.ACTION_LOGIN, created_at__date=today).count()
    qr_starts = AuditLog.objects.filter(action=AuditLog.ACTION_QR_START, created_at__date=today).count()
    approvals = AuditLog.objects.filter(action=AuditLog.ACTION_LEAVE_APPROVE, created_at__date=today).count()
    
    return Response({
        'total': total,
        'logins': logins,
        'qr_starts': qr_starts,
        'approvals': approvals,
    })

@api_view(['GET'])
@permission_classes([IsHRorManager])
def admin_dashboard_analytics(request):
    today = timezone.now().date()
    
    total_employee = Employee.objects.count()
    present_today = Attendance.objects.filter(date=today, status__in=['Present', 'PRESENT', 'LATE', 'Late']).count()
    # Late is also mathematically counted in "Present" usually, or strictly just 'Present' string
    present_today = Attendance.objects.filter(date=today).exclude(status__in=['Absent', 'ABSENT', 'LEAVE', 'Leave']).count()
    on_leave = LeaveRequest.objects.filter(start_date__lte=today, end_date__gte=today, status='APPROVED').count()
    late = Attendance.objects.filter(date=today, status__in=['Late', 'LATE']).count()
    pending = LeaveRequest.objects.filter(status='PENDING').count() + OvertimeRequest.objects.filter(status='PENDING').count()

    return Response({
        'total_employee': total_employee,
        'present_today': present_today,
        'on_leave': on_leave,
        'late': late,
        'pending': pending
    })

@api_view(['GET'])
@permission_classes([IsHRorManager])
def monthly_attendance_trend(request):
    import calendar
    today = timezone.now().date()
    
    data = []
    # Build timeline of exactly the last 12 months recursively backing up iteratively.
    for i in range(11, -1, -1):
        year = today.year
        month = today.month - i
        while month <= 0:
            month += 12
            year -= 1
            
        count = Attendance.objects.filter(
            date__year=year,
            date__month=month,
            status__in=['Present', 'PRESENT', 'LATE', 'Late']
        ).count()
        
        data.append({
            'month': calendar.month_abbr[month],
            'attendance_count': count
        })
        
    return Response(data)

@api_view(['GET'])
@permission_classes([IsHRorManager])
def absent_list_today(request):
    today = timezone.now().date()
    absences = Attendance.objects.filter(date=today, status__in=['Absent', 'ABSENT']).select_related('employee__user')
    data = []
    for att in absences:
        data.append({
            'name': att.employee.user.get_full_name() or att.employee.user.username,
            'department': att.employee.department,
            'status': 'Absent',
            'employee_id': att.employee.employee_id
        })
    return Response(data)

from datetime import timedelta

@api_view(['GET'])
@permission_classes([IsHRorManager])
def leave_calendar_feed(request):
    today = timezone.now().date()
    # Fetch leaves from today to next 30 days
    future = today + timedelta(days=30)
    
    leaves = LeaveRequest.objects.filter(
        status='APPROVED',
        end_date__gte=today,
        start_date__lte=future
    ).select_related('employee__user').order_by('start_date')
    
    data = []
    for leave in leaves:
        data.append({
            'id': leave.id,
            'name': leave.employee.user.get_full_name() or leave.employee.user.username,
            'department': leave.employee.department,
            'leave_type': leave.get_leave_type_display(),
            'start_date': leave.start_date.isoformat(),
            'end_date': leave.end_date.isoformat(),
            'duration': leave.duration,
            'is_currently_active': leave.start_date <= today <= leave.end_date
        })
    return Response(data)

# QR Session logic moved to advanced_attendance module

import csv
from django.http import HttpResponse

@api_view(['GET'])
@permission_classes([IsHRorManager])
def export_attendance_csv(request):
    """
    GET /api/admin/attendance/export/
    
    Exports all filtered attendance data to a CSV file.
    """
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="attendance_report.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Employee', 'Employee ID', 'Department', 'Date', 'Check In', 'Check Out', 'Status'])
    
    queryset = Attendance.objects.all().select_related('employee__user').order_by('-date')
    
    search = request.query_params.get('search', '').strip()
    if search:
        queryset = queryset.filter(
            Q(employee__user__first_name__icontains=search) |
            Q(employee__user__last_name__icontains=search) |
            Q(employee__employee_id__icontains=search)
        )
    date_filter = request.query_params.get('date')
    if date_filter:
        queryset = queryset.filter(date=date_filter)
    status_filter = request.query_params.get('status')
    if status_filter:
        queryset = queryset.filter(status__iexact=status_filter)

    for att in queryset:
        writer.writerow([
            att.employee.user.get_full_name() or att.employee.user.username,
            att.employee.employee_id,
            att.employee.department,
            att.date.strftime('%Y-%m-%d'),
            att.check_in_time.strftime('%H:%M') if att.check_in_time else '-',
            att.check_out_time.strftime('%H:%M') if att.check_out_time else '-',
            att.status.capitalize()
        ])
    return response


# ─── Leave Reporting ──────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsHRorManager])
def leave_report_stats(request):
    """
    GET /api/admin/leaves/report/
    
    Summary cards for leave requests.
    """
    return Response({
        'total_requests': LeaveRequest.objects.count(),
        'pending':        LeaveRequest.objects.filter(status='PENDING').count(),
        'approved':       LeaveRequest.objects.filter(status='APPROVED').count(),
        'rejected':       LeaveRequest.objects.filter(status='REJECTED').count(),
    })


@api_view(['GET'])
@permission_classes([IsHRorManager])
def export_leaves_csv(request):
    """
    GET /api/admin/leaves/export/
    """
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="leave_report.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Employee', 'Type', 'Start Date', 'End Date', 'Duration', 'Status', 'Applied At'])
    
    queryset = LeaveRequest.objects.all().select_related('employee__user').order_by('-created_at')
    
    for lr in queryset:
        writer.writerow([
            lr.employee.user.get_full_name() or lr.employee.user.username,
            lr.get_leave_type_display(),
            lr.start_date.strftime('%Y-%m-%d'),
            lr.end_date.strftime('%Y-%m-%d'),
            lr.duration,
            lr.status.capitalize(),
            lr.created_at.strftime('%Y-%m-%d %H:%M')
        ])
    return response


# ─── Holiday Management ──────────────────────────────────────────

from .serializers import HolidayAdminSerializer
from apps.accounts.models import Holiday

class HolidayAdminViewSet(viewsets.ModelViewSet):
    queryset = Holiday.objects.all().order_by('-date')
    serializer_class = HolidayAdminSerializer
    permission_classes = [IsHRorManager]


# ─── Audit Log ──────────────────────────────────────────────────

from apps.admin_backend.models import AuditLog
from .serializers import AuditLogSerializer

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET /api/admin/audit-logs/
    """
    queryset = AuditLog.objects.all().select_related('user').order_by('-created_at')
    serializer_class = AuditLogSerializer
    permission_classes = [IsHRorManager]

    def get_queryset(self):
        qs = super().get_queryset()
        
        # Search (User, target, details)
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(user__username__icontains=search) |
                Q(target__icontains=search) |
                Q(details__icontains=search)
            )
            
        # Filter by Action
        action = self.request.query_params.get('action')
        if action:
            qs = qs.filter(action__iexact=action)
            
        return qs


@api_view(['GET'])
@permission_classes([IsHRorManager])
def export_audit_logs_csv(request):
    """
    GET /api/admin/audit-logs/export/
    """
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="audit_log_export.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Timestamp', 'Admin', 'Action', 'Target', 'Details', 'IP Address'])
    
    queryset = AuditLog.objects.all().select_related('user').order_by('-created_at')
    
    for log in queryset:
        writer.writerow([
            log.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            log.user.username,
            log.action,
            log.target,
            log.details,
            log.ip_address or '-'
        ])
    return response

@api_view(['GET'])
@permission_classes([IsHRorManager])
def qr_dashboard_stats(request):
    """
    GET /api/admin/qr-dashboard/
    """
    today = timezone.now().date()
    total_sessions = QRSession.objects.count()
    today_scans = Attendance.objects.filter(date=today, marked_via='QR').count()
    
    # Mocking or simplified logic for average duration
    avg_duration = "15 min"
    
    recent = QRSession.objects.all().order_by('-created_at')[:5]
    recent_data = []
    for s in recent:
        recent_data.append({
            'id': s.id,
            'type': s.session_type,
            'created_at': s.created_at,
            'is_active': s.is_active
        })
        
    return Response({
        'total_sessions': total_sessions,
        'today_scans': today_scans,
        'avg_duration': avg_duration,
        'recent_sessions': recent_data
    })

@api_view(['GET'])
@permission_classes([IsHRorManager])
def leave_distribution_stats(request):
    """
    GET /api/admin/leave-distribution/
    """
    from django.db.models import Count
    dist = LeaveRequest.objects.values('leave_type').annotate(count=Count('id'))
    
    type_map = {
        'ANNUAL': 'Annual',
        'SICK': 'Sick',
        'PERSONAL': 'Personal',
        'MATERNITY': 'Maternity',
        'PATERNITY': 'Paternity',
        'UNPAID': 'Unpaid',
        'OTHER': 'Other'
    }
    
    data = []
    for item in dist:
        data.append({
            'type': type_map.get(item['leave_type'], item['leave_type']),
            'count': item['count']
        })
        
    return Response(data)
