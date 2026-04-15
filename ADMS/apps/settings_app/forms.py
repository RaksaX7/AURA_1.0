from django import forms
from .models import AttendanceRule, QRSetting, SystemPreference, Department, UserInvitation
from django.contrib.auth.models import User

class AttendanceRuleForm(forms.ModelForm):
    class Meta:
        model = AttendanceRule
        fields = '__all__'

class QRSettingForm(forms.ModelForm):
    class Meta:
        model = QRSetting
        fields = '__all__'

class SystemPreferenceForm(forms.ModelForm):
    class Meta:
        model = SystemPreference
        fields = '__all__'

class DepartmentForm(forms.ModelForm):
    class Meta:
        model = Department
        fields = ['name', 'description', 'head', 'is_active']

class UserRoleForm(forms.Form):
    user = forms.ModelChoiceField(queryset=User.objects.all())
    role = forms.ChoiceField(choices=[('admin', 'Admin'), ('manager', 'Manager'), ('employee', 'Employee')])

    def save(self, admin_user):
        # This is a placeholder for the actual logic to assign a role
        pass

class UserStatusForm(forms.Form):
    user = forms.ModelChoiceField(queryset=User.objects.all())
    is_active = forms.BooleanField(required=False)

    def save(self, admin_user):
        # This is a placeholder for the actual logic to toggle user status
        pass

class UserInvitationForm(forms.ModelForm):
    class Meta:
        model = UserInvitation
        fields = ['email', 'role']
