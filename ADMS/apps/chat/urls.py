from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'rooms', views.ChatRoomViewSet, basename='chatroom')
router.register(r'messages', views.MessageViewSet, basename='chatmessage')
router.register(r'unread', views.ChatUnreadViewSet, basename='chatunread')

urlpatterns = [
    path('', include(router.urls)),
]
