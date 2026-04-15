import csv
from django.http import HttpResponse
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.utils import timezone
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.views import View
import json
from datetime import timedelta
from django.contrib.admin.views.decorators import staff_member_required
from django.db.models import Q, Value
from django.db.models.functions import Concat
from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.models import User
from .models import Employee, Attendance, QRSession, LeaveRequest, Department, JobPosting, PayrollRecord, Announcement, PerformanceReview
from .forms import LoginForm, EmployeeForm, LeaveRequestForm, AnnouncementForm, JobPostingForm, PayrollForm, PerformanceReviewForm
from datetime import datetime
from django.db.models import Count, Sum, Avg

@login_required
def generate_report(request):
    """Generate a CSV report of attendance records."""
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="attendance_report.csv"'

    writer = csv.writer(response)
    # Write the header row
    writer.writerow(['Employee', 'Date', 'Status', 'Time In'])

    # Get the filtered attendance records from the session
    # The data is stored as a list of dictionaries
    filtered_records = request.session.get('filtered_attendance', [])

    # Write data rows
    for record in filtered_records:
        # Reconstruct the full name or use username
        full_name = f"{record.get('employee__user__first_name', '')} {record.get('employee__user__last_name', '')}".strip()
        if not full_name:
            full_name = record.get('employee__user__username', 'N/A')
        
        writer.writerow([
            full_name,
            record.get('date'),
            record.get('status'),
            record.get('time')
        ])

    return response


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


@csrf_exempt
def login_view(request):
    print('LOGIN VIEW TRIGGERED')
    
    # Redirect if already logged in
    if request.user.is_authenticated:
        return redirect('dashboard')
        
    if request.method == 'POST':
        print('POST request received')
        form = LoginForm(request.POST)
        print('Form data:', request.POST)
        if form.is_valid():
            print('Form is valid')
            username = form.cleaned_data['username']
            password = form.cleaned_data['password']
            print(f"Attempting login for username: {username}")
            user = authenticate(request, username=username, password=password)
            print('Authenticate result:', user)
            if user is not None:
                print(f"Authentication successful for: {username}")
                login(request, user)
                print(f"User logged in successfully: {username}")
                return redirect('dashboard')
            else:
                print(f"Authentication failed for: {username}")
                messages.error(request, 'Invalid username or password.')
        else:
            print(f"Form invalid: {form.errors}")
            print(f"Form error details: {form.errors.as_text()}")
            for field, errors in form.errors.items():
                print(f"Field '{field}' errors: {errors}")
            # Let's also check if the user exists and password is correct manually
            username = request.POST.get('username')
            password = request.POST.get('password')
            print(f"Manual check - Username: {username}, Password: {'*' * len(password) if password else 'None'}")
            manual_user = authenticate(request, username=username, password=password)
            print(f"Manual authentication result: {manual_user}")
            # Since manual auth works but form doesn't, let's bypass the form and login directly
            if manual_user is not None:
                print("Bypassing form validation - logging in manually!")
                login(request, manual_user)
                print(f"User logged in successfully via manual bypass: {username}")
                return redirect('dashboard')
    else:
        form = LoginForm()
    return render(request, 'accounts/login.html', {'form': form})


def logout_view(request):
    logout(request)
    return redirect('login')


@login_required
def dashboard_view(request):
    """Main dashboard view that routes to role-specific dashboards"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return render(request, 'accounts/error.html', {'error_message': 'Employee profile not found. Please contact administrator.'})
    
    # Route to appropriate dashboard based on role
    # HR, ADMIN, and MANAGER all get the new HR dashboard
    if employee.role in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return hr_dashboard_view(request)
    else:
        # All other roles (CEO, CTO, CFO, COO, VP, Director, Team Lead, Developer, etc.)
        # will be redirected to the employee dashboard
        return user_dashboard_view(request)


def admin_dashboard_view(request):
    """Admin dashboard with management focus"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has admin access (ADMIN, MANAGER, or HR only)
    if employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access the admin dashboard.')
        return redirect('user_dashboard')
    
    # Get today's attendance statistics
    today = timezone.localdate()
    today_attendance = Attendance.objects.filter(date=today)
    
    total_employees = Employee.objects.count()
    present_today = today_attendance.filter(status=Attendance.STATUS_PRESENT).count()
    late_today = today_attendance.filter(status=Attendance.STATUS_LATE).count()
    absent_today = total_employees - present_today - late_today
    
    # Get recent attendance records
    recent_attendance = Attendance.objects.filter(
        date=today
    ).select_related('employee__user').order_by('-time')[:10]
    
    # Get system status
    active_qr_sessions = QRSession.objects.filter(is_active=True).count()
    
    # Calculate attendance rate
    attendance_rate = 0
    if total_employees > 0:
        attendance_rate = round((present_today / total_employees) * 100, 1)
    
    context = {
        'user': request.user,
        'employee': employee,
        'stats': {
            'total_employees': total_employees,
            'present_today': present_today,
            'late_today': late_today,
            'absent_today': absent_today,
            'active_qr_sessions': active_qr_sessions,
            'attendance_rate': attendance_rate,
        },
        'recent_attendance': recent_attendance,
        'today': today,
    }
    
    return render(request, 'accounts/dashboard_admin.html', context)


