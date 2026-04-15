from django.urls import path
from . import views

app_name = 'settings_app'

urlpatterns = [
    path('dashboard/', views.settings_dashboard, name='settings_dashboard'),
    path('attendance-rule/update/', views.update_attendance_rule, name='update_attendance_rule'),
    path('qr-setting/update/', views.update_qr_setting, name='update_qr_setting'),
    path('system-preference/update/', views.update_system_preference, name='update_system_preference'),
    path('department/create/', views.create_department, name='create_department'),
    path('department/details/<int:department_id>/', views.get_department_details, name='get_department_details'),
    path('department/update/<int:department_id>/', views.update_department, name='update_department'),
    path('department/delete/<int:department_id>/', views.delete_department, name='delete_department'),
    path('user/assign-role/', views.assign_user_role, name='assign_user_role'),
    path('user/toggle-status/', views.toggle_user_status, name='toggle_user_status'),
    path('user/invite/', views.invite_user, name='invite_user'),
]
