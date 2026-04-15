from django.db import models
from django.contrib.auth.models import User
import uuid
from datetime import datetime, timedelta, date, time
from django.utils import timezone


class Employee(models.Model):
    ROLE_ADMIN = "ADMIN"
    ROLE_HR = "HR"
    ROLE_CEO = "CEO"
    ROLE_USER = "USER"
    ROLE_MANAGER = "MANAGER"
    ROLE_TEAM_LEAD = "TEAM_LEAD"
    ROLE_SUPERVISOR = "SUPERVISOR"
    ROLE_SENIOR = "SENIOR"
    ROLE_JUNIOR = "JUNIOR"
    ROLE_INTERN = "INTERN"
    ROLE_CONSULTANT = "CONSULTANT"
    ROLE_DIRECTOR = "DIRECTOR"
    ROLE_VP = "VP"
    ROLE_CTO = "CTO"
    ROLE_CFO = "CFO"
    ROLE_COO = "COO"
    ROLE_PROJECT_MANAGER = "PROJECT_MANAGER"
    ROLE_BUSINESS_ANALYST = "BUSINESS_ANALYST"
    ROLE_PRODUCT_OWNER = "PRODUCT_OWNER"
    ROLE_SCRUM_MASTER = "SCRUM_MASTER"
    ROLE_LEAD_DEVELOPER = "LEAD_DEVELOPER"
    ROLE_SENIOR_DEVELOPER = "SENIOR_DEVELOPER"
    ROLE_DEVELOPER = "DEVELOPER"
    ROLE_JUNIOR_DEVELOPER = "JUNIOR_DEVELOPER"
    ROLE_QA_LEAD = "QA_LEAD"
    ROLE_QA_ENGINEER = "QA_ENGINEER"
    ROLE_DEVOPS_ENGINEER = "DEVOPS_ENGINEER"
    ROLE_SYSTEM_ADMIN = "SYSTEM_ADMIN"
    ROLE_NETWORK_ADMIN = "NETWORK_ADMIN"
    ROLE_SECURITY_SPECIALIST = "SECURITY_SPECIALIST"
    ROLE_DATA_ANALYST = "DATA_ANALYST"
    ROLE_DATA_SCIENTIST = "DATA_SCIENTIST"
    ROLE_MARKETING_MANAGER = "MARKETING_MANAGER"
    ROLE_SALES_MANAGER = "SALES_MANAGER"
    ROLE_ACCOUNT_MANAGER = "ACCOUNT_MANAGER"
    ROLE_CUSTOMER_SUCCESS = "CUSTOMER_SUCCESS"
    ROLE_SUPPORT_LEAD = "SUPPORT_LEAD"
    ROLE_SUPPORT_SPECIALIST = "SUPPORT_SPECIALIST"
    ROLE_CONTENT_WRITER = "CONTENT_WRITER"
    ROLE_DESIGNER = "DESIGNER"
    ROLE_UX_DESIGNER = "UX_DESIGNER"
    ROLE_UI_DESIGNER = "UI_DESIGNER"
    ROLE_FINANCE_MANAGER = "FINANCE_MANAGER"
    ROLE_ACCOUNTANT = "ACCOUNTANT"
    ROLE_LEGAL_COUNSEL = "LEGAL_COUNSEL"
    ROLE_COMPLIANCE_OFFICER = "COMPLIANCE_OFFICER"
    ROLE_RECRUITER = "RECRUITER"
    ROLE_TALENT_ACQUISITION = "TALENT_ACQUISITION"
    ROLE_TRAINING_SPECIALIST = "TRAINING_SPECIALIST"
    ROLE_OFFICE_MANAGER = "OFFICE_MANAGER"
    ROLE_EXECUTIVE_ASSISTANT = "EXECUTIVE_ASSISTANT"
    
    ROLE_CHOICES = [
        (ROLE_ADMIN, "Admin"),
        (ROLE_CEO, "CEO"),
        (ROLE_CTO, "CTO"),
        (ROLE_CFO, "CFO"),
        (ROLE_COO, "COO"),
        (ROLE_VP, "Vice President"),
        (ROLE_DIRECTOR, "Director"),
        (ROLE_HR, "HR Manager"),
        (ROLE_MANAGER, "Manager"),
        (ROLE_TEAM_LEAD, "Team Lead"),
        (ROLE_SUPERVISOR, "Supervisor"),
        (ROLE_PROJECT_MANAGER, "Project Manager"),
        (ROLE_PRODUCT_OWNER, "Product Owner"),
        (ROLE_SCRUM_MASTER, "Scrum Master"),
        (ROLE_BUSINESS_ANALYST, "Business Analyst"),
        (ROLE_LEAD_DEVELOPER, "Lead Developer"),
        (ROLE_SENIOR_DEVELOPER, "Senior Developer"),
        (ROLE_SENIOR, "Senior Specialist"),
        (ROLE_DEVELOPER, "Developer"),
        (ROLE_QA_LEAD, "QA Lead"),
        (ROLE_QA_ENGINEER, "QA Engineer"),
        (ROLE_DEVOPS_ENGINEER, "DevOps Engineer"),
        (ROLE_SYSTEM_ADMIN, "System Administrator"),
        (ROLE_NETWORK_ADMIN, "Network Administrator"),
        (ROLE_SECURITY_SPECIALIST, "Security Specialist"),
        (ROLE_DATA_ANALYST, "Data Analyst"),
        (ROLE_DATA_SCIENTIST, "Data Scientist"),
        (ROLE_MARKETING_MANAGER, "Marketing Manager"),
        (ROLE_SALES_MANAGER, "Sales Manager"),
        (ROLE_ACCOUNT_MANAGER, "Account Manager"),
        (ROLE_CUSTOMER_SUCCESS, "Customer Success Manager"),
        (ROLE_SUPPORT_LEAD, "Support Lead"),
        (ROLE_SUPPORT_SPECIALIST, "Support Specialist"),
        (ROLE_CONTENT_WRITER, "Content Writer"),
        (ROLE_DESIGNER, "Designer"),
        (ROLE_UX_DESIGNER, "UX Designer"),
        (ROLE_UI_DESIGNER, "UI Designer"),
        (ROLE_FINANCE_MANAGER, "Finance Manager"),
        (ROLE_ACCOUNTANT, "Accountant"),
        (ROLE_LEGAL_COUNSEL, "Legal Counsel"),
        (ROLE_COMPLIANCE_OFFICER, "Compliance Officer"),
        (ROLE_RECRUITER, "Recruiter"),
        (ROLE_TALENT_ACQUISITION, "Talent Acquisition Specialist"),
        (ROLE_TRAINING_SPECIALIST, "Training Specialist"),
        (ROLE_OFFICE_MANAGER, "Office Manager"),
        (ROLE_EXECUTIVE_ASSISTANT, "Executive Assistant"),
        (ROLE_JUNIOR_DEVELOPER, "Junior Developer"),
        (ROLE_JUNIOR, "Junior Specialist"),
        (ROLE_INTERN, "Intern"),
        (ROLE_CONSULTANT, "Consultant"),
        (ROLE_USER, "Employee"),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    employee_id = models.CharField(max_length=20, unique=True, null=True)
    department = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    role = models.CharField(max_length=30, choices=ROLE_CHOICES, default=ROLE_USER)
    leave_balance = models.IntegerField(default=5)
    sick_leave_balance = models.IntegerField(default=5)
    join_date = models.DateField(default=timezone.now)
    dob = models.DateField(null=True, blank=True)
    address = models.TextField(blank=True)
    gender = models.CharField(max_length=10, blank=True, null=True)
    marital_status = models.CharField(max_length=20, blank=True, null=True)
    maternity_leave_balance = models.IntegerField(default=90)
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    def __str__(self):
        return f"{self.user.get_full_name()} ({self.employee_id})"


class QRSession(models.Model):
    """QR code session for attendance marking"""
    session_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    session_type = models.CharField(max_length=20, default='check-in')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='qr_sessions')
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    expires_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    description = models.CharField(max_length=200, blank=True)
    session_lat = models.FloatField(null=True, blank=True)
    session_lng = models.FloatField(null=True, blank=True)
    radius = models.IntegerField(default=100)

    def save(self, *args, **kwargs):
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(minutes=15)  # 15 minutes expiry
        super().save(*args, **kwargs)

    def is_expired(self):
        return timezone.now() > self.expires_at

    def __str__(self):
        return f"QR Session {self.session_token} - {self.created_by.username}"

    class Meta:
        ordering = ['-created_at']


