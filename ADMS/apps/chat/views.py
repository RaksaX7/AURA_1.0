from rest_framework import viewsets, permissions, status, mixins
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count, Q, F
from django.utils import timezone
from .models import ChatRoom, Participant, Message, UserPresence
from .serializers import ChatRoomSerializer, MessageSerializer, ParticipantSerializer
import uuid

class IsRoomParticipant(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        # Allow if user is a participant
        if isinstance(obj, ChatRoom):
            return obj.participants.filter(user=request.user).exists()
        elif isinstance(obj, Message):
            return obj.room.participants.filter(user=request.user).exists()
        return False

class IsMessageSender(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.sender == request.user

class ChatRoomViewSet(viewsets.ModelViewSet):
    serializer_class = ChatRoomSerializer
    permission_classes = [permissions.IsAuthenticated, IsRoomParticipant]

    def get_queryset(self):
        # Only return rooms the user is participating in
        return ChatRoom.objects.filter(
            participants__user=self.request.user, 
            is_active=True
        ).distinct()

    def create(self, request, *args, **kwargs):
        room_type = request.data.get('room_type')
        if not room_type:
            return Response({"error": "room_type is required"}, status=status.HTTP_400_BAD_REQUEST)

        # For private chats, check if one already exists
        if room_type == 'private':
            other_user_id = request.data.get('user_id')
            if not other_user_id:
                return Response({"error": "user_id is required for private chats"}, status=status.HTTP_400_BAD_REQUEST)
                
            # Check if a private room already exists between these two
            existing_room = ChatRoom.objects.filter(
                room_type='private',
                participants__user=request.user
            ).filter(
                participants__user_id=other_user_id
            ).first()
            
            if existing_room:
                serializer = self.get_serializer(existing_room)
                return Response(serializer.data, status=status.HTTP_200_OK)

            # Create new private room
            room = ChatRoom.objects.create(
                room_type='private',
                participant_one=request.user,
                participant_two_id=other_user_id
            )
            # Add participants
            Participant.objects.create(user=request.user, room=room, is_admin=True)
            Participant.objects.create(user_id=other_user_id, room=room)
            
            serializer = self.get_serializer(room)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        room = self.get_object()
        try:
            participant = Participant.objects.get(room=room, user=request.user)
            participant.last_read_at = timezone.now()
            participant.save()
            return Response({"status": "success"})
        except Participant.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

class MessageViewSet(viewsets.ModelViewSet):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated, IsRoomParticipant]
    
    def get_queryset(self):
        room_id = self.request.query_params.get('room_id')
        if room_id:
            # For listing messages in a specific room
            if not Participant.objects.filter(room_id=room_id, user=self.request.user).exists():
                return Message.objects.none()
            return Message.objects.filter(room_id=room_id, is_deleted=False).order_by('-created_at')
            
        # For detail actions like retrieve, update, or destroy where ID is in URL
        return Message.objects.filter(
            room__participants__user=self.request.user, 
            is_deleted=False
        ).distinct()

    def create(self, request, *args, **kwargs):
        room_id = request.data.get('room')
        if not room_id:
            return Response({"error": "room is required"}, status=status.HTTP_400_BAD_REQUEST)
            
        if not Participant.objects.filter(room_id=room_id, user=request.user).exists():
            return Response({"error": "You are not a participant in this room"}, status=status.HTTP_403_FORBIDDEN)
            
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Check permissions for system/broadcast rooms
        try:
            room = ChatRoom.objects.get(id=room_id)
            if room.room_type == 'system':
                is_admin = Participant.objects.filter(room=room, user=request.user, is_admin=True).exists()
                if not is_admin and not request.user.is_staff:
                    return Response({"error": "Only admins can send messages to the broadcast channel."}, status=status.HTTP_403_FORBIDDEN)
        except ChatRoom.DoesNotExist:
            return Response({"error": "Room not found"}, status=status.HTTP_404_NOT_FOUND)

        serializer.save(sender=request.user)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def get_permissions(self):
        if self.action in ['update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsMessageSender()]
        return super().get_permissions()

    def update(self, request, *args, **kwargs):
        response = super().update(request, *args, **kwargs)
        if response.status_code == 200:
            self.broadcast_message_event(response.data, 'message_update')
        return response

    def perform_update(self, serializer):
        serializer.save(edited=True)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        data = self.get_serializer(instance).data
        self.perform_destroy(instance)
        self.broadcast_message_event(data, 'message_delete')
        return Response(status=status.HTTP_204_NO_CONTENT)

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save()

    def broadcast_message_event(self, message_data, event_type):
        from channels.layers import get_channel_layer
        from asgiref.sync import async_to_sync
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f"chat_{message_data['room']}",
            {
                "type": event_type,
                "message": message_data
            }
        )

class ChatUnreadViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        user = request.user
        # Get all participants for the user
        participants = Participant.objects.filter(user=user)
        total_unread = 0
        
        for p in participants:
            if not p.last_read_at:
                total_unread += Message.objects.filter(room=p.room).count()
            else:
                total_unread += Message.objects.filter(room=p.room, created_at__gt=p.last_read_at).count()
                
        return Response({"total_unread": total_unread})
