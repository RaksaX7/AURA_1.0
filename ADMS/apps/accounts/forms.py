from django import forms
from django.contrib.auth.models import User
from django.contrib.auth.forms import AuthenticationForm
from .models import Employee, LeaveRequest, Announcement, JobPosting, PayrollRecord, PerformanceReview
from django.core.exceptions import ValidationError

# Department choices with typical company departments
DEPARTMENT_CHOICES = [
    ('', '--- Select Department ---'),
    ('HR', 'Human Resources'),
    ('IT', 'Information Technology'),
    ('Finance', 'Finance'),
    ('Marketing', 'Marketing'),
    ('Sales', 'Sales'),
    ('Operations', 'Operations'),
    ('Engineering', 'Engineering'),
    ('Customer Service', 'Customer Service'),
    ('Legal', 'Legal'),
    ('Procurement', 'Procurement'),
    ('Quality Assurance', 'Quality Assurance'),
    ('Research & Development', 'Research & Development'),
    ('Administration', 'Administration'),
    ('Production', 'Production'),
    ('Logistics', 'Logistics'),
    ('Business Development', 'Business Development'),
    ('Accounting', 'Accounting'),
    ('Management', 'Management'),
    ('Other', 'Other'),
]

class EmployeeForm(forms.ModelForm):
    # Fields from User model
    username = forms.CharField(max_length=150, required=True, label="Username")
    first_name = forms.CharField(max_length=30, required=True, label="First Name")
    last_name = forms.CharField(max_length=150, required=True, label="Last Name")
    email = forms.EmailField(required=True, label="Email")
    
    # Password fields
    password = forms.CharField(widget=forms.PasswordInput, required=False, label="Password")
    password_confirm = forms.CharField(widget=forms.PasswordInput, required=False, label="Confirm Password")

    class Meta:
        model = Employee
        fields = ['department', 'role', 'is_active']
        widgets = {
            'department': forms.Select(choices=DEPARTMENT_CHOICES, attrs={'class': 'form-control'}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # If we are editing an existing employee
        if self.instance and self.instance.pk:
            # Populate user fields from the user instance
            self.fields['username'].initial = self.instance.user.username
            self.fields['first_name'].initial = self.instance.user.first_name
            self.fields['last_name'].initial = self.instance.user.last_name
            self.fields['email'].initial = self.instance.user.email
            
            # Password is not required when editing
            self.fields['password'].required = False
            self.fields['password_confirm'].required = False
            self.fields['password'].help_text = "Leave blank to keep the current password."
        else:
            # Password is required for new employees
            self.fields['password'].required = True
            self.fields['password_confirm'].required = True

    def clean_username(self):
        username = self.cleaned_data['username']
        # Check if username already exists, excluding the current user if editing
        user_query = User.objects.filter(username=username)
        if self.instance and self.instance.pk:
            user_query = user_query.exclude(pk=self.instance.user.pk)
        if user_query.exists():
            raise ValidationError("A user with this username already exists.")
        return username

    def clean(self):
        cleaned_data = super().clean()
        password = cleaned_data.get("password")
        password_confirm = cleaned_data.get("password_confirm")

        # If creating a new user or if the password is being changed
        if password or (not self.instance or not self.instance.pk):
            if password != password_confirm:
                self.add_error('password_confirm', "Passwords do not match.")
        return cleaned_data

    def save(self, commit=True):
        # If this is a new employee (no instance)
        if not self.instance or not self.instance.pk:
            # Create a new user
            user = User.objects.create_user(
                username=self.cleaned_data['username'],
                email=self.cleaned_data['email'],
                first_name=self.cleaned_data['first_name'],
                last_name=self.cleaned_data['last_name'],
            )
            user.set_password(self.cleaned_data['password'])
            # We need to save the user before we can associate it with the employee
            if commit:
                user.save()
            self.instance.user = user # Associate user with the new employee
        else:
            # Update existing user
            user = self.instance.user
            user.username = self.cleaned_data['username']
            user.first_name = self.cleaned_data['first_name']
            user.last_name = self.cleaned_data['last_name']
            user.email = self.cleaned_data['email']
            
            # Update password if provided
            if self.cleaned_data.get('password'):
                user.set_password(self.cleaned_data['password'])

            if commit:
                user.save()
        
        # Save the Employee instance
        return super().save(commit=commit)


class LoginForm(AuthenticationForm):
    username = forms.CharField(
        widget=forms.TextInput(attrs={
            'class': 'w-full bg-transparent border border-white border-opacity-30 rounded-lg px-4 py-3 pl-10 text-white placeholder-white placeholder-opacity-50 focus:outline-none focus:border-white focus:border-opacity-80',
            'placeholder': 'Username'
        })
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'class': 'w-full bg-transparent border border-white border-opacity-30 rounded-lg px-4 py-3 pl-10 text-white placeholder-white placeholder-opacity-50 focus:outline-none focus:border-white focus:border-opacity-80',
            'placeholder': 'Password'
        })
    )


class LeaveRequestForm(forms.ModelForm):
    """Form for creating leave requests"""
    class Meta:
        model = LeaveRequest
        fields = ['leave_type', 'start_date', 'end_date', 'reason']
        widgets = {
            'start_date': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'end_date': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'reason': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
            'leave_type': forms.Select(attrs={'class': 'form-control'}),
        }


class AnnouncementForm(forms.ModelForm):
    """Form for creating announcements"""
    class Meta:
        model = Announcement
        fields = ['title', 'content', 'priority', 'is_active']
        widgets = {
            'title': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Announcement Title'}),
            'content': forms.Textarea(attrs={'rows': 4, 'class': 'form-control', 'placeholder': 'Announcement content...'}),
            'priority': forms.Select(attrs={'class': 'form-control'}),
        }


class JobPostingForm(forms.ModelForm):
    """Form for creating job postings"""
    class Meta:
        model = JobPosting
        fields = ['title', 'department', 'description', 'requirements', 'location', 'salary_range', 'status', 'closing_date']
        widgets = {
            'title': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Job Title'}),
            'department': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Department'}),
            'description': forms.Textarea(attrs={'rows': 4, 'class': 'form-control'}),
            'requirements': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
            'location': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Location'}),
            'salary_range': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'e.g., $50,000 - $70,000'}),
            'closing_date': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
        }


class PayrollForm(forms.ModelForm):
    """Form for creating payroll records"""
    class Meta:
        model = PayrollRecord
        fields = ['employee', 'month', 'year', 'base_salary', 'bonuses', 'deductions', 'tax', 'status']
        widgets = {
            'month': forms.NumberInput(attrs={'class': 'form-control', 'min': 1, 'max': 12}),
            'year': forms.NumberInput(attrs={'class': 'form-control', 'min': 2020}),
            'base_salary': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01'}),
            'bonuses': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01'}),
            'deductions': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01'}),
            'tax': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01'}),
        }


class PerformanceReviewForm(forms.ModelForm):
    """Form for creating performance reviews"""
    class Meta:
        model = PerformanceReview
        fields = ['employee', 'review_period_start', 'review_period_end', 'rating', 'strengths', 'areas_for_improvement', 'goals', 'comments']
        widgets = {
            'review_period_start': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'review_period_end': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'rating': forms.Select(attrs={'class': 'form-control'}),
            'strengths': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
            'areas_for_improvement': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
            'goals': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
            'comments': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
        }
