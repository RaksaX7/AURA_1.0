"""
URL configuration for ADMS project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.shortcuts import redirect
from django.conf import settings
from django.conf.urls.static import static
import sys
import os
from .views import system_config

# Root admin_api views moved to modular advanced_attendance or other apps.
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

urlpatterns = [
    path('', lambda request: redirect('login'), name='home'),
    path('admin/', admin.site.urls),
    # path('login/', login_view, name='login'),
    # path('logout/', logout_view, name='logout'),
    # path('dashboard/', dashboard_view, name='dashboard'),
    # # Remove old employees_view direct mapping
    # # path('employees/', employees_view, name='employees'),
    # path('attendance/', attendance_view, name='attendance'),
    # path('reports/', reports_view, name='reports'),
    # path('admin-panel/', admin_view, name='admin'),
    # # QR Attendance System URLs
    # path('user-dashboard/', user_dashboard_view, name='user_dashboard'),

    # Main app URLs (login, dashboards, HR pages like /hr/departments/)
    path('', include('apps.accounts.urls')),

    # Settings URLs
    path('settings/', include('apps.settings_app.urls')),
    
    # API
    path('api/', include('apps.api.urls')),
    path('api/system-config/', system_config, name='system_config'),

    # Admin API
    path('admin_api/', include('apps.admin_api.urls')),

    # System Admin API (New Integrated Dashboard)
    path('api/admin/', include('apps.admin_backend.urls')),

    # Manager Dashboard API
    path('api/manager/', include('apps.manager_api.urls')),

    # Redirect /admin-portal/ to the new separate React Admin app
    path('admin-portal/', lambda request: redirect('http://localhost:5328/login')),
]

# Conditionally include modular URLs
if getattr(settings, 'ENABLE_CHAT', False):
    urlpatterns += [path('api/chat/', include('apps.chat.urls'))]

if getattr(settings, 'ENABLE_ANALYTICS', False):
    urlpatterns += [path('analytics/', include('apps.analytics.urls'))]

if getattr(settings, 'ENABLE_ADVANCED_RULES', False):
    urlpatterns += [path('api/advanced-attendance/', include('apps.advanced_attendance.urls'))]


if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
