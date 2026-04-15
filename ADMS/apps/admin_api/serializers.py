from rest_framework import serializers
from apps.accounts.models import Employee, Attendance, LeaveRequest, OvertimeRequest, Holiday

from django.contrib.auth.models import User
from django.contrib.auth.hashers import make_password

class EmployeeAdminSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', required=False, allow_blank=True)
    email = serializers.EmailField(source='user.email', required=False, allow_blank=True)
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    
    class Meta:
        model = Employee
        fields = [
            'id', 'employee_id', 'username', 'email', 'first_name', 'last_name', 
            'password', 'role', 'department', 'dob', 'address', 'phone', 'is_active',
            'gender', 'marital_status', 'maternity_leave_balance'
        ]

    def to_representation(self, instance):
        import json
        ret = super().to_representation(instance)
        
        # Add full_name for frontend display
        f_name = ret.get('first_name', '')
        l_name = ret.get('last_name', '')
        ret['full_name'] = f"{f_name} {l_name}".strip() or instance.user.username
        
        # Unpack Metadata for Read
        address = instance.address or ""
        if address.startswith('META:'):
            try:
                parts = address[5:].split('|', 1)
                meta = json.loads(parts[0])
                ret['gender'] = meta.get('gender', 'Male')
                ret['marital_status'] = meta.get('marital_status', 'Single')
                ret['address'] = parts[1] if len(parts) > 1 else ""
            except: pass
        
        # Defaults if not present
        if 'gender' not in ret: ret['gender'] = 'Male'
        if 'marital_status' not in ret: ret['marital_status'] = 'Single'
        
        return ret

    def to_internal_value(self, data):
        # Normalize date fields — handle empty strings AND MM/DD/YYYY format from the browser
        data = data.copy() if hasattr(data, 'copy') else data
        for field in ['dob', 'join_date']:
            if field in data:
                val = data[field]
                if not val:
                    data[field] = None
                elif isinstance(val, str) and '/' in val:
                    # Convert MM/DD/YYYY -> YYYY-MM-DD
                    try:
                        parts = val.split('/')
                        if len(parts) == 3:
                            m, d, y = parts
                            data[field] = f"{y}-{m.zfill(2)}-{d.zfill(2)}"
                    except Exception:
                        data[field] = None
        return super().to_internal_value(data)

    def create(self, validated_data):
        import json
        user_data = validated_data.pop('user', {})
        password = validated_data.pop('password', None)
        
        if not user_data.get('username'):
            user_data['username'] = validated_data.get('employee_id')
            
        user = User.objects.create(**user_data)
        if password:
            user.set_password(password)
            user.save()
            
        employee = Employee.objects.create(user=user, **validated_data)
        return employee

    def update(self, instance, validated_data):
        import json
        user_data = validated_data.pop('user', {})
        password = validated_data.pop('password', None)
        
        # Update User
        user = instance.user
        for attr, value in user_data.items():
            setattr(user, attr, value)
        if password:
            user.set_password(password)
        user.save()
        
        # Update Employee (Directly from validated_data)
        for attr, value in validated_data.items():
            if hasattr(instance, attr):
                setattr(instance, attr, value)
        instance.save()
        
        return instance

class HolidayAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = '__all__'

from apps.admin_backend.models import AuditLog

class AuditLogSerializer(serializers.ModelSerializer):
    admin_name = serializers.SerializerMethodField()
    
    class Meta:
        model = AuditLog
        fields = ['id', 'admin_name', 'action', 'target', 'details', 'ip_address', 'created_at']

    def get_admin_name(self, obj):
        if obj.name:
            return obj.name
        if obj.user:
            return obj.user.get_full_name() or obj.user.username
        return "System"

class AttendanceAdminSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()
    employee_id = serializers.CharField(source='employee.employee_id', read_only=True)
    employee_dept = serializers.CharField(source='employee.department', read_only=True)
    date = serializers.DateField(format='%Y-%m-%d', input_formats=['%Y-%m-%d'])

    class Meta:
        model = Attendance
        fields = [
            'id', 'employee', 'employee_id', 'employee_name', 'employee_dept', 
            'date', 'check_in_time', 'check_out_time', 'work_hours', 
            'break_time', 'overtime_hours', 'status'
        ]

    def get_employee_name(self, obj):
        name = f"{obj.employee.user.first_name} {obj.employee.user.last_name}".strip()
        return name if name else obj.employee.user.username

class LeaveAdminSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()
    employee_id = serializers.CharField(source='employee.employee_id', read_only=True)

    class Meta:
        model = LeaveRequest
        fields = ['id', 'employee', 'employee_id', 'employee_name', 'leave_type', 'start_date', 'end_date', 'duration', 'status']

    def get_employee_name(self, obj):
        name = f"{obj.employee.user.first_name} {obj.employee.user.last_name}".strip()
        return name if name else obj.employee.user.username

class OvertimeAdminSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()
    employee_id = serializers.CharField(source='employee.employee_id', read_only=True)

    class Meta:
        model = OvertimeRequest
        fields = ['id', 'employee', 'employee_id', 'employee_name', 'date', 'hours', 'reason', 'status']

    def get_employee_name(self, obj):
        name = f"{obj.employee.user.first_name} {obj.employee.user.last_name}".strip()
        return name if name else obj.employee.user.username
