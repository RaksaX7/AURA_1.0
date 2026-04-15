from rest_framework import serializers
from django.contrib.auth.models import User
from apps.accounts.models import Employee, Attendance, LeaveRequest, OvertimeRequest, Shift, ShiftAssignment, Notification, Holiday
from django.contrib.admin.models import LogEntry

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email']

class EmployeeSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    full_name = serializers.SerializerMethodField()
    avatar_initials = serializers.SerializerMethodField()
    first_name = serializers.CharField(source='user.first_name', required=False)
    last_name = serializers.CharField(source='user.last_name', required=False)
    designation = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        fields = ['id', 'user', 'employee_id', 'department', 'role', 'is_active', 'leave_balance', 
                 'sick_leave_balance', 'join_date', 'full_name', 'avatar_initials', 
                 'first_name', 'last_name', 'designation', 'address', 'phone', 'gender', 'marital_status']

    def get_full_name(self, obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name if name else obj.user.username

    def get_avatar_initials(self, obj):
        first = obj.user.first_name[0] if obj.user.first_name else ""
        last = obj.user.last_name[0] if obj.user.last_name else ""
        initials = (first + last).upper()
        return initials if initials else obj.user.username[:2].upper()

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        import json
        
        # Metadata handling (Consistent with Admin Serializer)
        address = instance.address or ""
        if address.startswith('META:'):
            try:
                parts = address[5:].split('|', 1)
                meta = json.loads(parts[0])
                ret['gender'] = meta.get('gender', instance.gender or 'Male')
                ret['marital_status'] = meta.get('marital_status', instance.marital_status or 'Single')
                ret['address'] = parts[1] if len(parts) > 1 else ""
            except: pass
        else:
            # Try and unpack if it's just JSON
            try:
                if ret.get('address') and ret['address'].startswith('{'):
                    data = json.loads(ret['address'])
                    ret['address'] = data.get('address', '')
                    # Also check for gender/marital in JSON metadata if not on model
                    if not ret.get('gender'): ret['gender'] = data.get('gender', instance.gender)
                    if not ret.get('marital_status'): ret['marital_status'] = data.get('marital_status', instance.marital_status)
            except:
                pass
        
        # Defaults for UI safety
        if not ret.get('gender'): ret['gender'] = 'Male'
        if not ret.get('marital_status'): ret['marital_status'] = 'Single'
        
        return ret

    def get_designation(self, obj):
        import json
        try:
            if obj.address and obj.address.startswith('{'):
                data = json.loads(obj.address)
                return data.get('designation', '')
        except:
            pass
        return ''

    def update(self, instance, validated_data):
        # Update User fields if provided
        user_data = validated_data.pop('user', {})
        if 'first_name' in user_data:
            instance.user.first_name = user_data['first_name']
        if 'last_name' in user_data:
            instance.user.last_name = user_data['last_name']
        instance.user.save()

        # Update phone
        instance.phone = validated_data.get('phone', instance.phone)
        
        # Handle metadata stowage for designation and address
        raw_address = validated_data.get('address', instance.address)
        designation = self.initial_data.get('designation')
        
        import json
        metadata = {}
        # Try to load existing metadata
        if instance.address and instance.address.startswith('{'):
            try:
                metadata = json.loads(instance.address)
            except:
                metadata = {'address': instance.address}
        else:
            metadata = {'address': instance.address}
            
        # Update fields
        if raw_address is not None:
             # if the client sends a JSON body for address by mistake, or plain text
             if raw_address.startswith('{'):
                 try:
                     parsed = json.loads(raw_address)
                     metadata.update(parsed)
                 except:
                     metadata['address'] = raw_address
             else:
                 metadata['address'] = raw_address
                 
        if designation is not None:
             metadata['designation'] = designation

        # Because other features rely on metadata stowage, ensure we don't break them
        instance.address = json.dumps(metadata)
        instance.save()
        return instance

class AttendanceSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.user.get_full_name', read_only=True)
    time = serializers.TimeField(source='check_in_time', read_only=True)
    
    class Meta:
        model = Attendance
        fields = [
            'id', 'employee', 'employee_name', 'date', 
            'check_in_time', 'check_out_time', 'work_hours', 
            'break_out_time', 'break_in_time', 'break_time',
            'is_late', 'is_early_leave', 'status', 'marked_via', 'time'
        ]

class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()
    duration = serializers.ReadOnlyField()

    class Meta:
        model = LeaveRequest
        fields = ['id', 'employee', 'employee_name', 'leave_type', 'start_date', 'end_date', 'reason', 'status', 'duration', 'created_at']

    def get_employee_name(self, obj):
        return obj.employee.user.get_full_name() or obj.employee.user.username

class OvertimeRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()

    class Meta:
        model = OvertimeRequest
        fields = ['id', 'employee', 'employee_name', 'date', 'hours', 'reason', 'status', 'created_at']

    def get_employee_name(self, obj):
        return obj.employee.user.get_full_name() or obj.employee.user.username

class ShiftSerializer(serializers.ModelSerializer):
    assigned_count = serializers.SerializerMethodField()

    class Meta:
        model = Shift
        fields = ['id', 'name', 'start_time', 'end_time', 'break_time', 'color', 'days', 'assigned_count']

    def get_assigned_count(self, obj):
        return obj.assignments.filter(is_active=True).count()

class HolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = ['id', 'name', 'date', 'holiday_type', 'description']

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'recipient', 'message', 'notif_type', 'is_read', 'created_at']

class AuditLogSerializer(serializers.ModelSerializer):
    user = serializers.CharField(source='user.get_full_name', read_only=True)
    type = serializers.SerializerMethodField()
    action = serializers.CharField(source='change_message')
    time = serializers.DateTimeField(source='action_time', format='%b %d, %Y %H:%M')

    class Meta:
        model = LogEntry
        fields = ['id', 'user', 'type', 'action', 'time']

    def get_type(self, obj):
        if 'Leave' in obj.change_message: return 'Leave'
        if 'Attendance' in obj.change_message: return 'Attendance'
        if 'Employee' in obj.change_message: return 'Employee'
        if 'Login' in obj.change_message: return 'Login'
        return 'System'
