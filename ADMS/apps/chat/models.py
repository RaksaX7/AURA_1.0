import uuid
from django.db import models
from django.contrib.auth.models import User
from apps.accounts.models import Department

class ChatRoom(models.Model):
    ROOM_TYPES = (
        ('private', 'Private'),
        ('department', 'Department'),
        ('system', 'System'),
    )
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255, blank=True, null=True)
    room_type = models.CharField(max_length=20, choices=ROOM_TYPES)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True, related_name='chatrooms')
    participant_one = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='private_chats_as_one')
    participant_two = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='private_chats_as_two')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['room_type', 'is_active']),
        ]

    def __str__(self):
        if self.room_type == 'private':
            p1 = self.participant_one.get_full_name() if self.participant_one else "Unknown"
            p2 = self.participant_two.get_full_name() if self.participant_two else "Unknown"
            return f"Private: {p1} - {p2}"
        return f"{self.get_room_type_display()} Room - {self.name}"


class Participant(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_participations')
    room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name='participants')
    joined_at = models.DateTimeField(auto_now_add=True)
    last_read_at = models.DateTimeField(null=True, blank=True)
    is_admin = models.BooleanField(default=False)
    is_muted = models.BooleanField(default=False)

    class Meta:
        unique_together = ['user', 'room']
        indexes = [
            models.Index(fields=['user', 'room']),
        ]

    def __str__(self):
        return f"{self.user.username} in {self.room.id}"


class Message(models.Model):
    MESSAGE_TYPES = (
        ('text', 'Text'),
        ('file', 'File'),
        ('system', 'System'),
    )
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='sent_messages')
    content = models.TextField()
    message_type = models.CharField(max_length=20, choices=MESSAGE_TYPES, default='text')
    file = models.FileField(upload_to='chat_uploads/', blank=True, null=True)
    file_name = models.CharField(max_length=255, blank=True, null=True)
    file_url = models.URLField(max_length=1000, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_deleted = models.BooleanField(default=False)
    edited = models.BooleanField(default=False)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['room', 'created_at']),
        ]

    def __str__(self):
        return f"Message {self.id} in {self.room.id}"


class UserPresence(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='presence')
    is_online = models.BooleanField(default=False)
    last_seen = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=100, blank=True, default='')

    def __str__(self):
        return f"{self.user.username} presence"