class Attendance(models.Model):
    STATUS_PRESENT = "PRESENT"
    STATUS_ABSENT = "ABSENT"
    STATUS_LATE = "LATE"
    STATUS_LEAVE = "LEAVE"

    STATUS_CHOICES = [
        (STATUS_PRESENT, "Present"),
        (STATUS_ABSENT, "Absent"),
        (STATUS_LATE, "Late"),
        (STATUS_LEAVE, "Leave"),
    ]

    employee = models.ForeignKey(
        Employee, on_delete=models.CASCADE, related_name="attendances"
    )
    date = models.DateField()
    check_in_time = models.TimeField(null=True)
    check_out_time = models.TimeField(null=True, blank=True) 
    work_hours = models.CharField(max_length=20, null=True, blank=True)
    break_out_time = models.TimeField(null=True, blank=True)
    break_in_time = models.TimeField(null=True, blank=True)
    break_time = models.CharField(max_length=20, null=True, blank=True)
    overtime_hours = models.CharField(max_length=20, null=True, blank=True)
    overtime_status = models.CharField(max_length=20, default='PENDING', choices=[('PENDING', 'Pending'), ('APPROVED', 'Approved'), ('REJECTED', 'Rejected')])
    is_late = models.BooleanField(default=False)
    is_early_leave = models.BooleanField(default=False)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PRESENT)
    marked_via = models.CharField(max_length=20, choices=[('QR', 'QR Code'), ('MANUAL', 'Manual')], default='QR')
    qr_session = models.ForeignKey(QRSession, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        unique_together = ['employee', 'date']  # Prevent multiple attendance per user per day
        ordering = ['-date', '-check_in_time']

    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.date} - {self.status}"

    def save(self, *args, **kwargs):
        if self.check_in_time and self.check_out_time:
            # Combine date and time to handle calculations
            in_dt = datetime.combine(self.date, self.check_in_time)
            out_dt = datetime.combine(self.date, self.check_out_time)
            
            # Handle cross-day shifts if out < in (unlikely but safe)
            if out_dt < in_dt:
                out_dt += timedelta(days=1)
                
            diff = out_dt - in_dt
            
            # Subtract break time if exists
            if self.break_out_time and self.break_in_time:
                b_out = datetime.combine(self.date, self.break_out_time)
                b_in = datetime.combine(self.date, self.break_in_time)
                if b_in > b_out:
                    b_diff = b_in - b_out
                    if diff > b_diff:
                        diff = diff - b_diff
            
            hours, remainder = divmod(diff.seconds, 3600)
            minutes, _ = divmod(remainder, 60)
            self.work_hours = f"{hours}h {minutes}m"
            
        super().save(*args, **kwargs)