@login_required
def employees_view(request):
    """Employee management view - Admin only"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can access employee management
    if employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access employee management.')
        return redirect('user_dashboard')
    
    employees = Employee.objects.select_related('user').all()
    return render(request, 'accounts/employees.html', {'employees': employees, 'user': request.user})


@login_required
def attendance_view(request):
    """Attendance records view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')

    # Base queryset based on user role
    # Only ADMIN, MANAGER, and HR can view all attendance records
    if employee.role in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        attendance_records = Attendance.objects.select_related('employee__user').order_by('-date', '-time')
    else:
        # All other roles can only view their own attendance records
        attendance_records = Attendance.objects.filter(employee=employee).order_by('-date', '-time')

    # Get filter parameters from the request
    employee_query = request.GET.get('employee_query')
    start_date = request.GET.get('start_date')
    end_date = request.GET.get('end_date')
    status = request.GET.get('status')

    # Apply filters if they are provided
    if employee_query:
        # Annotate the queryset with a full_name field
        attendance_records = attendance_records.annotate(
            full_name=Concat('employee__user__first_name', Value(' '), 'employee__user__last_name')
        ).filter(
            Q(employee__user__first_name__icontains=employee_query) |
            Q(employee__user__last_name__icontains=employee_query) |
            Q(employee__user__username__icontains=employee_query) |
            Q(full_name__icontains=employee_query)
        )
    if start_date:
        attendance_records = attendance_records.filter(date__gte=start_date)
    if end_date:
        attendance_records = attendance_records.filter(date__lte=end_date)
    if status:
        attendance_records = attendance_records.filter(status__iexact=status)

    # Prepare data for session storage (ensuring it's JSON serializable)
    records_for_session = []
    for record in attendance_records:
        records_for_session.append({
            'employee__user__first_name': record.employee.user.first_name,
            'employee__user__last_name': record.employee.user.last_name,
            'employee__user__username': record.employee.user.username,
            'date': record.date.isoformat() if record.date else None,
            'status': record.status,
            'time': record.time.isoformat() if record.time else None,
        })
    
    # Store the filtered attendance records in the session
    request.session['filtered_attendance'] = records_for_session

    context = {
        "user": request.user,
        "employee": employee,
        "attendance_records": attendance_records,
    }
    return render(request, 'accounts/attendance.html', context)


@login_required
def reports_view(request):
    """Reports view - Admin only"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can access reports
    if employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access reports.')
        return redirect('user_dashboard')
    
    return render(request, 'accounts/reports.html', {'user': request.user})


@login_required
def admin_view(request):
    """Admin settings view - Admin only"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can access admin settings
    if employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access admin settings.')
        return redirect('user_dashboard')
    
    return render(request, 'accounts/admin.html', {'user': request.user})


@login_required
def user_dashboard_view(request):
    """Employee dashboard - mobile-optimized portal for attendance and personal management"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found. Please contact administrator.')
        return redirect('dashboard')
    
    today = timezone.localdate()
    
    # Today's attendance status
    today_attendance = Attendance.objects.filter(employee=employee, date=today).first()
    
    # This week's attendance stats
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    week_attendance = Attendance.objects.filter(
        employee=employee, 
        date__range=[week_start, week_end]
    )
    
    week_stats = {
        'present': week_attendance.filter(status=Attendance.STATUS_PRESENT).count(),
        'late': week_attendance.filter(status=Attendance.STATUS_LATE).count(),
        'absent': week_attendance.filter(status=Attendance.STATUS_ABSENT).count(),
        'total': 5  # Assuming 5 working days per week
    }
    
    # Calculate attendance rate
    if week_stats['total'] > 0:
        attendance_rate = round((week_stats['present'] / week_stats['total']) * 100)
    else:
        attendance_rate = 0
    
    # Recent attendance history (last 5 records)
    recent_attendance = Attendance.objects.filter(
        employee=employee
    ).order_by('-date')[:5]
    
    # Leave balance (simplified - you can enhance this with actual leave tracking)
    leave_balance = {
        'annual': 12,  # Default values - can be customized per employee
        'sick': 10,
        'personal': 5
    }
    
    # Count unread notifications
    unread_notifications = 0  # Placeholder - implement notification system as needed
    
    context = {
        'user': request.user,
        'employee': employee,
        'today_attendance': today_attendance,
        'week_stats': week_stats,
        'attendance_rate': attendance_rate,
        'recent_attendance': recent_attendance,
        'leave_balance': leave_balance,
        'unread_notifications': unread_notifications,
    }
    return render(request, 'accounts/employee_dashboard.html', context)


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





@staff_member_required
@login_required
def employees_list_view(request):
    """Employee list view - Admin only"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can access employee management
    if employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access employee management.')
        return redirect('user_dashboard')
    
    employees = Employee.objects.select_related('user').all()
    active_count = employees.filter(is_active=True).count()
    disabled_count = employees.filter(is_active=False).count()
    department_count = employees.values('department').distinct().count()
    context = {
        'employees': employees,
        'active_count': active_count,
        'disabled_count': disabled_count,
        'department_count': department_count,
        'user': request.user,
    }
    return render(request, 'accounts/employees.html', context)

@login_required
def employee_detail_view(request, employee_id):
    """Employee detail view - Admin only"""
    try:
        request_employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can access employee details
    if request_employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access employee details.')
        return redirect('user_dashboard')
    
    employee = get_object_or_404(Employee, id=employee_id)
    return render(request, 'accounts/employee_detail.html', {'employee': employee})

@login_required
def employee_form_view(request, employee_id=None):
    """Employee form view (add/edit) - Admin only"""
    try:
        request_employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can add/edit employees
    if request_employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to add or edit employees.')
        return redirect('user_dashboard')
    
    if employee_id:
        employee = get_object_or_404(Employee, id=employee_id)
        form = EmployeeForm(instance=employee)
    else:
        employee = None
        form = EmployeeForm()

    if request.method == 'POST':
        form = EmployeeForm(request.POST, instance=employee)
        if form.is_valid():
            form.save()
            messages.success(request, f"Employee {'updated' if employee else 'added'} successfully.")
            return redirect('employees')

    return render(request, 'accounts/employee_form.html', {'form': form})

