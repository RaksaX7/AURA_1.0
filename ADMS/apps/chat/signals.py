from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .models import ChatRoom, Participant
from apps.accounts.models import Employee
from .admin_broadcast_utils import get_or_create_broadcast_room, get_or_create_department_room

@receiver(post_save, sender=User)
def add_user_to_broadcast_room(sender, instance, created, **kwargs):
    """
    Automatically adds new users to the 'Global Announcements' room.
    """
    if created and instance.is_active:
        room = get_or_create_broadcast_room()
        Participant.objects.get_or_create(
            user=instance,
            room=room,
            defaults={'is_admin': instance.is_staff}
        )

@receiver(post_save, sender=Employee)
def add_employee_to_department_room(sender, instance, created, **kwargs):
    """
    Automatically adds/updates employee's department room participation.
    """
    if instance.department:
        room = get_or_create_department_room(instance.department)
        if room:
            Participant.objects.get_or_create(
                user=instance.user,
                room=room,
                defaults={'is_admin': instance.role in ['MANAGER', 'ADMIN', 'HR']}
            )
