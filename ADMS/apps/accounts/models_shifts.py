from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from django.core.exceptions import ValidationError
from django.db import transaction
import logging

logger = logging.getLogger(__name__)

class Shift(models.Model):
    """Shift model for managing different work shifts"""
    SHIFT_MORNING = 'MORNING'
    SHIFT_DAY = 'DAY'
    SHIFT_EVENING = 'EVENING'
    SHIFT_NIGHT = 'NIGHT'
    
    SHIFT_CHOICES = [
        (SHIFT_MORNING, 'Morning Shift'),
        (SHIFT_DAY, 'Day Shift'),
        (SHIFT_EVENING, 'Evening Shift'),
        (SHIFT_NIGHT, 'Night Shift'),
    ]
    
    name = models.CharField(max_length=50, choices=SHIFT_CHOICES, unique=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['start_time']
    
    def __str__(self):
        return f"{self.get_name_display()} ({self.start_time.strftime('%H:%M')} - {self.end_time.strftime('%H:%M')})"
    
    def clean(self):
        """Validate shift times"""
        if self.start_time >= self.end_time:
            raise ValidationError('Start time must be before end time')
    
    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)


class EmployeeShiftAssignment(models.Model):
    """Employee shift assignment model with proper data integrity"""
    employee = models.ForeignKey('Employee', on_delete=models.CASCADE, related_name='shift_assignments')
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE, related_name='employee_assignments')
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    assigned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='shift_assignments_created')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['employee', 'shift', 'start_date']
        ordering = ['-start_date']
        indexes = [
            models.Index(fields=['employee', 'is_active']),
            models.Index(fields=['shift', 'is_active']),
            models.Index(fields=['start_date', 'end_date']),
        ]
    
    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.shift.get_name_display()} ({self.start_date} - {self.end_date or 'Present'})"
    
    def clean(self):
        """Validate shift assignment"""
        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValidationError('Start date must be before end date')
        
        # Check for overlapping assignments for the same employee
        if self.pk is None:  # Only for new assignments
            overlapping = EmployeeShiftAssignment.objects.filter(
                employee=self.employee,
                is_active=True
            ).exclude(pk=self.pk)
            
            if self.end_date:
                overlapping = overlapping.filter(
                    models.Q(end_date__isnull=True) |
                    models.Q(end_date__gte=self.start_date)
                ).filter(
                    start_date__lte=self.end_date
                )
            else:
                overlapping = overlapping.filter(
                    models.Q(end_date__isnull=True) |
                    models.Q(end_date__gte=self.start_date)
                )
            
            if overlapping.exists():
                raise ValidationError('Employee already has an active shift assignment that overlaps with this period')
    
    def save(self, *args, **kwargs):
        self.full_clean()
        
        # Use atomic transaction to ensure data consistency
        with transaction.atomic():
            # Deactivate any overlapping assignments for this employee
            if self.is_active:
                EmployeeShiftAssignment.objects.filter(
                    employee=self.employee,
                    is_active=True
                ).exclude(pk=self.pk).update(is_active=False)
            
            super().save(*args, **kwargs)
            
            # Log the assignment change
            logger.info(
                f"Shift assignment updated: Employee {self.employee.user.username} "
                f"assigned to {self.shift.get_name_display()} "
                f"from {self.start_date} to {self.end_date or 'Present'} "
                f"by {self.assigned_by.username if self.assigned_by else 'System'}"
            )
    
    def deactivate(self, deactivated_by=None):
        """Deactivate this shift assignment"""
        self.is_active = False
        self.end_date = timezone.now().date()
        self.save()
        
        logger.info(
            f"Shift assignment deactivated: Employee {self.employee.user.username} "
            f"removed from {self.shift.get_name_display()} "
            f"by {deactivated_by.username if deactivated_by else 'System'}"
        )


