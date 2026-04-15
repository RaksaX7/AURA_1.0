from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login
from django.contrib.auth import logout
from .form import LoginForm
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.utils import timezone
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.views import View
import json
from datetime import timedelta

from .models import Attendance, Employee, QRSession


def role_required(allowed_roles):
    """Decorator to restrict access based on user role"""
    def decorator(view_func):
        def wrapper(request, *args, **kwargs):
            if not request.user.is_authenticated:
                return redirect('login')
            
            try:
                employee = request.user.employee
                if employee.role not in allowed_roles:
                    messages.error(request, 'You do not have permission to access this page.')
                    return redirect('dashboard')
            except Employee.DoesNotExist:
                messages.error(request, 'Employee profile not found.')
                return redirect('dashboard')
            
            return view_func(request, *args, **kwargs)
        return wrapper
    return decorator


def login_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
    
    if request.method == 'POST':
        form = LoginForm(request, data=request.POST)
        if form.is_valid():
            username = form.cleaned_data.get('username')
            password = form.cleaned_data.get('password')
            user = authenticate(request, username=username, password=password)
            if user is not None:
                login(request, user)
                messages.success(request, f'Welcome {user.username}!')
                return redirect('dashboard')
            else:
                messages.error(request, 'Invalid username or password')
        else:
            messages.error(request, 'Invalid username or password')
    else:
        form = LoginForm()
    return render(request, 'accounts/login.html', {'form': form})

@login_required
def logout_view(request):
    logout(request)
    return redirect('login')


@login_required
def dashboard_view(request):
    """Role-based dashboard view with proper template separation"""
    today = timezone.localdate()
    
    # Get employee profile
    try:
        employee = request.user.employee
        user_role = employee.role
    except Employee.DoesNotExist:
        # Create employee profile if it doesn't exist
        employee = Employee.objects.create(user=request.user, role=Employee.ROLE_USER)
        user_role = Employee.ROLE_USER

    # Base attendance data
    today_attendance = Attendance.objects.filter(date=today)
    present_count = today_attendance.filter(status=Attendance.STATUS_PRESENT).count()
    absent_count = today_attendance.filter(status=Attendance.STATUS_ABSENT).count()
    late_count = today_attendance.filter(status=Attendance.STATUS_LATE).count()
    leave_count = today_attendance.filter(status=Attendance.STATUS_LEAVE).count()

    # Base context for all roles
    context = {
        "user": request.user,
        "employee": employee,
        "user_role": user_role,
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "leave_count": leave_count,
    }
    
    # Route to appropriate dashboard based on role
    if user_role == Employee.ROLE_ADMIN:
        # Admin dashboard
        total_employees = Employee.objects.count()
        context.update({
            'total_employees': total_employees,
            'active_sessions': QRSession.objects.filter(is_active=True).count(),
        })
        return render(request, 'accounts/dashboard_admin.html', context)
        
    elif user_role == Employee.ROLE_HR:
        # HR dashboard (can reuse admin template with HR-specific data)
        dept_employees = Employee.objects.filter(department=employee.department)
        context.update({
            'dept_employees': dept_employees.count(),
            'dept_attendance': today_attendance.filter(employee__department=employee.department).count(),
            'total_employees': Employee.objects.count(),  # HR can see total too
            'active_sessions': QRSession.objects.filter(is_active=True).count(),
        })
        return render(request, 'accounts/dashboard_admin.html', context)
        
    elif user_role == Employee.ROLE_CEO:
        # CEO dashboard (similar to admin but focused on high-level metrics)
        total_employees = Employee.objects.count()
        context.update({
            'total_employees': total_employees,
            'attendance_rate': (present_count / total_employees * 100) if total_employees > 0 else 0,
            'active_sessions': QRSession.objects.filter(is_active=True).count(),
        })
        return render(request, 'accounts/dashboard_admin.html', context)
        
    else:
        # Regular employee dashboard (user dashboard with QR scanner)
        user_today_attendance = Attendance.objects.filter(employee=employee, date=today).first()
        
        # Calculate week stats (last 7 days including today)
        week_start = today - timedelta(days=6)
        week_attendance = Attendance.objects.filter(
            employee=employee,
            date__range=[week_start, today]
        )
        week_stats = {
            'present': week_attendance.filter(status=Attendance.STATUS_PRESENT).count(),
            'late': week_attendance.filter(status=Attendance.STATUS_LATE).count(),
            'absent': week_attendance.filter(status=Attendance.STATUS_ABSENT).count(),
            'total': 7  # Total working days in week
        }
        
        context.update({
            'today_attendance': user_today_attendance,
            'last_attendance': Attendance.objects.filter(employee=employee).exclude(date=today).first(),
            'week_stats': week_stats,
        })
        return render(request, 'accounts/dashboard_user.html', context)


@login_required
def employees_view(request):
    """Employee management view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        employee = Employee.objects.create(user=request.user, role=Employee.ROLE_USER)
    
    # Role-based filtering
    if employee.role == Employee.ROLE_ADMIN:
        employees = Employee.objects.all()
    elif employee.role == Employee.ROLE_HR:
        employees = Employee.objects.filter(department=employee.department)
    else:
        employees = Employee.objects.none()
    
    context = {
        "user": request.user,
        "employee": employee,
        "employees": employees,
        "departments": Employee.objects.values_list('department', flat=True).distinct()
    }
    return render(request, 'accounts/employees.html', context)


@login_required
def attendance_view(request):
    """Attendance records view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        employee = Employee.objects.create(user=request.user, role=Employee.ROLE_USER)
    
    # Get attendance data based on role
    if employee.role == Employee.ROLE_ADMIN:
        attendance_records = Attendance.objects.all().order_by('-date', '-time')
    elif employee.role == Employee.ROLE_HR:
        attendance_records = Attendance.objects.filter(employee__department=employee.department).order_by('-date', '-time')
    else:
        attendance_records = Attendance.objects.filter(employee=employee).order_by('-date', '-time')
    
    # Get date range filter
    from_date = request.GET.get('from_date')
    to_date = request.GET.get('to_date')
    
    if from_date:
        attendance_records = attendance_records.filter(date__gte=from_date)
    if to_date:
        attendance_records = attendance_records.filter(date__lte=to_date)
    
    context = {
        "user": request.user,
        "employee": employee,
        "attendance_records": attendance_records,
        "from_date": from_date,
        "to_date": to_date,
    }
    return render(request, 'accounts/attendance.html', context)


