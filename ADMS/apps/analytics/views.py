from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from apps.accounts.models import Attendance, Employee
from django.db.models import Count, Q
from django.db import models
import json
from datetime import timedelta
from django.utils import timezone

@login_required
def analytics_dashboard(request):
    # --- 1. Overall Attendance Trends (Line Chart) ---
    attendance_over_time = (
        Attendance.objects
        .values('date')
        .annotate(
            present_count=Count('id', filter=Q(status=Attendance.STATUS_PRESENT)),
            absent_count=Count('id', filter=Q(status=Attendance.STATUS_ABSENT)),
            late_count=Count('id', filter=Q(status=Attendance.STATUS_LATE)),
        )
        .order_by('date')
    )

    line_chart_labels = [entry['date'].strftime('%Y-%m-%d') for entry in attendance_over_time]
    present_data = [entry['present_count'] for entry in attendance_over_time]
    absent_data = [entry['absent_count'] for entry in attendance_over_time]
    late_data = [entry['late_count'] for entry in attendance_over_time]

    # --- 2. Attendance Status Distribution (Pie Chart) ---
    thirty_days_ago = timezone.now().date() - timedelta(days=30)
    status_distribution = (
        Attendance.objects
        .filter(date__gte=thirty_days_ago)
        .values('status')
        .annotate(count=Count('status'))
        .order_by('status')
    )
    
    pie_chart_labels = [entry['status'] for entry in status_distribution]
    pie_chart_data = [entry['count'] for entry in status_distribution]

    # --- 3. Attendance by Department (Bar Chart) ---
    dept_attendance = (
        Employee.objects
        .values('department')
        .annotate(
            present_count=Count('attendances', filter=Q(attendances__status=Attendance.STATUS_PRESENT)),
            late_count=Count('attendances', filter=Q(attendances__status=Attendance.STATUS_LATE)),
        )
        .order_by('department')
    )

    bar_chart_labels = [entry['department'] for entry in dept_attendance if entry['department']]
    dept_present_data = [entry['present_count'] for entry in dept_attendance if entry['department']]
    dept_late_data = [entry['late_count'] for entry in dept_attendance if entry['department']]

    context = {
        # Line Chart Data
        'line_chart_labels': json.dumps(line_chart_labels),
        'present_data': json.dumps(present_data),
        'absent_data': json.dumps(absent_data),
        'late_data': json.dumps(late_data),
        # Pie Chart Data
        'pie_chart_labels': json.dumps(pie_chart_labels),
        'pie_chart_data': json.dumps(pie_chart_data),
        # Bar Chart Data
        'bar_chart_labels': json.dumps(bar_chart_labels),
        'dept_present_data': json.dumps(dept_present_data),
        'dept_late_data': json.dumps(dept_late_data),
    }
    return render(request, 'analytics/dashboard.html', context)