class ShiftSchedule(models.Model):
    """Shift schedule model for managing weekly schedules"""
    DAY_MONDAY = 'MONDAY'
    DAY_TUESDAY = 'TUESDAY'
    DAY_WEDNESDAY = 'WEDNESDAY'
    DAY_THURSDAY = 'THURSDAY'
    DAY_FRIDAY = 'FRIDAY'
    DAY_SATURDAY = 'SATURDAY'
    DAY_SUNDAY = 'SUNDAY'
    
    DAY_CHOICES = [
        (DAY_MONDAY, 'Monday'),
        (DAY_TUESDAY, 'Tuesday'),
        (DAY_WEDNESDAY, 'Wednesday'),
        (DAY_THURSDAY, 'Thursday'),
        (DAY_FRIDAY, 'Friday'),
        (DAY_SATURDAY, 'Saturday'),
        (DAY_SUNDAY, 'Sunday'),
    ]
    
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE, related_name='schedules')
    day_of_week = models.CharField(max_length=10, choices=DAY_CHOICES)
    is_working_day = models.BooleanField(default=True)
    start_time_override = models.TimeField(null=True, blank=True)
    end_time_override = models.TimeField(null=True, blank=True)
    
    class Meta:
        unique_together = ['shift', 'day_of_week']
        ordering = ['day_of_week']
    
    def __str__(self):
        return f"{self.shift.get_name_display()} - {self.get_day_of_week_display()}"
    
    @property
    def effective_start_time(self):
        """Get the effective start time for this day"""
        return self.start_time_override or self.shift.start_time
    
    @property
    def effective_end_time(self):
        """Get the effective end time for this day"""
        return self.end_time_override or self.shift.end_time


class ShiftChangeLog(models.Model):
    """Audit log for shift assignment changes"""
    ACTION_ASSIGNED = 'ASSIGNED'
    ACTION_REASSIGNED = 'REASSIGNED'
    ACTION_DEACTIVATED = 'DEACTIVATED'
    ACTION_DELETED = 'DELETED'
    
    ACTION_CHOICES = [
        (ACTION_ASSIGNED, 'Assigned'),
        (ACTION_REASSIGNED, 'Reassigned'),
        (ACTION_DEACTIVATED, 'Deactivated'),
        (ACTION_DELETED, 'Deleted'),
    ]
    
    employee = models.ForeignKey('Employee', on_delete=models.CASCADE, related_name='shift_change_logs')
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE, related_name='change_logs')
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    previous_shift = models.ForeignKey(Shift, on_delete=models.SET_NULL, null=True, blank=True, related_name='previous_assignments')
    changed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='shift_changes_made')
    reason = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-timestamp']
    
    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.action} to {self.shift.get_name_display()} at {self.timestamp}"


# Add methods to Employee model for shift management
def get_current_shift(self):
    """Get the current active shift assignment for this employee"""
    try:
        assignment = self.shift_assignments.filter(is_active=True).first()
        return assignment.shift if assignment else None
    except Exception:
        return None

def get_shift_history(self):
    """Get shift assignment history for this employee"""
    return self.shift_assignments.order_by('-start_date')

def assign_to_shift(self, shift, assigned_by=None, reason=""):
    """Assign employee to a shift with proper validation and logging"""
    from django.utils import timezone
    
    # Create or update shift assignment
    assignment, created = EmployeeShiftAssignment.objects.get_or_create(
        employee=self,
        shift=shift,
        start_date=timezone.now().date(),
        defaults={
            'assigned_by': assigned_by,
            'is_active': True
        }
    )
    
    if not created:
        # Update existing assignment
        assignment.is_active = True
        assignment.assigned_by = assigned_by
        assignment.save()
    
    # Log the change
    ShiftChangeLog.objects.create(
        employee=self,
        shift=shift,
        action=ShiftChangeLog.ACTION_ASSIGNED if created else ShiftChangeLog.ACTION_REASSIGNED,
        changed_by=assigned_by,
        reason=reason
    )
    
    return assignment

def remove_from_shift(self, deactivated_by=None, reason=""):
    """Remove employee from current shift"""
    current_assignment = self.shift_assignments.filter(is_active=True).first()
    if current_assignment:
        previous_shift = current_assignment.shift
        current_assignment.deactivate(deactivated_by)
        
        # Log the change
        ShiftChangeLog.objects.create(
            employee=self,
            shift=None,
            action=ShiftChangeLog.ACTION_DEACTIVATED,
            previous_shift=previous_shift,
            changed_by=deactivated_by,
            reason=reason
        )
        
        return True
    return False

# Add these methods to the Employee model
Employee.add_to_class('get_current_shift', get_current_shift)
Employee.add_to_class('get_shift_history', get_shift_history)
Employee.add_to_class('assign_to_shift', assign_to_shift)
Employee.add_to_class('remove_from_shift', remove_from_shift)
