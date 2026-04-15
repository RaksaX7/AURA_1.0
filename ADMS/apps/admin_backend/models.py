from django.db import models
from django.contrib.auth.models import User


class AdminUser(User):
    """
    Proxy model for admin users. Allows us to separate admin-specific logic
    without creating a new database table. All admin users use Django's
    built-in User model under the hood.
    """
    class Meta:
        proxy = True
        verbose_name = 'Admin User'
        verbose_name_plural = 'Admin Users'


class AuditLog(models.Model):
    """
    Tracks admin actions across the system for security and accountability.
    """
    ACTION_LOGIN          = 'LOGIN'
    ACTION_LOGOUT         = 'LOGOUT'
    ACTION_QR_START       = 'QR_START'
    ACTION_QR_END         = 'QR_END'
    ACTION_LEAVE_APPROVE  = 'LEAVE_APPROVE'
    ACTION_LEAVE_REJECT   = 'LEAVE_REJECT'
    ACTION_EMP_CREATE     = 'EMP_CREATE'
    ACTION_EMP_UPDATE     = 'EMP_UPDATE'
    ACTION_EMP_DELETE     = 'EMP_DELETE'
    ACTION_SETTINGS       = 'SETTINGS'
    ACTION_OTHER          = 'OTHER'

    ACTION_CHOICES = [
        (ACTION_LOGIN,         'Login'),
        (ACTION_LOGOUT,        'Logout'),
        (ACTION_QR_START,      'QR Session Started'),
        (ACTION_QR_END,        'QR Session Ended'),
        (ACTION_LEAVE_APPROVE, 'Leave Approved'),
        (ACTION_LEAVE_REJECT,  'Leave Rejected'),
        (ACTION_EMP_CREATE,    'Employee Created'),
        (ACTION_EMP_UPDATE,    'Employee Updated'),
        (ACTION_EMP_DELETE,    'Employee Deleted'),
        (ACTION_SETTINGS,      'Settings Changed'),
        (ACTION_OTHER,         'Other'),
    ]

    user       = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    action     = models.CharField(max_length=50, choices=ACTION_CHOICES, default=ACTION_OTHER)
    target     = models.CharField(max_length=255, blank=True, null=True, help_text="The object or record affected")
    details    = models.TextField(blank=True, null=True, help_text="Additional descriptive text")
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    # Extra denormalised display field (used in GlobalSearch serializer)
    name = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Audit Log'
        verbose_name_plural = 'Audit Logs'

    def __str__(self):
        actor = self.user.username if self.user else 'system'
        return f"[{self.created_at:%Y-%m-%d %H:%M}] {actor} — {self.action}"

    def save(self, *args, **kwargs):
        # Auto-populate the display name from the linked user
        if not self.name and self.user:
            self.name = self.user.get_full_name() or self.user.username
        super().save(*args, **kwargs)


class SystemSetting(models.Model):
    """
    Key-value store for system-wide configuration managed via the dashboard.
    """
    key        = models.CharField(max_length=100, unique=True)
    value      = models.TextField(blank=True, default='')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['key']
        verbose_name = 'System Setting'
        verbose_name_plural = 'System Settings'

    def __str__(self):
        return f"{self.key} = {self.value}"

    @classmethod
    def get(cls, key, default=None):
        """Helper: get a setting value by key, returning default if not found."""
        try:
            return cls.objects.get(key=key).value
        except cls.DoesNotExist:
            return default

    @classmethod
    def set(cls, key, value):
        """Helper: create or update a setting."""
        obj, _ = cls.objects.update_or_create(key=key, defaults={'value': str(value)})
        return obj
