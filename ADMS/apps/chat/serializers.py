from rest_framework import serializers
from django.contrib.auth.models import User
from .models import ChatRoom, Participant, Message, UserPresence
from apps.accounts.models import Department, Employee

class UserPresenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserPresence
        fields = ['is_online', 'last_seen', 'status']

class ChatUserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    short_name = serializers.SerializerMethodField()
    presence = UserPresenceSerializer(read_only=True)
    employee_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'full_name', 'short_name', 'presence', 'employee_id']

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username
        
    def get_short_name(self, obj):
        first = obj.first_name
        last = obj.last_name
        if first and last:
            return f"{first[0]}{last[0]}".upper()
        return obj.username[:2].upper()
        
    def get_employee_id(self, obj):
        if hasattr(obj, 'employee'):
            return obj.employee.employee_id
        return None

class MessageSerializer(serializers.ModelSerializer):
    sender_details = ChatUserSerializer(source='sender', read_only=True)

    class Meta:
        model = Message
        fields = [
            'id', 'room', 'sender', 'sender_details', 'content', 
            'message_type', 'file', 'file_name', 'file_url', 'created_at', 
            'updated_at', 'is_deleted', 'edited'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'is_deleted', 'edited']

class ParticipantSerializer(serializers.ModelSerializer):
    user_details = ChatUserSerializer(source='user', read_only=True)

    class Meta:
        model = Participant
        fields = ['id', 'user', 'user_details', 'joined_at', 'last_read_at', 'is_admin', 'is_muted']
        read_only_fields = ['id', 'joined_at']

class ChatRoomSerializer(serializers.ModelSerializer):
    unread_count = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    participants = ParticipantSerializer(many=True, read_only=True)
    other_participant = serializers.SerializerMethodField()
    department_name = serializers.CharField(source='department.name', read_only=True)

    class Meta:
        model = ChatRoom
        fields = [
            'id', 'name', 'room_type', 'department', 'department_name',
            'created_at', 'updated_at', 'is_active', 'unread_count', 
            'last_message', 'participants', 'other_participant'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return 0
        
        try:
            participant = obj.participants.get(user=request.user)
            if not participant.last_read_at:
                return obj.messages.count()
            return obj.messages.filter(created_at__gt=participant.last_read_at).count()
        except Participant.DoesNotExist:
            return 0

    def get_last_message(self, obj):
        last_msg = obj.messages.order_by('-created_at').first()
        if last_msg:
            return MessageSerializer(last_msg).data
        return None
        
    def get_other_participant(self, obj):
        request = self.context.get('request')
        if obj.room_type == 'private' and request and request.user.is_authenticated:
            if obj.participant_one_id == request.user.id:
                other_user = obj.participant_two
            else:
                other_user = obj.participant_one
            if other_user:
                return ChatUserSerializer(other_user).data
        return None
