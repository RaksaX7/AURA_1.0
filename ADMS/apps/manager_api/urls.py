from django.urls import path
from .views import ManagerDashboardView, ManagerLiveAttendanceView

urlpatterns = [
    path('dashboard/', ManagerDashboardView.as_view(), name='manager_dashboard'),
    path('live-attendance/', ManagerLiveAttendanceView.as_view(), name='manager_live_attendance'),
]
