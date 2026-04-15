from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class AttendanceRule(models.Model):
    """Attendance rules and policies configuration"""
    work_start_time = models.TimeField(default='09:00:00')
    late_threshold_minutes = models.IntegerField(default=15)
    half_day_threshold_hours = models.IntegerField(default=4)
    full_day_threshold_hours = models.IntegerField(default=8)
    office_hours_start = models.TimeField(default='09:00:00')
    office_hours_end = models.TimeField(default='18:00:00')
    grace_period_minutes = models.IntegerField(default=15)
    
    class Meta:
        verbose_name = "Attendance Rule"
        verbose_name_plural = "Attendance Rules"
    
    def __str__(self):
        return f"Attendance Rules - {self.work_start_time}"


class QRSetting(models.Model):
    """QR Code attendance system settings"""
    is_enabled = models.BooleanField(default=True)
    session_duration_minutes = models.IntegerField(default=120)  # 2 hours
    auto_refresh_seconds = models.IntegerField(default=30)
    max_concurrent_sessions = models.IntegerField(default=10)
    require_location = models.BooleanField(default=False)
    
    class Meta:
        verbose_name = "QR Setting"
        verbose_name_plural = "QR Settings"
    
    def __str__(self):
        return f"QR Settings - {'Enabled' if self.is_enabled else 'Disabled'}"


class Department(models.Model):
    """Department/Team management"""
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    head = models.ForeignKey(
        'accounts.Employee', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='headed_departments'
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Department"
        verbose_name_plural = "Departments"
        ordering = ['name']
    
    def __str__(self):
        return self.name
    
    def get_employee_count(self):
        return self.employee_set.filter(is_active=True).count()


class SystemPreference(models.Model):
    """System-wide preferences and configuration"""
    TIMEZONE_CHOICES = [
        ('UTC', 'UTC'),
        ('Asia/Phnom_Penh', 'Asia/Phnom_Penh'),
        ('Asia/Bangkok', 'Asia/Bangkok'),
        ('Asia/Singapore', 'Asia/Singapore'),
        ('Asia/Ho_Chi_Minh', 'Asia/Ho_Chi_Minh'),
    ]
    
    timezone = models.CharField(max_length=50, choices=TIMEZONE_CHOICES, default='Asia/Phnom_Penh')
    email_notifications_enabled = models.BooleanField(default=True)
    auto_backup_enabled = models.BooleanField(default=True)
    maintenance_mode = models.BooleanField(default=False)
    backup_interval_hours = models.IntegerField(default=24)
    session_timeout_minutes = models.IntegerField(default=60)
    
    class Meta:
        verbose_name = "System Preference"
        verbose_name_plural = "System Preferences"
    
    def __str__(self):
        return f"System Preferences - {self.timezone}"


class AdminLog(models.Model):
    """Admin action logging"""
    ACTION_TYPES = [
        ('USER_CREATED', 'User Created'),
        ('USER_UPDATED', 'User Updated'),
        ('USER_DISABLED', 'User Disabled'),
        ('ROLE_ASSIGNED', 'Role Assigned'),
        ('ATTENDANCE_RULE_UPDATED', 'Attendance Rule Updated'),
        ('QR_SETTING_UPDATED', 'QR Setting Updated'),
        ('DEPARTMENT_CREATED', 'Department Created'),
        ('DEPARTMENT_UPDATED', 'Department Updated'),
        ('DEPARTMENT_DELETED', 'Department Deleted'),
        ('SYSTEM_PREF_UPDATED', 'System Preference Updated'),
        ('BACKUP_CREATED', 'Backup Created'),
        ('MAINTENANCE_MODE_TOGGLED', 'Maintenance Mode Toggled'),
    ]
    
    admin_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='admin_logs')
    action_type = models.CharField(max_length=50, choices=ACTION_TYPES)
    description = models.TextField()
    target_user = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='targeted_logs'
    )
    target_department = models.ForeignKey(
        Department, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='department_logs'
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = "Admin Log"
        verbose_name_plural = "Admin Logs"
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.admin_user.username} - {self.get_action_type_display()} - {self.created_at}"


class UserInvitation(models.Model):
    """User invitation management"""
    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=10,
        choices=[
            ('USER', 'Employee'),
            ('HR', 'HR Manager'),
            ('ADMIN', 'Admin'),
        ],
        default='USER'
    )
    department = models.ForeignKey(
        Department, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True
    )
    invited_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_invitations')
    invitation_token = models.CharField(max_length=100, unique=True)
    is_accepted = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = "User Invitation"
        verbose_name_plural = "User Invitations"
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Invitation for {self.email} - {self.role}"
    
    def is_expired(self):
        return timezone.now() > self.expires_at
