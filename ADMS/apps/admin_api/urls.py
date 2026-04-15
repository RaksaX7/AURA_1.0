from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.api.serializers_jwt import CustomTokenObtainPairView
from .views import EmployeeAdminViewSet, AttendanceAdminViewSet, LeaveAdminViewSet, OvertimeAdminViewSet, dashboard_stats, approve_leave, reject_leave, absent_list_today, leave_calendar_feed, approve_overtime, reject_overtime, admin_global_search, admin_dashboard_analytics, monthly_attendance_trend, export_attendance_csv, leave_report_stats, export_leaves_csv, HolidayAdminViewSet, AuditLogViewSet, export_audit_logs_csv, employee_stats, holiday_stats, audit_log_stats, leave_distribution_stats
from apps.advanced_attendance.views import create_qr_session, end_qr_session, qr_dashboard_stats

router = DefaultRouter()
router.register(r'employees', EmployeeAdminViewSet, basename='admin-employees')
router.register(r'attendance', AttendanceAdminViewSet, basename='admin-attendance')
router.register(r'leaves', LeaveAdminViewSet, basename='admin-leaves')
router.register(r'overtimes', OvertimeAdminViewSet, basename='admin-overtimes')
router.register(r'holidays', HolidayAdminViewSet, basename='admin-holidays')
router.register(r'audit-logs', AuditLogViewSet, basename='admin-audit-logs')

urlpatterns = [
    # Auth
    path('v1/login/', CustomTokenObtainPairView.as_view(), name='admin_api_login'),
    
    # Custom dashboard stats
    path('v1/search/', admin_global_search, name='admin_global_search'),
    path('v1/dashboard/', admin_dashboard_analytics, name='admin_dashboard_analytics'),
    path('v1/monthly-attendance/', monthly_attendance_trend, name='admin_monthly_attendance'),
    path('v1/dashboard/stats/', dashboard_stats, name='admin_dashboard_stats'),
    path('v1/dashboard/absent-list/', absent_list_today, name='admin_absent_list'),
    path('v1/dashboard/leave-calendar/', leave_calendar_feed, name='admin_leave_calendar'),
    path('v1/attendance/export/', export_attendance_csv, name='admin_attendance_export'),
    path('v1/leaves/report/', leave_report_stats, name='admin_leave_report_stats'),
    path('v1/leaves/export/', export_leaves_csv, name='admin_leave_export'),
    path('v1/audit-logs/export/', export_audit_logs_csv, name='admin_audit_export'),
    
    # New Stats for Cards
    path('v1/employees/stats/', employee_stats, name='admin_employee_stats'),
    path('v1/holidays/stats/', holiday_stats, name='admin_holiday_stats'),
    path('v1/audit-logs/stats/', audit_log_stats, name='admin_audit_stats'),
    
    # Custom leave actions
    path('v1/leaves/<int:pk>/approve/', approve_leave, name='admin_approve_leave'),
    path('v1/leaves/<int:pk>/reject/', reject_leave, name='admin_reject_leave'),
    
    # Custom overtime actions
    path('v1/overtimes/<int:pk>/approve/', approve_overtime, name='admin_approve_overtime'),
    path('v1/overtimes/<int:pk>/reject/', reject_overtime, name='admin_reject_overtime'),
    
    # QR Session Routes
    path('v1/qr-session/create/', create_qr_session, name='admin_create_qr_session'),
    path('v1/qr-session/<int:pk>/end/', end_qr_session, name='admin_end_qr_session'),
    path('v1/qr-dashboard/', qr_dashboard_stats, name='admin_qr_dashboard_stats'),
    path('v1/leave-distribution/', leave_distribution_stats, name='admin_leave_distribution'),
    
    # Standard ViewSet routes
    path('v1/', include(router.urls)),
]
