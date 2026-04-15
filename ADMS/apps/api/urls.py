from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .serializers_jwt import CustomTokenObtainPairView
from .views import (
    EmployeeViewSet, AttendanceViewSet, LeaveRequestViewSet,
    ShiftViewSet, HolidayViewSet, NotificationViewSet,
    ReportViewSet, AuditLogViewSet, SettingsViewSet,
    OvertimeViewSet, OvertimeRequestViewSet,
    CalendarViewSet,
    DepartmentViewSet,
    scan_qr, logout_view, create_qr_session
)
from .exports import export_attendance, export_leave, export_overtime

router = DefaultRouter()
router.register(r'employees',         EmployeeViewSet,        basename='employees')
router.register(r'attendance',        AttendanceViewSet,       basename='attendance')
router.register(r'leaves',            LeaveRequestViewSet,     basename='leaves')
router.register(r'shifts',            ShiftViewSet,            basename='shifts')
router.register(r'holidays',          HolidayViewSet,          basename='holidays')
router.register(r'notifications',     NotificationViewSet,     basename='notifications')
router.register(r'reports',           ReportViewSet,           basename='reports')
router.register(r'audit-logs',        AuditLogViewSet,         basename='audit-logs')
router.register(r'settings',          SettingsViewSet,         basename='settings')
router.register(r'overtime',          OvertimeViewSet,         basename='overtime')
router.register(r'overtime-requests', OvertimeRequestViewSet,  basename='overtime-requests')
router.register(r'departments',       DepartmentViewSet,       basename='departments')
router.register(r'calendar',          CalendarViewSet,         basename='calendar')

urlpatterns = [
    # Auth
    path('login/',        CustomTokenObtainPairView.as_view(), name='login'),
    path('logout/',       logout_view,                         name='logout'),
    path('auth/refresh/', TokenRefreshView.as_view(),          name='token_refresh'),

    # QR Scan (Exact requirements map)
    path('qr/create/',    create_qr_session, name='qr_create'),
    path('qr/scan/',      scan_qr,           name='qr_scan'),
    
    # Legacy alias
    path('employee/scan/', scan_qr, name='employee_scan_qr'),

    # Legacy export aliases (keep for backwards-compat)
    path('export/attendance/', export_attendance, name='export_attendance'),
    path('export/leave/',      export_leave,      name='export_leave'),
    path('export/overtime/',   export_overtime,   name='export_overtime'),

    # Router (all ViewSet routes)
    path('', include(router.urls)),
]
