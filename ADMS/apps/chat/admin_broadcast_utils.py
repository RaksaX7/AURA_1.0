import uuid
from django.contrib.auth.models import User
from .models import ChatRoom, Participant
from apps.accounts.models import Department, Employee

def get_or_create_broadcast_room():
    """
    Ensures a global 'Announcements' room exists of type 'system'.
    Returns the ChatRoom object.
    """
    room, created = ChatRoom.objects.get_or_create(
        room_type='system',
        name='Global Announcements',
        defaults={
            'is_active': True
        }
    )
    
    if created:
        print(f"Created new global broadcast room: {room.id}")
    
    return room

def get_or_create_department_room(department_name):
    """
    Ensures a chat room exists for a specific department name.
    """
    if not department_name:
        return None
        
    # Get or create the actual Department object first if it's missing
    # in some cases department might be a string in Employee but missing in Department model
    dept_obj, _ = Department.objects.get_or_create(name=department_name)
    
    room, created = ChatRoom.objects.get_or_create(
        room_type='department',
        department=dept_obj,
        defaults={
            'name': f"{department_name} Team",
            'is_active': True
        }
    )
    
    if created:
        print(f"Created new department room for {department_name}: {room.id}")
        
    return room

def sync_broadcast_participants():
    """
    Ensures all active users are participants in the global broadcast room.
    """
    room = get_or_create_broadcast_room()
    users = User.objects.filter(is_active=True)
    
    count = 0
    for user in users:
        participant, created = Participant.objects.get_or_create(
            user=user,
            room=room,
            defaults={'is_admin': user.is_staff}
        )
        if created:
            count += 1
            
    if count > 0:
        print(f"Added {count} users to the global broadcast room.")
    
    return count

def sync_department_rooms():
    """
    Ensures all employees are participants in their department rooms.
    """
    employees = Employee.objects.filter(is_active=True)
    
    count = 0
    for emp in employees:
        if not emp.department:
            continue
            
        room = get_or_create_department_room(emp.department)
        if not room:
            continue
            
        participant, created = Participant.objects.get_or_create(
            user=emp.user,
            room=room,
            defaults={'is_admin': emp.role in ['MANAGER', 'ADMIN', 'HR']}
        )
        if created:
            count += 1
            
    if count > 0:
        print(f"Added {count} users to department rooms.")
        
    return count

def sync_all_rooms():
    """
    Performs full synchronization of broadcast and department rooms.
    """
    broadcast_count = sync_broadcast_participants()
    dept_count = sync_department_rooms()
    return broadcast_count, dept_count