class LeaveRequest(models.Model):
    """Leave request model for HR management"""
    STATUS_PENDING = "PENDING"
    STATUS_APPROVED = "APPROVED"
    STATUS_REJECTED = "REJECTED"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
    ]

    TYPE_ANNUAL = "ANNUAL"
    TYPE_SICK = "SICK"
    TYPE_PERSONAL = "PERSONAL"
    TYPE_MATERNITY = "MATERNITY"
    TYPE_PATERNITY = "PATERNITY"
    TYPE_UNPAID = "UNPAID"
    TYPE_OTHER = "OTHER"

    TYPE_CHOICES = [
        (TYPE_ANNUAL, "Annual Leave"),
        (TYPE_SICK, "Sick Leave"),
        (TYPE_PERSONAL, "Personal Leave"),
        (TYPE_MATERNITY, "Maternity Leave"),
        (TYPE_PATERNITY, "Paternity Leave"),
        (TYPE_UNPAID, "Unpaid Leave"),
        (TYPE_OTHER, "Other"),
    ]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="leave_requests")
    leave_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default=TYPE_ANNUAL)
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDING)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="approved_leaves")
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.leave_type} - {self.status}"

    @property
    def duration(self):
        """Calculate the duration of leave in days"""
        return (self.end_date - self.start_date).days + 1


