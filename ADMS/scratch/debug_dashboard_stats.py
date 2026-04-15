import os
import django
import sys
from django.utils import timezone
from datetime import datetime

# Setup Django
BASE_DIR = 'd:\\backup\\5\\CODE\\ADMS'
sys.path.append(BASE_DIR)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.accounts.models import Employee, Attendance, LeaveRequest, OvertimeRequest

def debug_stats():
    today = timezone.now().date()
    print(f"DEBUG: Today is {today}")
    
    total = Employee.objects.count()
    print(f"Total Employees: {total}")
    
    # Check LeaveRequests for today
    leaves = LeaveRequest.objects.filter(start_date__lte=today, end_date__gte=today)
    print(f"Leaves today (any status): {leaves.count()}")
    for l in leaves:
        print(f"  - {l.employee.user.username}: {l.status} ({l.start_date} to {l.end_date})")
        
    approved_leaves = LeaveRequest.objects.filter(start_date__lte=today, end_date__gte=today, status__in=['Approved', 'APPROVED']).count()
    print(f"Approved Leaves today: {approved_leaves}")
    
    # Check Attendance for today
    att = Attendance.objects.filter(date=today)
    print(f"Attendance records today: {att.count()}")
    for a in att:
        print(f"  - {a.employee.user.username}: {a.status} (Marked via {a.marked_via})")
        
    present = Attendance.objects.filter(date=today, status__in=['Present', 'PRESENT']).count()
    late = Attendance.objects.filter(date=today, status__in=['Late', 'LATE']).count()
    absent_rec = Attendance.objects.filter(date=today, status__in=['Absent', 'ABSENT']).count()
    
    print(f"Present: {present}")
    print(f"Late: {late}")
    print(f"Absent (Records): {absent_rec}")
    
    # Calculated Absent
    # Anyone who is NOT present and NOT on leave
    on_leave_ids = LeaveRequest.objects.filter(start_date__lte=today, end_date__gte=today, status__in=['Approved', 'APPROVED']).values_list('employee_id', flat=True)
    present_ids = Attendance.objects.filter(date=today, status__in=['Present', 'PRESENT', 'Late', 'LATE']).values_list('employee_id', flat=True)
    
    calculated_absent = Employee.objects.exclude(id__in=list(on_leave_ids) + list(present_ids)).count()
    print(f"Calculated Absent (Not on leave, not present): {calculated_absent}")

if __name__ == "__main__":
    debug_stats()
