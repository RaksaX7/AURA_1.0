from django.contrib import admin
from .models import Employee, Attendance, QRSession


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ['user', 'employee_id', 'department', 'created_at']
    search_fields = ['user__username', 'user__first_name', 'user__last_name', 'employee_id']
    list_filter = ['department', 'created_at']
    raw_id_fields = ['user']


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ['employee', 'date', 'check_in_time', 'check_out_time', 'work_hours', 'status', 'marked_via', 'qr_session']
    list_filter = ['date', 'status', 'marked_via', 'created_at']
    search_fields = ['employee__user__username', 'employee__user__first_name', 'employee__user__last_name']
    date_hierarchy = 'date'
    readonly_fields = ['created_at']


@admin.register(QRSession)
class QRSessionAdmin(admin.ModelAdmin):
    list_display = ['session_token', 'created_by', 'created_at', 'expires_at', 'is_active', 'description']
    list_filter = ['is_active', 'created_at', 'expires_at']
    search_fields = ['session_token', 'created_by__username', 'description']
    readonly_fields = ['session_token', 'created_at']
    date_hierarchy = 'created_at'