class OvertimeRequest(models.Model):
    """Overtime request model for HR management"""
    STATUS_PENDING = "PENDING"
    STATUS_APPROVED = "APPROVED"
    STATUS_REJECTED = "REJECTED"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
    ]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="overtime_requests")
    date = models.DateField()
    hours = models.FloatField()
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default=STATUS_PENDING)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="approved_overtimes")
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.date} - {self.hours} - {self.status}"


class Department(models.Model):
    """Department model for HR management"""
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    manager = models.ForeignKey(Employee, on_delete=models.SET_NULL, null=True, blank=True, related_name="managed_department")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def employee_count(self):
        return Employee.objects.filter(department=self.name).count()


class JobPosting(models.Model):
    """Job posting model for recruitment"""
    STATUS_DRAFT = "DRAFT"
    STATUS_OPEN = "OPEN"
    STATUS_CLOSED = "CLOSED"

    STATUS_CHOICES = [
        (STATUS_DRAFT, "Draft"),
        (STATUS_OPEN, "Open"),
        (STATUS_CLOSED, "Closed"),
    ]

    title = models.CharField(max_length=200)
    department = models.CharField(max_length=100)
    description = models.TextField()
    requirements = models.TextField(blank=True)
    location = models.CharField(max_length=100, blank=True)
    salary_range = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_DRAFT)
    posted_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="job_postings")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    closing_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.department}"


class PayrollRecord(models.Model):
    """Payroll record model for salary management"""
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="payroll_records")
    month = models.IntegerField()  # 1-12
    year = models.IntegerField()
    base_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    bonuses = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    deductions = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    net_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=[('PENDING', 'Pending'), ('PAID', 'Paid')], default='PENDING')
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['employee', 'month', 'year']
        ordering = ['-year', '-month']

    def __str__(self):
        return f"{self.employee.user.get_full_name()} - {self.month}/{self.year}"

    def calculate_net_salary(self):
        self.net_salary = self.base_salary + self.bonuses - self.deductions - self.tax
        return self.net_salary


class Announcement(models.Model):
    """Company announcement model"""
    PRIORITY_LOW = "LOW"
    PRIORITY_MEDIUM = "MEDIUM"
    PRIORITY_HIGH = "HIGH"

    PRIORITY_CHOICES = [
        (PRIORITY_LOW, "Low"),
        (PRIORITY_MEDIUM, "Medium"),
        (PRIORITY_HIGH, "High"),
    ]

    title = models.CharField(max_length=200)
    content = models.TextField()
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default=PRIORITY_MEDIUM)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="announcements")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class PerformanceReview(models.Model):
    """Performance review model"""
    RATING_CHOICES = [
        (1, "Poor"),
        (2, "Below Average"),
        (3, "Average"),
        (4, "Good"),
        (5, "Excellent"),
    ]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="performance_reviews")
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="conducted_reviews")
    review_period_start = models.DateField()
    review_period_end = models.DateField()
    rating = models.IntegerField(choices=RATING_CHOICES)
    strengths = models.TextField(blank=True)
    areas_for_improvement = models.TextField(blank=True)
    goals = models.TextField(blank=True)
    comments = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.employee.user.get_full_name()} - Rating: {self.rating}"


# ============================================
# HOLIDAY MANAGEMENT MODELS
# ============================================

