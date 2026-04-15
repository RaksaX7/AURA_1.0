from django.urls import path
from apps.api.serializers_jwt import CustomTokenObtainPairView

urlpatterns = [
    path('login/', CustomTokenObtainPairView.as_view(), name='admin_api_login'),
]
