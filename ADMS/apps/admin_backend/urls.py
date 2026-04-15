from django.urls import path
from . import views

urlpatterns = [
    path('public-config/', views.get_public_config, name='public_config'),
    path('settings/', views.settings_list_create, name='settings_list_create'),
    path('settings/reset/', views.settings_reset, name='settings_reset'),
    path('settings/bulk/', views.settings_bulk, name='settings_bulk'),
]