@login_required
def reports_view(request):
    return render(request, 'accounts/reports.html', {'user': request.user})


@login_required
def admin_view(request):
    return render(request, 'accounts/admin.html', {'user': request.user})


@login_required
def user_dashboard_view(request):
    """User dashboard with QR code scanning functionality"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found. Please contact administrator.')
        return redirect('dashboard')
    
    # Check if user has already marked attendance today
    today = timezone.localdate()
    today_attendance = Attendance.objects.filter(employee=employee, date=today).first()
    
    # Get this week's attendance stats
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    week_attendance = Attendance.objects.filter(
        employee=employee, 
        date__range=[week_start, week_end]
    )
    
    week_stats = {
        'present': week_attendance.filter(status=Attendance.STATUS_PRESENT).count(),
        'late': week_attendance.filter(status=Attendance.STATUS_LATE).count(),
        'total': week_attendance.count()
    }
    
    # Get last attendance record (excluding today)
    last_attendance = Attendance.objects.filter(
        employee=employee
    ).exclude(date=today).order_by('-date').first()
    
    context = {
        'user': request.user,
        'employee': employee,
        'today_attendance': today_attendance,
        'week_stats': week_stats,
        'last_attendance': last_attendance,
    }
    return render(request, 'accounts/user_dashboard_v2.html', context)


@login_required
def qr_scan_view(request, session_token):
    """Handle QR code scan and mark attendance"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'error': 'Employee profile not found'}, status=400)
    
    # Validate QR session
    try:
        qr_session = QRSession.objects.get(session_token=session_token, is_active=True)
        if qr_session.is_expired():
            return JsonResponse({'error': 'QR session has expired'}, status=400)
    except QRSession.DoesNotExist:
        return JsonResponse({'error': 'Invalid QR session'}, status=400)
    
    # Check if already marked attendance today
    today = timezone.localdate()
    if Attendance.objects.filter(employee=employee, date=today).exists():
        return JsonResponse({'error': 'Attendance already marked for today'}, status=400)
    
    # Mark attendance
    now = timezone.localtime()
    attendance = Attendance.objects.create(
        employee=employee,
        date=today,
        time=now.time(),
        status=Attendance.STATUS_PRESENT,
        marked_via='QR',
        qr_session=qr_session
    )
    
    return JsonResponse({
        'success': True,
        'message': 'Attendance marked successfully!',
        'attendance': {
            'date': str(attendance.date),
            'time': str(attendance.time),
            'status': attendance.status
        }
    })


@login_required
@role_required([Employee.ROLE_ADMIN, Employee.ROLE_HR])
def generate_qr_session(request):
    """Generate new QR session - restricted to Admin and HR roles"""
    if request.method == 'POST':
        data = json.loads(request.body)
        description = data.get('description', '')
        
        qr_session = QRSession.objects.create(
            created_by=request.user,
            description=description
        )
        
        qr_url = request.build_absolute_uri(f'/qr-scan/{qr_session.session_token}/')
        
        # Also create a simple text version for direct scanning
        qr_text = str(qr_session.session_token)
        
        return JsonResponse({
            'success': True,
            'session_token': str(qr_session.session_token),
            'qr_url': qr_url,
            'qr_text': qr_text,  # Simple text version for direct scanning
            'expires_at': qr_session.expires_at.isoformat()
        })
    
    return JsonResponse({'error': 'Invalid request method'}, status=405)


        return wrapper
    return decorator


@login_required
@role_required([Employee.ROLE_ADMIN, Employee.ROLE_HR])
def admin_attendance_view(request):
    """Admin view for live attendance tracking - restricted to Admin and HR roles"""
    if not request.user.is_staff:
        return redirect('dashboard')
    
    # Get today's attendance
    today = timezone.localdate()
    today_attendance = Attendance.objects.filter(date=today).select_related('employee__user')
    
    # Get attendance statistics
    total_employees = Employee.objects.count()
    present_today = today_attendance.filter(status=Attendance.STATUS_PRESENT).count()
    late_today = today_attendance.filter(status=Attendance.STATUS_LATE).count()
    absent_today = total_employees - present_today - late_today
    
    context = {
        'user': request.user,
        'attendance_records': today_attendance,
        'stats': {
            'total_employees': total_employees,
            'present_today': present_today,
            'late_today': late_today,
            'absent_today': absent_today,
        }
    }
    return render(request, 'accounts/admin_attendance_v2.html', context)


@login_required
@role_required([Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_CEO])
def get_live_attendance(request):
    """API endpoint for live attendance updates - restricted to Admin, HR, and CEO roles"""
    today = timezone.localdate()
    attendance_records = Attendance.objects.filter(date=today).select_related('employee__user')
    
    data = []
    for record in attendance_records:
        data.append({
            'user': record.employee.user.get_full_name() or record.employee.user.username,
            'employee_id': record.employee.employee_id,
            'date': str(record.date),
            'time': str(record.time),
            'status': record.status,
            'marked_via': record.marked_via
        })
    
    return JsonResponse({'attendance': data})
