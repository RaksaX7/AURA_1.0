from django.urls import path
from apps.manager_api.consumers import AttendanceConsumer
import apps.chat.routing

websocket_urlpatterns = [
    path('ws/attendance/', AttendanceConsumer.as_asgi()),
] + apps.chat.routing.websocket_urlpatterns