class Holiday(models.Model):
    """Holiday model for managing company holidays"""
    TYPE_PUBLIC = "PUBLIC"
    TYPE_COMPANY = "COMPANY"
    TYPE_OPTIONAL = "OPTIONAL"

    TYPE_CHOICES = [
        (TYPE_PUBLIC, "Public Holiday"),
        (TYPE_COMPANY, "Company Holiday"),
        (TYPE_OPTIONAL, "Optional Holiday"),
    ]

    name = models.CharField(max_length=200)
    date = models.DateField()
    holiday_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default=TYPE_PUBLIC)
    description = models.TextField(blank=True)
    is_recurring = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['date', 'name']
        unique_together = ['name', 'date']

    def __str__(self):
        return f"{self.name} - {self.date.strftime('%Y-%m-%d')}"

    @classmethod
    def get_holidays_by_year(cls, year):
        """Get all holidays for a specific year"""
        return cls.objects.filter(date__year=year, is_active=True).order_by('date')

    @classmethod
    def get_holidays_by_month(cls, year, month):
        """Get all holidays for a specific month"""
        return cls.objects.filter(date__year=year, date__month=month, is_active=True).order_by('date')

    @classmethod
    def get_upcoming_holidays(cls, days=30):
        """Get upcoming holidays within the next N days"""
        from datetime import date, timedelta
        today = date.today()
        future_date = today + timedelta(days=days)
        return cls.objects.filter(
            date__gte=today,
            date__lte=future_date,
            is_active=True
        ).order_by('date')

    @classmethod
    def get_holiday_statistics(cls, year):
        """Get holiday statistics for a year"""
        holidays = cls.get_holidays_by_year(year)
        return {
            'total': holidays.count(),
            'public': holidays.filter(holiday_type=cls.TYPE_PUBLIC).count(),
            'company': holidays.filter(holiday_type=cls.TYPE_COMPANY).count(),
            'optional': holidays.filter(holiday_type=cls.TYPE_OPTIONAL).count(),
        }

    @classmethod
    def get_holidays_for_month(cls, year, month):
        """Get all holidays for a specific month and year"""
        start_date = date(year, month, 1)
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)
        
        return cls.objects.filter(
            date__gte=start_date,
            date__lt=end_date,
            is_active=True
        ).order_by('date')


class HolidayCalendar(models.Model):
    """Calendar settings for work days and weekend configuration"""
    name = models.CharField(max_length=100, default="Default Calendar")
    work_days = models.JSONField(default=list)  # List of work days (0=Monday, 6=Sunday)
    weekend_days = models.JSONField(default=list)  # List of weekend days
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Holiday Calendar"
        verbose_name_plural = "Holiday Calendars"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        # Ensure work_days and weekend_days are properly set
        if not self.work_days:
            self.work_days = [0, 1, 2, 3, 4]  # Monday to Friday
        if not self.weekend_days:
            self.weekend_days = [5, 6]  # Saturday and Sunday
        super().save(*args, **kwargs)


class Shift(models.Model):
    """Shift model for scheduling"""
    name = models.CharField(max_length=100)
    start_time = models.TimeField()
    end_time = models.TimeField()
    break_time = models.IntegerField(default=60)
    color = models.CharField(max_length=20, default="#22d3ee")
    days = models.JSONField(default=list)  # List of day names e.g. ["Mon", "Tue"]
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ShiftAssignment(models.Model):
    """Assignment of employees to shifts"""
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE, related_name="assignments")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="shift_assignments")
    is_active = models.BooleanField(default=True)
    assigned_at = models.DateTimeField(auto_now_add=True)
    assigned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        unique_together = ['shift', 'employee']

    def __str__(self):
        return f"{self.employee} - {self.shift}"


class Notification(models.Model):
    """System and user notifications"""
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    message = models.TextField()
    notif_type = models.CharField(max_length=50)  # 'leave', 'attendance', etc.
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.recipient.username} - {self.notif_type} - {self.created_at}"
