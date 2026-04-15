from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.db.models import Count, Q, Avg
from django.utils import timezone
from datetime import datetime, timedelta, date
from .models import Employee, Attendance
import json

@login_required
def admin_analytics_view(request):
    """Main analytics dashboard view"""
    if not request.user.is_staff:
        return redirect('dashboard')
    
    context = {
        'page_title': 'Admin Analytics',
        'breadcrumb': ['Dashboard', 'Analytics']
    }
    return render(request, 'accounts/admin_analytics.html', context)

@login_required
def analytics_api_data(request):
    """API endpoint for analytics data"""
    if not request.user.is_staff:
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    # Get date range from request or use defaults
    end_date = timezone.now().date()
    start_date = end_date - timedelta(days=30)  # Last 30 days
    
    if request.GET.get('start_date'):
        start_date = datetime.strptime(request.GET.get('start_date'), '%Y-%m-%d').date()
    if request.GET.get('end_date'):
        end_date = datetime.strptime(request.GET.get('end_date'), '%Y-%m-%d').date()
    
    # Attendance Overview (Pie Chart Data)
    attendance_summary = Attendance.objects.filter(
        date__range=[start_date, end_date]
    ).values('status').annotate(
        count=Count('id')
    ).order_by('status')
    
    # Daily Trends (Line Chart Data)
    daily_trends = Attendance.objects.filter(
        date__range=[start_date, end_date]
    ).values('date', 'status').annotate(
        count=Count('id')
    ).order_by('date')
    
    # Department-wise Attendance (Bar Chart Data)
    dept_attendance = Employee.objects.filter(
        attendance__date__range=[start_date, end_date]
    ).values('department').annotate(
        total_present=Count('attendance', filter=Q(attendance__status='PRESENT')),
        total_late=Count('attendance', filter=Q(attendance__status='LATE')),
        total_absent=Count('attendance', filter=Q(attendance__status='ABSENT')),
        total_records=Count('attendance')
    ).order_by('department')
    
    # Calculate attendance rates
    for dept in dept_attendance:
        total = dept['total_records']
        if total > 0:
            dept['attendance_rate'] = round((dept['total_present'] / total) * 100, 1)
        else:
            dept['attendance_rate'] = 0
    
    # Top Performers (Highest attendance rate)
    top_performers = Employee.objects.filter(
        attendance__date__range=[start_date, end_date]
    ).annotate(
        present_count=Count('attendance', filter=Q(attendance__status='PRESENT')),
        total_count=Count('attendance')
    ).filter(total_count__gt=0).order_by('-present_count')[:5]
    
    performers_data = []
    for emp in top_performers:
        rate = round((emp.present_count / emp.total_count) * 100, 1) if emp.total_count > 0 else 0
        performers_data.append({
            'name': emp.get_full_name(),
            'department': emp.department,
            'attendance_rate': rate,
            'present_days': emp.present_count
        })
    
    # Summary Statistics
    total_employees = Employee.objects.count()
    total_attendance_records = Attendance.objects.filter(
        date__range=[start_date, end_date]
    ).count()
    
    overall_attendance_rate = 0
    if total_attendance_records > 0:
        present_records = Attendance.objects.filter(
            date__range=[start_date, end_date],
            status='PRESENT'
        ).count()
        overall_attendance_rate = round((present_records / total_attendance_records) * 100, 1)
    
    # Prepare response data
    response_data = {
        'date_range': {
            'start': start_date.isoformat(),
            'end': end_date.isoformat()
        },
        'attendance_overview': list(attendance_summary),
        'daily_trends': list(daily_trends),
        'department_attendance': list(dept_attendance),
        'top_performers': performers_data,
        'summary': {
            'total_employees': total_employees,
            'total_records': total_attendance_records,
            'overall_attendance_rate': overall_attendance_rate,
            'date_range_days': (end_date - start_date).days + 1
        }
    }
    
    return JsonResponse(response_data)

@login_required
def analytics_export_data(request):
    """Export analytics data as JSON/CSV"""
    if not request.user.is_staff:
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    # Similar data gathering as above but formatted for export
    # This would be implemented based on export format preference
    
    return JsonResponse({'message': 'Export functionality to be implemented'})
