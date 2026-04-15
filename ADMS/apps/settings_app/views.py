from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.contrib.auth.models import User
from apps.accounts.models import Employee
from .models import AttendanceRule, QRSetting, Department, SystemPreference, AdminLog, UserInvitation
from .forms import (
    AttendanceRuleForm, QRSettingForm, DepartmentForm, SystemPreferenceForm,
    UserRoleForm, UserStatusForm, UserInvitationForm
)


@login_required
def settings_dashboard(request):
    """
    Main settings dashboard that loads all configuration data and forms.
    """
    if not request.user.is_staff:
        messages.error(request, "You do not have permission to access this page.")
        return redirect('dashboard')

    # Get or create default settings
    attendance_rule, _ = AttendanceRule.objects.get_or_create(id=1)
    qr_setting, _ = QRSetting.objects.get_or_create(id=1)
    system_preference, _ = SystemPreference.objects.get_or_create(id=1)
    
    # Get all data for the dashboard
    departments = Department.objects.all().order_by('name')
    users = User.objects.filter(is_staff=False).select_related('employee').order_by('first_name')
    recent_logs = AdminLog.objects.select_related('admin_user', 'target_user', 'target_department').order_by('-created_at')[:15]
    pending_invitations = UserInvitation.objects.filter(is_accepted=False).order_by('-created_at')
    
    # Initialize forms with instances
    context = {
        'attendance_rule_form': AttendanceRuleForm(instance=attendance_rule),
        'qr_setting_form': QRSettingForm(instance=qr_setting),
        'system_preference_form': SystemPreferenceForm(instance=system_preference),
        'department_form': DepartmentForm(),
        'user_role_form': UserRoleForm(),
        'user_status_form': UserStatusForm(),
        'user_invitation_form': UserInvitationForm(),
        'departments': departments,
        'users': users,
        'recent_logs': recent_logs,
        'pending_invitations': pending_invitations,
    }
    
    return render(request, 'settings_app/admin_settings.html', context)


@login_required
def update_attendance_rule(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)
    
    rule, _ = AttendanceRule.objects.get_or_create(id=1)
    form = AttendanceRuleForm(request.POST, instance=rule)
    
    if form.is_valid():
        form.save()
        AdminLog.objects.create(admin_user=request.user, action_type='ATTENDANCE_RULE_UPDATED', description="Updated attendance rules.")
        return JsonResponse({'success': True, 'message': 'Attendance rules updated successfully!'})
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def update_qr_setting(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)
        
    setting, _ = QRSetting.objects.get_or_create(id=1)
    form = QRSettingForm(request.POST, instance=setting)
    
    if form.is_valid():
        form.save()
        AdminLog.objects.create(admin_user=request.user, action_type='QR_SETTING_UPDATED', description="Updated QR settings.")
        return JsonResponse({'success': True, 'message': 'QR settings updated successfully!'})
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def update_system_preference(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    preference, _ = SystemPreference.objects.get_or_create(id=1)
    form = SystemPreferenceForm(request.POST, instance=preference)
    
    if form.is_valid():
        form.save()
        AdminLog.objects.create(admin_user=request.user, action_type='SYSTEM_PREF_UPDATED', description="Updated system preferences.")
        return JsonResponse({'success': True, 'message': 'System preferences updated successfully!'})
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def create_department(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    form = DepartmentForm(request.POST)
    if form.is_valid():
        department = form.save()
        AdminLog.objects.create(admin_user=request.user, action_type='DEPARTMENT_CREATED', description=f"Created department: {department.name}", target_department=department)
        return JsonResponse({'success': True, 'message': f'Department "{department.name}" created successfully!'})
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def update_department(request, department_id):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    department = get_object_or_404(Department, id=department_id)
    form = DepartmentForm(request.POST, instance=department)
    
    if form.is_valid():
        form.save()
        AdminLog.objects.create(admin_user=request.user, action_type='DEPARTMENT_UPDATED', description=f"Updated department: {department.name}", target_department=department)
        return JsonResponse({'success': True, 'message': f'Department "{department.name}" updated successfully!'})
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def delete_department(request, department_id):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    department = get_object_or_404(Department, id=department_id)
    if Employee.objects.filter(department=department).exists():
        return JsonResponse({'error': 'Cannot delete department with assigned employees.'}, status=400)
    
    department_name = department.name
    department.delete()
    AdminLog.objects.create(admin_user=request.user, action_type='DEPARTMENT_DELETED', description=f"Deleted department: {department_name}")
    return JsonResponse({'success': True, 'message': f'Department "{department_name}" deleted successfully!'})


@login_required
def assign_user_role(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    form = UserRoleForm(request.POST)
    if form.is_valid():
        if form.save(admin_user=request.user):
            user = form.cleaned_data['user']
            role = form.cleaned_data['role']
            return JsonResponse({'success': True, 'message': f'Role {role} assigned to {user.get_full_name() or user.username}!'})
        return JsonResponse({'error': 'Could not save role.'}, status=500)
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def toggle_user_status(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    form = UserStatusForm(request.POST)
    if form.is_valid():
        if form.save(admin_user=request.user):
            user = form.cleaned_data['user']
            status = "enabled" if form.cleaned_data['is_active'] else "disabled"
            return JsonResponse({'success': True, 'message': f'User {user.get_full_name() or user.username} has been {status}.'})
        return JsonResponse({'error': 'Could not update user status.'}, status=500)
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def invite_user(request):
    if request.method != 'POST' or not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)

    form = UserInvitationForm(request.POST)
    if form.is_valid():
        invitation = form.save(commit=False)
        invitation.invited_by = request.user
        invitation.save()
        AdminLog.objects.create(admin_user=request.user, action_type='USER_INVITED', description=f"Invited {invitation.email} as {invitation.role}.")
        # In a real application, you would send an email here
        return JsonResponse({'success': True, 'message': f'Invitation sent to {invitation.email}!'})
    return JsonResponse({'error': 'Validation failed', 'details': form.errors}, status=400)


@login_required
def get_department_details(request, department_id):
    if not request.user.is_staff:
        return JsonResponse({'error': 'Forbidden'}, status=403)
    department = get_object_or_404(Department, id=department_id)
    data = {
        'id': department.id,
        'name': department.name,
        'description': department.description,
        'manager_id': department.manager.id if department.manager else '',
        'is_active': department.is_active,
    }
    return JsonResponse({'success': True, 'department': data})
