import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from .models import ChatRoom, Participant, Message, UserPresence

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        try:
            self.room_id = self.scope['url_route']['kwargs']['room_id']
            self.room_group_name = f'chat_{self.room_id}'
            self.user = self.scope['user']

            # 1. Accept the connection first to prevent handshake timeouts
            await self.accept()

            # 2. Check authentication & permission
            if not self.user.is_authenticated:
                await self.send_error("Authentication required", 4001)
                await self.close(code=4001)
                return

            is_participant = await self.is_room_participant()
            if not is_participant:
                await self.send_error("You are not a participant in this room", 4003)
                await self.close(code=4003)
                return

            # 3. Join room group
            await self.channel_layer.group_add(
                self.room_group_name,
                self.channel_name
            )

            # 4. Notify others and update presence
            await self.update_user_presence(True)
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'user_status',
                    'user_id': self.user.id,
                    'is_online': True
                }
            )
        except Exception as e:
            print(f"Error in Chat WS connect: {str(e)}")
            # If we haven't accepted yet, accept and close with error
            # If we have, just close
            try:
                await self.close(code=1011)
            except:
                pass

    async def send_error(self, message, code):
        await self.send(text_data=json.dumps({
            'type': 'error',
            'message': message,
            'code': code
        }))

    async def disconnect(self, close_code):
        try:
            if hasattr(self, 'room_group_name'):
                await self.channel_layer.group_discard(
                    self.room_group_name,
                    self.channel_name
                )

            if hasattr(self, 'user') and self.user.is_authenticated:
                await self.update_user_presence(False)
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'user_status',
                        'user_id': self.user.id,
                        'is_online': False
                    }
                )
        except Exception as e:
            print(f"Error in Chat WS disconnect: {str(e)}")

    async def receive(self, text_data):
        try:
            text_data_json = json.loads(text_data)
            event_type = text_data_json.get('type')

            if event_type == 'chat_message':
                content = text_data_json.get('content')
                message_type = text_data_json.get('message_type', 'text')
                
                # Save message
                message = await self.save_message(content, message_type)
                
                # Broadcast
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'chat_message',
                        'message': message
                    }
                )
                
            elif event_type == 'typing_indicator':
                is_typing = text_data_json.get('is_typing', False)
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'typing_indicator',
                        'user_id': self.user.id,
                        'is_typing': is_typing
                    }
                )

            elif event_type == 'read_receipt':
                await self.mark_read()
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'read_receipt',
                        'user_id': self.user.id
                    }
                )
        except Exception as e:
            print(f"Error in Chat WS receive: {str(e)}")
            await self.send_error(f"Internal processing error: {str(e)}", 1011)

    # Event handlers specific to group_send broadcasts
    async def chat_message(self, event):
        message = event['message']
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'message': message
        }))

    async def typing_indicator(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing_indicator',
            'user_id': event['user_id'],
            'is_typing': event['is_typing']
        }))

    async def user_status(self, event):
        await self.send(text_data=json.dumps({
            'type': 'user_status',
            'user_id': event['user_id'],
            'is_online': event['is_online']
        }))

    async def read_receipt(self, event):
        await self.send(text_data=json.dumps({
            'type': 'read_receipt',
            'user_id': event['user_id']
        }))

    async def message_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_update',
            'message': event['message']
        }))

    async def message_delete(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_delete',
            'message': event['message']
        }))

    # Database sync wrappers
    @database_sync_to_async
    def is_room_participant(self):
        try:
            import uuid
            # Basic validation to prevent ValueError on malformed UUIDs
            uuid.UUID(str(self.room_id))
            return Participant.objects.filter(room_id=self.room_id, user=self.user).exists()
        except (ValueError, TypeError):
            return False

    @database_sync_to_async
    def save_message(self, content, message_type):
        room = ChatRoom.objects.get(id=self.room_id)
        msg = Message.objects.create(
            room=room,
            sender=self.user,
            content=content,
            message_type=message_type
        )
        room.updated_at = timezone.now()
        room.save()
        
        # Build simple dict to avoiding dragging serializers into async contexts directly
        # You'd ideally use standard serialization but this prevents thread sync issues
        return {
            'id': str(msg.id),
            'room': str(room.id),
            'sender': self.user.id,
            'content': msg.content,
            'message_type': msg.message_type,
            'file': msg.file.url if msg.file else None,
            'file_name': msg.file_name,
            'created_at': msg.created_at.isoformat(),
        }

    @database_sync_to_async
    def update_user_presence(self, is_online):
        presence, _ = UserPresence.objects.get_or_create(user=self.user)
        presence.is_online = is_online
        presence.last_seen = timezone.now()
        presence.save()

    @database_sync_to_async
    def mark_read(self):
        try:
            participant = Participant.objects.get(room_id=self.room_id, user=self.user)
            participant.last_read_at = timezone.now()
            participant.save()
        except Participant.DoesNotExist:
            pass