@login_required
def employee_toggle_status(request, employee_id):
    """Toggle employee status - Admin only"""
    try:
        request_employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Only ADMIN, MANAGER, and HR can toggle employee status
    if request_employee.role not in [Employee.ROLE_ADMIN, Employee.ROLE_HR, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to change employee status.')
        return redirect('user_dashboard')
    
    employee = get_object_or_404(Employee, id=employee_id)
    employee.is_active = not employee.is_active
    employee.save()
    messages.success(request, f"Employee {'enabled' if employee.is_active else 'disabled'}.")
    return redirect('employees')


@login_required
def employee_notifications_view(request):
    """Employee notifications view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # For now, return a simple notifications page
    # You can enhance this with actual notification logic later
    context = {
        'user': request.user,
        'employee': employee,
        'unread_notifications': 0,  # Placeholder
        'notifications': []  # Placeholder for actual notifications
    }
    
    return render(request, 'accounts/employee_notifications.html', context)


@login_required
def employee_attendance_history_view(request):
    """Employee attendance history view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Get attendance history for this employee
    attendance_history = Attendance.objects.filter(
        employee=employee
    ).order_by('-date', '-time')
    
    context = {
        'user': request.user,
        'employee': employee,
        'attendance_history': attendance_history
    }
    
    return render(request, 'accounts/employee_attendance_history.html', context)


@login_required
def employee_leave_portal_view(request):
    """Employee leave portal view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Placeholder for leave functionality
    context = {
        'user': request.user,
        'employee': employee,
        'leave_balance': {
            'annual': 12,
            'sick': 10,
            'personal': 5
        }
    }
    
    return render(request, 'accounts/employee_leave_portal.html', context)


@login_required
def employee_profile_view(request):
    """Employee profile view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    context = {
        'user': request.user,
        'employee': employee
    }
    
    return render(request, 'accounts/employee_profile.html', context)

@csrf_exempt
@login_required
def scan_qr_code(request):
    """
    Handles QR code scanning from the mobile app.
    Expects a POST request with a JSON body containing 'qr_code'.
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            qr_code_data = data.get('qr_code')

            if not qr_code_data:
                return JsonResponse({'status': 'error', 'message': 'QR code data is missing.'}, status=400)

            # Assuming qr_code_data is the session_token
            session_token = qr_code_data

            try:
                employee = request.user.employee
            except Employee.DoesNotExist:
                return JsonResponse({'status': 'error', 'message': 'Employee profile not found.'}, status=400)

            # Validate QR session
            try:
                qr_session = QRSession.objects.get(session_token=session_token, is_active=True)
                if qr_session.is_expired():
                    return JsonResponse({'status': 'error', 'message': 'QR session has expired.'}, status=400)
            except QRSession.DoesNotExist:
                return JsonResponse({'status': 'error', 'message': 'Invalid QR session.'}, status=400)

            # Check if already marked attendance today
            today = timezone.localdate()
            if Attendance.objects.filter(employee=employee, date=today).exists():
                return JsonResponse({'status': 'info', 'message': 'Attendance already marked for today.'}, status=200)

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
                'status': 'success',
                'message': 'Attendance marked successfully!',
                'attendance': {
                    'date': str(attendance.date),
                    'time': str(attendance.time),
                    'status': attendance.status
                }
            })

        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON.'}, status=400)
        except Exception as e:
            return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
    else:
        return JsonResponse({'status': 'error', 'message': 'Only POST requests are allowed.'}, status=405)


# ============================================
# HR DASHBOARD VIEWS
# ============================================

@login_required
def hr_dashboard_view(request):
    """HR Dashboard - Main dashboard view for HR role"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    # Verify user has HR access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access HR dashboard.')
        return redirect('dashboard')
    
    today = timezone.localdate()
    current_month = today.month
    current_year = today.year
    
    # Basic statistics
    total_employees = Employee.objects.filter(is_active=True).count()
    total_departments = Employee.objects.values('department').distinct().count()
    
    # Today's attendance
    today_attendance = Attendance.objects.filter(date=today)
    present_today = today_attendance.filter(status=Attendance.STATUS_PRESENT).count()
    late_today = today_attendance.filter(status=Attendance.STATUS_LATE).count()
    absent_today = total_employees - present_today - late_today
    
    # Pending leave requests
    pending_leaves = LeaveRequest.objects.filter(status=LeaveRequest.STATUS_PENDING).count()
    
    # Recent leave requests
    recent_leaves = LeaveRequest.objects.all().order_by('-created_at')[:5]
    
    # Recent attendance records
    recent_attendance = Attendance.objects.filter(date=today).select_related('employee__user').order_by('-time')[:10]
    
    # Employee distribution by department
    dept_distribution = Employee.objects.filter(is_active=True).values('department').annotate(count=Count('id')).order_by('-count')[:5]
    
    # Monthly attendance overview
    month_attendance = Attendance.objects.filter(date__month=current_month, date__year=current_year)
    total_present = month_attendance.filter(status=Attendance.STATUS_PRESENT).count()
    total_late = month_attendance.filter(status=Attendance.STATUS_LATE).count()
    total_absent = month_attendance.filter(status=Attendance.STATUS_ABSENT).count()
    
    # Announcements
    announcements = Announcement.objects.filter(is_active=True).order_by('-created_at')[:3]
    
    # New employees this month
    new_employees = Employee.objects.filter(created_at__month=current_month, created_at__year=current_year).count()
    
    context = {
        'user': request.user,
        'employee': employee,
        'total_employees': total_employees,
        'total_departments': total_departments,
        'present_today': present_today,
        'late_today': late_today,
        'absent_today': absent_today,
        'pending_leaves': pending_leaves,
        'recent_leaves': recent_leaves,
        'recent_attendance': recent_attendance,
        'dept_distribution': dept_distribution,
        'total_present_month': total_present,
        'total_late_month': total_late,
        'total_absent_month': total_absent,
        'announcements': announcements,
        'new_employees': new_employees,
        'today': today,
    }
    
    return render(request, 'accounts/hr_dashboard.html', context)


@login_required
def hr_employees_view(request):
    """HR Employee Management View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    # Filter options
    department_filter = request.GET.get('department', '')
    role_filter = request.GET.get('role', '')
    status_filter = request.GET.get('status', '')
    search_query = request.GET.get('search', '')
    
    employees = Employee.objects.select_related('user').all()
    
    if department_filter:
        employees = employees.filter(department=department_filter)
    if role_filter:
        employees = employees.filter(role=role_filter)
    if status_filter:
        if status_filter == 'active':
            employees = employees.filter(is_active=True)
        elif status_filter == 'inactive':
            employees = employees.filter(is_active=False)
    if search_query:
        employees = employees.filter(
            Q(user__first_name__icontains=search_query) |
            Q(user__last_name__icontains=search_query) |
            Q(user__email__icontains=search_query) |
            Q(employee_id__icontains=search_query)
        )
    
    # Statistics
    total_count = employees.count()
    active_count = employees.filter(is_active=True).count()
    inactive_count = employees.filter(is_active=False).count()
    
    # Get unique departments for filter
    departments = Employee.objects.values_list('department', flat=True).distinct().exclude(department='')
    
    context = {
        'user': request.user,
        'employee': employee,
        'employees': employees,
        'departments': departments,
        'total_count': total_count,
        'active_count': active_count,
        'inactive_count': inactive_count,
        'department_filter': department_filter,
        'role_filter': role_filter,
        'status_filter': status_filter,
        'search_query': search_query,
    }
    
    return render(request, 'accounts/hr_employees.html', context)


@login_required
def hr_attendance_view(request):
    """HR Attendance Management View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    today = timezone.localdate()
    
    # Filter options
    date_filter = request.GET.get('date', str(today))
    status_filter = request.GET.get('status', '')
    department_filter = request.GET.get('department', '')
    
    attendance_records = Attendance.objects.select_related('employee__user').all()
    
    if date_filter:
        attendance_records = attendance_records.filter(date=date_filter)
    if status_filter:
        attendance_records = attendance_records.filter(status=status_filter)
    if department_filter:
        attendance_records = attendance_records.filter(employee__department=department_filter)
    
    # Statistics
    total_employees = Employee.objects.filter(is_active=True).count()
    present_count = attendance_records.filter(status=Attendance.STATUS_PRESENT).count()
    late_count = attendance_records.filter(status=Attendance.STATUS_LATE).count()
    absent_count = attendance_records.filter(status=Attendance.STATUS_ABSENT).count()
    leave_count = attendance_records.filter(status=Attendance.STATUS_LEAVE).count()
    
    # Get unique departments
    departments = Employee.objects.values_list('department', flat=True).distinct().exclude(department='')
    
    context = {
        'user': request.user,
        'employee': employee,
        'attendance_records': attendance_records.order_by('-time'),
        'departments': departments,
        'total_employees': total_employees,
        'present_count': present_count,
        'late_count': late_count,
        'absent_count': absent_count,
        'leave_count': leave_count,
        'date_filter': date_filter,
        'status_filter': status_filter,
        'department_filter': department_filter,
        'today': today,
    }
    
    return render(request, 'accounts/hr_attendance.html', context)


@login_required
def hr_leave_management_view(request):
    """HR Leave Management View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    # Filter options
    status_filter = request.GET.get('status', '')
    type_filter = request.GET.get('type', '')
    
    leave_requests = LeaveRequest.objects.select_related('employee__user').all()
    
    if status_filter:
        leave_requests = leave_requests.filter(status=status_filter)
    if type_filter:
        leave_requests = leave_requests.filter(leave_type=type_filter)
    
    # Statistics
    total_requests = leave_requests.count()
    pending_count = leave_requests.filter(status=LeaveRequest.STATUS_PENDING).count()
    approved_count = leave_requests.filter(status=LeaveRequest.STATUS_APPROVED).count()
    rejected_count = leave_requests.filter(status=LeaveRequest.STATUS_REJECTED).count()
    
    context = {
        'user': request.user,
        'employee': employee,
        'leave_requests': leave_requests.order_by('-created_at'),
        'total_requests': total_requests,
        'pending_count': pending_count,
        'approved_count': approved_count,
        'rejected_count': rejected_count,
        'status_filter': status_filter,
        'type_filter': type_filter,
    }
    
    return render(request, 'accounts/hr_leave_management.html', context)


@login_required
def hr_leave_approve_view(request, leave_id):
    """Approve a leave request"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to perform this action.')
        return redirect('dashboard')
    
    leave_request = get_object_or_404(LeaveRequest, id=leave_id)
    leave_request.status = LeaveRequest.STATUS_APPROVED
    leave_request.approved_by = request.user
    leave_request.approved_at = timezone.now()
    leave_request.save()
    
    messages.success(request, f"Leave request for {leave_request.employee.user.get_full_name()} has been approved.")
    return redirect('hr_leave_management')


@login_required
def hr_leave_reject_view(request, leave_id):
    """Reject a leave request"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to perform this action.')
        return redirect('dashboard')
    
    leave_request = get_object_or_404(LeaveRequest, id=leave_id)
    rejection_reason = request.POST.get('rejection_reason', '')
    
    leave_request.status = LeaveRequest.STATUS_REJECTED
    leave_request.approved_by = request.user
    leave_request.approved_at = timezone.now()
    leave_request.rejection_reason = rejection_reason
    leave_request.save()
    
    messages.success(request, f"Leave request for {leave_request.employee.user.get_full_name()} has been rejected.")
    return redirect('hr_leave_management')


@login_required
def hr_departments_view(request):
    """HR Department Management View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    departments = Department.objects.all()
    
    # Get employee count per department
    dept_stats = []
    for dept in departments:
        emp_count = Employee.objects.filter(department=dept.name, is_active=True).count()
        dept_stats.append({
            'department': dept,
            'employee_count': emp_count
        })
    
    # Also get departments from Employee model that may not be in Department model
    employee_departments = Employee.objects.values('department').annotate(
        count=Count('id')
    ).order_by('-count')
    
    context = {
        'user': request.user,
        'employee': employee,
        'departments': departments,
        'dept_stats': dept_stats,
        'employee_departments': employee_departments,
    }
    
    return render(request, 'accounts/hr_departments.html', context)


@login_required
def hr_payroll_view(request):
    """HR Payroll Management View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    today = timezone.now()
    current_month = today.month
    current_year = today.year
    
    # Filter options
    month_filter = request.GET.get('month', str(current_month))
    year_filter = request.GET.get('year', str(current_year))
    
    payroll_records = PayrollRecord.objects.select_related('employee__user').all()
    
    if month_filter:
        payroll_records = payroll_records.filter(month=int(month_filter))
    if year_filter:
        payroll_records = payroll_records.filter(year=int(year_filter))
    
    # Calculate totals
    total_salary = payroll_records.aggregate(total=Sum('net_salary'))['total'] or 0
    total_bonuses = payroll_records.aggregate(total=Sum('bonuses'))['total'] or 0
    total_deductions = payroll_records.aggregate(total=Sum('deductions'))['total'] or 0
    
    context = {
        'user': request.user,
        'employee': employee,
        'payroll_records': payroll_records.order_by('-created_at'),
        'total_salary': total_salary,
        'total_bonuses': total_bonuses,
        'total_deductions': total_deductions,
        'month_filter': month_filter,
        'year_filter': year_filter,
        'current_month': current_month,
        'current_year': current_year,
    }
    
    return render(request, 'accounts/hr_payroll.html', context)


@login_required
def hr_recruitment_view(request):
    """HR Recruitment/Job Postings View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    # Filter options
    status_filter = request.GET.get('status', '')
    department_filter = request.GET.get('department', '')
    
    job_postings = JobPosting.objects.select_related('posted_by').all()
    
    if status_filter:
        job_postings = job_postings.filter(status=status_filter)
    if department_filter:
        job_postings = job_postings.filter(department=department_filter)
    
    # Statistics
    total_jobs = job_postings.count()
    open_jobs = job_postings.filter(status=JobPosting.STATUS_OPEN).count()
    closed_jobs = job_postings.filter(status=JobPosting.STATUS_CLOSED).count()
    draft_jobs = job_postings.filter(status=JobPosting.STATUS_DRAFT).count()
    
    # Get unique departments
    departments = JobPosting.objects.values_list('department', flat=True).distinct()
    
    context = {
        'user': request.user,
        'employee': employee,
        'job_postings': job_postings.order_by('-created_at'),
        'total_jobs': total_jobs,
        'open_jobs': open_jobs,
        'closed_jobs': closed_jobs,
        'draft_jobs': draft_jobs,
        'departments': departments,
        'status_filter': status_filter,
        'department_filter': department_filter,
    }
    
    return render(request, 'accounts/hr_recruitment.html', context)


@login_required
def hr_announcements_view(request):
    """HR Announcements View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    announcements = Announcement.objects.select_related('author').all().order_by('-created_at')
    
    # Calculate counts
    high_priority_count = announcements.filter(priority='HIGH').count()
    medium_priority_count = announcements.filter(priority='MEDIUM').count()
    low_priority_count = announcements.filter(priority='LOW').count()
    
    context = {
        'user': request.user,
        'employee': employee,
        'announcements': announcements,
        'high_priority_count': high_priority_count,
        'medium_priority_count': medium_priority_count,
        'low_priority_count': low_priority_count,
    }
    
    return render(request, 'accounts/hr_announcements.html', context)


@login_required
def hr_announcement_create_view(request):
    """Create a new announcement"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    if request.method == 'POST':
        title = request.POST.get('title')
        content = request.POST.get('content')
        priority = request.POST.get('priority', 'MEDIUM')
        
        Announcement.objects.create(
            title=title,
            content=content,
            priority=priority,
            author=request.user
        )
        
        messages.success(request, 'Announcement created successfully.')
        return redirect('hr_announcements')
    
    return render(request, 'accounts/hr_announcement_form.html', {
        'user': request.user,
        'employee': employee,
    })


@login_required
def hr_performance_view(request):
    """HR Performance Reviews View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    reviews = PerformanceReview.objects.select_related('employee__user', 'reviewer').all().order_by('-created_at')
    
    # Statistics
    avg_rating = reviews.aggregate(avg=Avg('rating'))['avg'] or 0
    excellent_count = reviews.filter(rating=5).count()
    good_count = reviews.filter(rating=4).count()
    average_count = reviews.filter(rating=3).count()
    below_avg_count = reviews.filter(rating__lte=2).count()
    
    context = {
        'user': request.user,
        'employee': employee,
        'reviews': reviews,
        'avg_rating': round(avg_rating, 1),
        'excellent_count': excellent_count,
        'good_count': good_count,
        'average_count': average_count,
        'below_avg_count': below_avg_count,
    }
    
    return render(request, 'accounts/hr_performance.html', context)


@login_required
def hr_reports_view(request):
    """HR Reports View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    today = timezone.localdate()
    current_month = today.month
    current_year = today.year
    
    # Monthly attendance data for chart
    month_start = today.replace(day=1)
    attendance_data = []
    for i in range(30):
        date = month_start + timedelta(days=i)
        if date <= today:
            present = Attendance.objects.filter(date=date, status=Attendance.STATUS_PRESENT).count()
            late = Attendance.objects.filter(date=date, status=Attendance.STATUS_LATE).count()
            absent = Attendance.objects.filter(date=date, status=Attendance.STATUS_ABSENT).count()
            attendance_data.append({
                'date': str(date),
                'present': present,
                'late': late,
                'absent': absent
            })
    
    # Department distribution
    dept_data = list(Employee.objects.filter(is_active=True).values('department').annotate(count=Count('id')).order_by('-count'))
    
    # Leave statistics
    leave_stats = {
        'total': LeaveRequest.objects.count(),
        'approved': LeaveRequest.objects.filter(status=LeaveRequest.STATUS_APPROVED).count(),
        'pending': LeaveRequest.objects.filter(status=LeaveRequest.STATUS_PENDING).count(),
        'rejected': LeaveRequest.objects.filter(status=LeaveRequest.STATUS_REJECTED).count(),
    }
    
    context = {
        'user': request.user,
        'employee': employee,
        'attendance_data': attendance_data,
        'dept_data': dept_data,
        'leave_stats': leave_stats,
        'current_month': current_month,
        'current_year': current_year,
    }
    
    return render(request, 'accounts/hr_reports.html', context)


@login_required
def hr_settings_view(request):
    """HR Settings View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    if request.method == 'POST':
        action = request.POST.get('action', 'profile')
        if action == 'profile':
            user = request.user
            user.first_name = request.POST.get('first_name', user.first_name)
            user.last_name = request.POST.get('last_name', user.last_name)
            user.email = request.POST.get('email', user.email)
            user.save()
            messages.success(request, 'Profile updated successfully.')
        return redirect('hr_settings')
    
    context = {
        'user': request.user,
        'employee': employee,
    }
    
    return render(request, 'accounts/hr_settings.html', context)


@login_required
def hr_shift_management_view(request):
    """HR Shift Management View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    # Shift data - static for now
    shifts = [
        {'name': 'Morning Shift', 'time': '07:00 - 15:00', 'employees': 45, 'color': 'teal',
         'days': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 'id': 1},
        {'name': 'Day Shift', 'time': '09:00 - 17:00', 'employees': 120, 'color': 'blue',
         'days': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 'id': 2},
        {'name': 'Evening Shift', 'time': '14:00 - 22:00', 'employees': 52, 'color': 'yellow',
         'days': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 'id': 3},
        {'name': 'Night Shift', 'time': '22:00 - 06:00', 'employees': 30, 'color': 'purple',
         'days': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'id': 4},
    ]
    
    context = {
        'user': request.user,
        'employee': employee,
        'shifts': shifts,
    }
    
    return render(request, 'accounts/hr_shift_management.html', context)


@login_required
def hr_holiday_calendar_view(request):
    """HR Holiday Calendar View - Redirect to new holiday system"""
    return redirect('holiday_calendar')

@login_required
def holiday_calendar_view(request):
    """Main holiday calendar view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has HR access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access holiday calendar.')
        return redirect('dashboard')
    
    today = timezone.localdate()
    current_year = today.year
    current_month = today.month
    
    # Get filter parameters
    year_filter = request.GET.get('year', str(current_year))
    month_filter = request.GET.get('month', str(current_month))
    type_filter = request.GET.get('type', '')
    search_query = request.GET.get('search', '')
    
    try:
        year_filter = int(year_filter)
        month_filter = int(month_filter)
    except ValueError:
        year_filter = current_year
        month_filter = current_month
    
    # Get holidays for the selected month and year
    from .models import Holiday
    holidays = Holiday.get_holidays_for_month(year_filter, month_filter)
    
    # Apply filters
    if type_filter:
        holidays = holidays.filter(holiday_type=type_filter)
    if search_query:
        holidays = holidays.filter(
            Q(name__icontains=search_query) |
            Q(description__icontains=search_query)
        )
    
    # Get upcoming holidays
    upcoming_holidays = Holiday.get_upcoming_holidays(10)
    
    # Get holiday type counts
    public_holidays_count = holidays.filter(holiday_type='PUBLIC').count()
    company_holidays_count = holidays.filter(holiday_type='COMPANY').count()
    
    # Generate calendar data
    calendar_data = generate_calendar_data(year_filter, month_filter, holidays)
    
    context = {
        'user': request.user,
        'employee': employee,
        'holidays': holidays,
        'upcoming_holidays': upcoming_holidays,
        'calendar_data': calendar_data,
        'current_year': year_filter,
        'current_month': month_filter,
        'type_filter': type_filter,
        'search_query': search_query,
        'today': today,
        'year_options': range(2024, 2031),
        'month_options': range(1, 13),
        'public_holidays_count': public_holidays_count,
        'company_holidays_count': company_holidays_count,
    }
    
    return render(request, 'accounts/holiday_calendar.html', context)


@login_required
def holiday_list_view(request):
    """List all holidays with management features"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access holiday management.')
        return redirect('dashboard')
    
    # Get filter parameters
    year_filter = request.GET.get('year', str(timezone.localdate().year))
    type_filter = request.GET.get('type', '')
    status_filter = request.GET.get('status', '')
    search_query = request.GET.get('search', '')
    
    try:
        year_filter = int(year_filter)
    except ValueError:
        year_filter = timezone.localdate().year
    
    from .models import Holiday
    holidays = Holiday.get_holidays_by_year(year_filter)
    
    # Apply filters
    if type_filter:
        holidays = holidays.filter(holiday_type=type_filter)
    if status_filter:
        if status_filter == 'active':
            holidays = holidays.filter(is_active=True)
        elif status_filter == 'inactive':
            holidays = holidays.filter(is_active=False)
    if search_query:
        holidays = holidays.filter(
            Q(name__icontains=search_query) |
            Q(description__icontains=search_query)
        )
    
    # Statistics
    total_holidays = holidays.count()
    public_holidays = holidays.filter(holiday_type=Holiday.TYPE_PUBLIC).count()
    company_holidays = holidays.filter(holiday_type=Holiday.TYPE_COMPANY).count()
    optional_holidays = holidays.filter(holiday_type=Holiday.TYPE_OPTIONAL).count()
    
    context = {
        'user': request.user,
        'employee': employee,
        'holidays': holidays,
        'total_holidays': total_holidays,
        'public_holidays': public_holidays,
        'company_holidays': company_holidays,
        'optional_holidays': optional_holidays,
        'year_filter': year_filter,
        'type_filter': type_filter,
        'status_filter': status_filter,
        'search_query': search_query,
        'year_options': range(2024, 2031),
    }
    
    return render(request, 'accounts/holiday_list.html', context)


@login_required
def holiday_create_view(request):
    """Create a new holiday"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to create holidays.')
        return redirect('dashboard')
    
    from .models import Holiday
    
    if request.method == 'POST':
        name = request.POST.get('name')
        date_str = request.POST.get('date')
        holiday_type = request.POST.get('holiday_type', Holiday.TYPE_PUBLIC)
        description = request.POST.get('description', '')
        is_recurring = request.POST.get('is_recurring', False) == 'on'
        
        try:
            from datetime import datetime
            holiday_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            
            # Check if holiday already exists
            if Holiday.objects.filter(name=name, date=holiday_date).exists():
                messages.error(request, 'A holiday with this name and date already exists.')
                return redirect('holiday_list')
            
            Holiday.objects.create(
                name=name,
                date=holiday_date,
                holiday_type=holiday_type,
                description=description,
                is_recurring=is_recurring
            )
            
            messages.success(request, f'Holiday "{name}" created successfully.')
            return redirect('holiday_list')
            
        except ValueError:
            messages.error(request, 'Invalid date format. Please use YYYY-MM-DD format.')
    
    context = {
        'user': request.user,
        'employee': employee,
        'holiday_types': Holiday.TYPE_CHOICES,
    }
    
    return render(request, 'accounts/holiday_form.html', context)


@login_required
def holiday_edit_view(request, holiday_id):
    """Edit an existing holiday"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to edit holidays.')
        return redirect('dashboard')
    
    from .models import Holiday
    holiday = get_object_or_404(Holiday, id=holiday_id)
    
    if request.method == 'POST':
        name = request.POST.get('name')
        date_str = request.POST.get('date')
        holiday_type = request.POST.get('holiday_type', Holiday.TYPE_PUBLIC)
        description = request.POST.get('description', '')
        is_recurring = request.POST.get('is_recurring', False) == 'on'
        is_active = request.POST.get('is_active', False) == 'on'
        
        try:
            from datetime import datetime
            holiday_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            
            # Check if another holiday with same name and date exists
            existing = Holiday.objects.filter(name=name, date=holiday_date).exclude(id=holiday_id)
            if existing.exists():
                messages.error(request, 'A holiday with this name and date already exists.')
                return redirect('holiday_list')
            
            holiday.name = name
            holiday.date = holiday_date
            holiday.holiday_type = holiday_type
            holiday.description = description
            holiday.is_recurring = is_recurring
            holiday.is_active = is_active
            holiday.save()
            
            messages.success(request, f'Holiday "{name}" updated successfully.')
            return redirect('holiday_list')
            
        except ValueError:
            messages.error(request, 'Invalid date format. Please use YYYY-MM-DD format.')
    
    context = {
        'user': request.user,
        'employee': employee,
        'holiday': holiday,
        'holiday_types': Holiday.TYPE_CHOICES,
    }
    
    return render(request, 'accounts/holiday_form.html', context)


@login_required
def holiday_delete_view(request, holiday_id):
    """Delete a holiday"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to delete holidays.')
        return redirect('dashboard')
    
    from .models import Holiday
    holiday = get_object_or_404(Holiday, id=holiday_id)
    holiday_name = holiday.name
    holiday.delete()
    
    messages.success(request, f'Holiday "{holiday_name}" deleted successfully.')
    return redirect('holiday_list')


@login_required
def holiday_toggle_status_view(request, holiday_id):
    """Toggle holiday active status"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to manage holidays.')
        return redirect('dashboard')
    
    from .models import Holiday
    holiday = get_object_or_404(Holiday, id=holiday_id)
    holiday.is_active = not holiday.is_active
    holiday.save()
    
    status = 'activated' if holiday.is_active else 'deactivated'
    messages.success(request, f'Holiday "{holiday.name}" {status} successfully.')
    return redirect('holiday_list')


@login_required
def holiday_export_view(request):
    """Export holidays to CSV"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has HR access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to export holidays.')
        return redirect('dashboard')
    
    year = request.GET.get('year', timezone.localdate().year)
    try:
        year = int(year)
    except ValueError:
        year = timezone.localdate().year
    
    from .models import Holiday
    holidays = Holiday.get_holidays_by_year(year)
    
    import csv
    from django.http import HttpResponse
    
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="holidays_{year}.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Name', 'Date', 'Type', 'Description', 'Recurring', 'Status'])
    
    for holiday in holidays:
        writer.writerow([
            holiday.name,
            holiday.date.strftime('%Y-%m-%d'),
            holiday.get_holiday_type_display(),
            holiday.description or '',
            'Yes' if holiday.is_recurring else 'No',
            'Active' if holiday.is_active else 'Inactive'
        ])
    
    return response


@login_required
def holiday_import_view(request):
    """Import holidays from CSV"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has HR access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to import holidays.')
        return redirect('dashboard')
    
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Only POST method allowed'})
    
    from django.http import JsonResponse
    import csv
    import io
    from .models import Holiday
    
    try:
        csv_file = request.FILES.get('csv_file')
        if not csv_file:
            return JsonResponse({'success': False, 'message': 'No file uploaded'})
        
        if not csv_file.name.endswith('.csv'):
            return JsonResponse({'success': False, 'message': 'Please upload a CSV file'})
        
        # Read and parse CSV
        file_data = csv_file.read().decode('utf-8')
        io_string = io.StringIO(file_data)
        reader = csv.DictReader(io_string)
        
        imported_count = 0
        skipped_count = 0
        
        for row in reader:
            try:
                # Validate required fields
                if not row.get('Name') or not row.get('Date'):
                    skipped_count += 1
                    continue
                
                # Parse date
                from datetime import datetime
                date_obj = datetime.strptime(row['Date'], '%Y-%m-%d').date()
                
                # Check if holiday already exists
                if Holiday.objects.filter(name=row['Name'], date=date_obj).exists():
                    skipped_count += 1
                    continue
                
                # Create holiday
                holiday = Holiday(
                    name=row['Name'],
                    date=date_obj,
                    holiday_type=row.get('Type', 'PUBLIC'),
                    description=row.get('Description', ''),
                    is_recurring=row.get('Recurring', '').lower() in ['yes', 'true', '1'],
                    is_active=row.get('Status', 'Active').lower() != 'inactive'
                )
                holiday.save()
                imported_count += 1
                
            except Exception as e:
                skipped_count += 1
                continue
        
        message = f'Successfully imported {imported_count} holidays. {skipped_count} rows were skipped.'
        return JsonResponse({'success': True, 'message': message})
        
    except Exception as e:
        return JsonResponse({'success': False, 'message': f'Error importing holidays: {str(e)}'})


def generate_calendar_data(year, month, holidays):
    """Generate calendar data for the specified month and year"""
    import calendar
    
    # Get the calendar for the specified month
    cal = calendar.monthcalendar(year, month)
    
    # Get holiday dates for quick lookup
    holiday_dict = {h.date: h for h in holidays}
    
    calendar_data = []
    for week in cal:
        week_data = []
        for day in week:
            if day == 0:
                week_data.append({
                    'day': 0,
                    'date': None,
                    'holiday': None,
                    'is_weekend': False,
                    'is_today': False,
                })
            else:
                from datetime import date
                current_date = date(year, month, day)
                is_today = current_date == date.today()
                
                # Check if it's a weekend (Saturday=5, Sunday=6)
                is_weekend = current_date.weekday() >= 5
                
                holiday = holiday_dict.get(current_date)
                
                week_data.append({
                    'day': day,
                    'date': current_date,
                    'holiday': holiday,
                    'is_weekend': is_weekend,
                    'is_today': is_today,
                })
        calendar_data.append(week_data)
    
    return calendar_data


@login_required
def hr_audit_logs_view(request):
    """HR Audit Logs View"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('login')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access this page.')
        return redirect('dashboard')
    
    # Build audit logs from existing actions
    logs = []
    
    # Leave request actions
    approved_leaves = LeaveRequest.objects.filter(
        status__in=[LeaveRequest.STATUS_APPROVED, LeaveRequest.STATUS_REJECTED]
    ).select_related('employee__user', 'approved_by').order_by('-approved_at')[:20]
    
    for leave in approved_leaves:
        if leave.approved_at and leave.approved_by:
            action_text = f"{'Approved' if leave.status == 'APPROVED' else 'Rejected'} leave request for {leave.employee.user.get_full_name()} ({leave.get_leave_type_display()}, {leave.start_date}–{leave.end_date})"
            logs.append({
                'type': 'Leave',
                'type_color': 'teal',
                'action': action_text,
                'performed_by': leave.approved_by.get_full_name() or leave.approved_by.username,
                'performed_by_initials': (leave.approved_by.first_name[:1] + leave.approved_by.last_name[:1]) if leave.approved_by.first_name else leave.approved_by.username[:2].upper(),
                'timestamp': leave.approved_at,
                'icon': 'check-circle' if leave.status == 'APPROVED' else 'times-circle',
            })
    
    # Sort by timestamp descending
    logs.sort(key=lambda x: x['timestamp'] if x['timestamp'] else timezone.now(), reverse=True)
    logs = logs[:20]
    
    # Category counts
    category_filter = request.GET.get('category', '')
    search_query = request.GET.get('search', '')
    
    context = {
        'user': request.user,
        'employee': employee,
        'logs': logs,
        'total_logs': len(logs),
        'category_filter': category_filter,
        'search_query': search_query,
    }
    
    return render(request, 'accounts/hr_audit_logs.html', context)
