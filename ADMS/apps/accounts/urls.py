from django.urls import path
from . import views
from . import views_holidays

urlpatterns = [
    # Authentication
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    
    # Main Dashboard
    path('', views.dashboard_view, name='dashboard'),
    path('dashboard/', views.dashboard_view, name='dashboard'),
    
    # Employee Management
    path('employees/', views.employees_list_view, name='employees'),
    path('employees/add/', views.employee_form_view, name='add_employee'),
    path('employees/<int:employee_id>/', views.employee_detail_view, name='employee_detail'),
    path('employees/<int:employee_id>/edit/', views.employee_form_view, name='edit_employee'),
    path('employees/<int:employee_id>/toggle/', views.employee_toggle_status, name='toggle_employee'),
    
    # Attendance
    path('attendance/', views.attendance_view, name='attendance'),
    path('admin-attendance/', views.admin_attendance_view, name='admin_attendance'),
    path('attendance-history/', views.employee_attendance_history_view, name='employee_attendance_history'),
    
    # QR Code
    path('qr-scan/<uuid:session_token>/', views.qr_scan_view, name='qr_scan'),
    path('scan_qr_code/', views.scan_qr_code, name='scan_qr_code'),
    path('generate-qr/', views.generate_qr_session, name='generate_qr'),
    
    # Reports
    path('reports/', views.reports_view, name='reports'),
    path('generate-report/', views.generate_report, name='generate_report'),
    
    # Admin
    path('admin-panel/', views.admin_view, name='admin_panel'),
    
    # Employee Portal
    path('notifications/', views.employee_notifications_view, name='employee_notifications'),
    path('leave-portal/', views.employee_leave_portal_view, name='employee_leave_portal'),
    path('profile/', views.employee_profile_view, name='employee_profile'),
    
    # Live Attendance API
    path('api/live-attendance/', views.get_live_attendance, name='get_live_attendance'),
    
    # ============================================
    # HR DASHBOARD ROUTES
    # ============================================
    path('hr/', views.hr_dashboard_view, name='hr_dashboard'),
    path('hr/dashboard/', views.hr_dashboard_view, name='hr_dashboard'),
    path('hr/employees/', views.hr_employees_view, name='hr_employees'),
    path('hr/attendance/', views.hr_attendance_view, name='hr_attendance'),
    path('hr/leave/', views.hr_leave_management_view, name='hr_leave_management'),
    path('hr/leave/<int:leave_id>/approve/', views.hr_leave_approve_view, name='hr_leave_approve'),
    path('hr/leave/<int:leave_id>/reject/', views.hr_leave_reject_view, name='hr_leave_reject'),
    path('hr/departments/', views.hr_departments_view, name='hr_departments'),

    
    # Holiday Management URLs
    path('hr/holiday-calendar/', views_holidays.holiday_calendar_view, name='holiday_calendar'),
    path('hr/holidays/', views_holidays.holiday_list_view, name='holiday_list'),
    path('hr/holidays/create/', views_holidays.holiday_create_view, name='holiday_create'),
    path('hr/holidays/edit/<int:holiday_id>/', views_holidays.holiday_edit_view, name='holiday_edit'),
    path('hr/holidays/delete/<int:holiday_id>/', views_holidays.holiday_delete_view, name='holiday_delete'),
    path('hr/holidays/toggle/<int:holiday_id>/', views_holidays.holiday_toggle_status_view, name='holiday_toggle_status'),
    path('hr/holidays/export/', views_holidays.holiday_export_view, name='holiday_export'),
    path('hr/holidays/import/', views_holidays.holiday_import_view, name='holiday_import'),
    

    path('hr/announcements/', views.hr_announcements_view, name='hr_announcements'),
    path('hr/announcements/create/', views.hr_announcement_create_view, name='hr_announcement_create'),

    path('hr/reports/', views.hr_reports_view, name='hr_reports'),
    path('hr/settings/', views.hr_settings_view, name='hr_settings'),
    path('hr/shifts/', views.hr_shift_management_view, name='hr_shift_management'),
    path('hr/holidays/', views.hr_holiday_calendar_view, name='hr_holiday_calendar'),
    path('hr/audit-logs/', views.hr_audit_logs_view, name='hr_audit_logs'),
]
