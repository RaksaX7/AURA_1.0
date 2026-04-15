from django.contrib import admin
from .models import ChatRoom, Participant, Message, UserPresence

@admin.register(ChatRoom)
class ChatRoomAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'room_type', 'department', 'created_at', 'is_active')
    list_filter = ('room_type', 'is_active')
    search_fields = ('name', 'id')

@admin.register(Participant)
class ParticipantAdmin(admin.ModelAdmin):
    list_display = ('user', 'room', 'joined_at', 'is_admin', 'is_muted')
    list_filter = ('is_admin', 'is_muted')
    search_fields = ('user__username', 'room__name')

@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'room', 'sender', 'message_type', 'created_at')
    list_filter = ('message_type', 'is_deleted')
    search_fields = ('content', 'sender__username')

@admin.register(UserPresence)
class UserPresenceAdmin(admin.ModelAdmin):
    list_display = ('user', 'is_online', 'last_seen', 'status')
    list_filter = ('is_online',)
    search_fields = ('user__username', 'status')
