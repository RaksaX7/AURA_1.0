from django.urls import path
from .views import create_qr_session, end_qr_session, qr_dashboard_stats

urlpatterns = [
    path('qr-session/create/', create_qr_session, name='create_qr_session'),
    path('qr-session/<int:pk>/end/', end_qr_session, name='end_qr_session'),
    path('qr-dashboard/', qr_dashboard_stats, name='qr_dashboard_stats'),
]
