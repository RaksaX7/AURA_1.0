from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST, require_GET
from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.contrib.auth.models import User
from django.db.models import Count, Q
import json
import logging

from .models import Employee, Shift, EmployeeShiftAssignment, ShiftChangeLog
from .forms import ShiftAssignmentForm

logger = logging.getLogger(__name__)

@login_required
def shift_management_view(request):
    """Shift management dashboard view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access shift management.')
        return redirect('dashboard')
    
    # Get all shifts
    shifts = Shift.objects.filter(is_active=True).prefetch_related('employee_assignments__employee__user')
    
    # Get shift statistics
    shift_stats = []
    for shift in shifts:
        active_assignments = shift.employee_assignments.filter(is_active=True)
        shift_stats.append({
            'shift': shift,
            'active_count': active_assignments.count(),
            'employees': active_assignments.select_related('employee__user')[:5],  # First 5 employees
            'total_employees': active_assignments.count()
        })
    
    # Get recent shift changes
    recent_changes = ShiftChangeLog.objects.select_related(
        'employee__user', 'shift', 'changed_by'
    ).order_by('-timestamp')[:10]
    
    context = {
        'user': request.user,
        'employee': employee,
        'shift_stats': shift_stats,
        'recent_changes': recent_changes,
        'shifts': shifts,
    }
    
    return render(request, 'accounts/shift_management_dashboard.html', context)


@login_required
@require_POST
@csrf_exempt
def assign_employee_to_shift(request):
    """API endpoint to assign an employee to a shift"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee profile not found.'}, status=400)
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'success': False, 'error': 'You do not have permission to assign shifts.'}, status=403)
    
    try:
        data = json.loads(request.body)
        employee_id = data.get('employee_id')
        shift_name = data.get('shift_name')
        reason = data.get('reason', '')
        
        if not employee_id or not shift_name:
            return JsonResponse({'success': False, 'error': 'Employee ID and shift name are required.'}, status=400)
        
        # Validate shift name
        try:
            shift = Shift.objects.get(name=shift_name, is_active=True)
        except Shift.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Invalid or inactive shift.'}, status=400)
        
        # Get employee to assign
        try:
            target_employee = Employee.objects.get(id=employee_id, is_active=True)
        except Employee.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Employee not found or inactive.'}, status=400)
        
        # Perform the assignment with atomic transaction
        with transaction.atomic():
            # Assign employee to shift
            assignment = target_employee.assign_to_shift(
                shift=shift,
                assigned_by=request.user,
                reason=reason
            )
            
            # Log success
            logger.info(
                f"Shift assignment successful: {target_employee.user.get_full_name()} "
                f"assigned to {shift.get_name_display()} by {request.user.username}"
            )
        
        return JsonResponse({
            'success': True,
            'message': f'{target_employee.user.get_full_name()} successfully assigned to {shift.get_name_display()}',
            'employee_name': target_employee.user.get_full_name(),
            'shift_name': shift.get_name_display(),
            'shift_id': shift.name,
            'assignment_id': assignment.id
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'error': 'Invalid JSON data.'}, status=400)
    except ValidationError as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)
    except Exception as e:
        logger.error(f"Shift assignment error: {str(e)}")
        return JsonResponse({'success': False, 'error': 'An error occurred while processing the assignment.'}, status=500)


@login_required
@require_POST
@csrf_exempt
def remove_employee_from_shift(request):
    """API endpoint to remove an employee from their current shift"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee profile not found.'}, status=400)
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'success': False, 'error': 'You do not have permission to remove shifts.'}, status=403)
    
    try:
        data = json.loads(request.body)
        employee_id = data.get('employee_id')
        reason = data.get('reason', '')
        
        if not employee_id:
            return JsonResponse({'success': False, 'error': 'Employee ID is required.'}, status=400)
        
        # Get employee to remove from shift
        try:
            target_employee = Employee.objects.get(id=employee_id, is_active=True)
        except Employee.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Employee not found or inactive.'}, status=400)
        
        # Perform the removal with atomic transaction
        with transaction.atomic():
            # Remove employee from shift
            success = target_employee.remove_from_shift(
                deactivated_by=request.user,
                reason=reason
            )
            
            if success:
                logger.info(
                    f"Shift removal successful: {target_employee.user.get_full_name()} "
                    f"removed from shift by {request.user.username}"
                )
                
                return JsonResponse({
                    'success': True,
                    'message': f'{target_employee.user.get_full_name()} successfully removed from shift',
                    'employee_name': target_employee.user.get_full_name()
                })
            else:
                return JsonResponse({
                    'success': False,
                    'error': f'{target_employee.user.get_full_name()} is not currently assigned to any shift'
                }, status=400)
        
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'error': 'Invalid JSON data.'}, status=400)
    except Exception as e:
        logger.error(f"Shift removal error: {str(e)}")
        return JsonResponse({'success': False, 'error': 'An error occurred while processing the removal.'}, status=500)


@login_required
@require_GET
def get_employee_shift_status(request, employee_id):
    """API endpoint to get an employee's current shift status"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee profile not found.'}, status=400)
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'success': False, 'error': 'You do not have permission to view shift status.'}, status=403)
    
    try:
        target_employee = Employee.objects.get(id=employee_id, is_active=True)
        current_shift = target_employee.get_current_shift()
        
        if current_shift:
            assignment = target_employee.shift_assignments.filter(
                shift=current_shift, 
                is_active=True
            ).first()
            
            return JsonResponse({
                'success': True,
                'has_shift': True,
                'shift_name': current_shift.get_name_display(),
                'shift_id': current_shift.name,
                'start_date': assignment.start_date.isoformat() if assignment.start_date else None,
                'assigned_by': assignment.assigned_by.username if assignment.assigned_by else None,
                'employee_name': target_employee.user.get_full_name()
            })
        else:
            return JsonResponse({
                'success': True,
                'has_shift': False,
                'employee_name': target_employee.user.get_full_name()
            })
            
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee not found or inactive.'}, status=400)
    except Exception as e:
        logger.error(f"Get shift status error: {str(e)}")
        return JsonResponse({'success': False, 'error': 'An error occurred while retrieving shift status.'}, status=500)


@login_required
@require_GET
def get_shift_assignments(request, shift_name):
    """API endpoint to get all employees assigned to a specific shift"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee profile not found.'}, status=400)
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'success': False, 'error': 'You do not have permission to view shift assignments.'}, status=403)
    
    try:
        shift = Shift.objects.get(name=shift_name, is_active=True)
        assignments = shift.employee_assignments.filter(is_active=True).select_related(
            'employee__user'
        ).order_by('employee__user__last_name', 'employee__user__first_name')
        
        employees_data = []
        for assignment in assignments:
            employees_data.append({
                'id': assignment.employee.id,
                'name': assignment.employee.user.get_full_name(),
                'username': assignment.employee.user.username,
                'employee_id': assignment.employee.employee_id,
                'department': assignment.employee.department,
                'start_date': assignment.start_date.isoformat() if assignment.start_date else None,
                'assigned_by': assignment.assigned_by.username if assignment.assigned_by else None
            })
        
        return JsonResponse({
            'success': True,
            'shift_name': shift.get_name_display(),
            'shift_id': shift.name,
            'employee_count': len(employees_data),
            'employees': employees_data
        })
        
    except Shift.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Shift not found or inactive.'}, status=400)
    except Exception as e:
        logger.error(f"Get shift assignments error: {str(e)}")
        return JsonResponse({'success': False, 'error': 'An error occurred while retrieving shift assignments.'}, status=500)


@login_required
@require_GET
def get_shift_change_log(request, employee_id):
    """API endpoint to get shift change history for an employee"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee profile not found.'}, status=400)
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'success': False, 'error': 'You do not have permission to view shift logs.'}, status=403)
    
    try:
        target_employee = Employee.objects.get(id=employee_id, is_active=True)
        logs = target_employee.shift_change_logs.select_related(
            'shift', 'previous_shift', 'changed_by'
        ).order_by('-timestamp')[:20]
        
        logs_data = []
        for log in logs:
            logs_data.append({
                'action': log.action,
                'action_display': dict(ShiftChangeLog.ACTION_CHOICES).get(log.action, log.action),
                'shift_name': log.shift.get_name_display() if log.shift else None,
                'previous_shift_name': log.previous_shift.get_name_display() if log.previous_shift else None,
                'changed_by': log.changed_by.username if log.changed_by else None,
                'reason': log.reason,
                'timestamp': log.timestamp.isoformat()
            })
        
        return JsonResponse({
            'success': True,
            'employee_name': target_employee.user.get_full_name(),
            'logs': logs_data,
            'total_logs': len(logs_data)
        })
        
    except Employee.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Employee not found or inactive.'}, status=400)
    except Exception as e:
        logger.error(f"Get shift change log error: {str(e)}")
        return JsonResponse({'success': False, 'error': 'An error occurred while retrieving shift logs.'}, status=500)


@login_required
def shift_assignment_page(request):
    """Shift assignment page with form"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access shift assignment.')
        return redirect('dashboard')
    
    if request.method == 'POST':
        form = ShiftAssignmentForm(request.POST)
        if form.is_valid():
            target_employee = form.cleaned_data['employee']
            shift = form.cleaned_data['shift']
            reason = form.cleaned_data.get('reason', '')
            
            try:
                with transaction.atomic():
                    assignment = target_employee.assign_to_shift(
                        shift=shift,
                        assigned_by=request.user,
                        reason=reason
                    )
                    
                    messages.success(
                        request, 
                        f'{target_employee.user.get_full_name()} successfully assigned to {shift.get_name_display()}'
                    )
                    
                    logger.info(
                        f"Shift assignment via form: {target_employee.user.get_full_name()} "
                        f"assigned to {shift.get_name_display()} by {request.user.username}"
                    )
                    
                    return redirect('shift_assignment_page')
                    
            except ValidationError as e:
                form.add_error(None, str(e))
            except Exception as e:
                form.add_error(None, f'An error occurred: {str(e)}')
    else:
        form = ShiftAssignmentForm()
    
    # Get all employees and shifts for the form
    employees = Employee.objects.filter(is_active=True).select_related('user').order_by('user__last_name', 'user__first_name')
    shifts = Shift.objects.filter(is_active=True).order_by('start_time')
    
    context = {
        'user': request.user,
        'employee': employee,
        'form': form,
        'employees': employees,
        'shifts': shifts,
    }
    
    return render(request, 'accounts/shift_assignment_form.html', context)


@login_required
def shift_audit_log_view(request):
    """Shift audit log view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has shift management access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to view shift audit logs.')
        return redirect('dashboard')
    
    # Get filter parameters
    employee_filter = request.GET.get('employee', '')
    action_filter = request.GET.get('action', '')
    date_from = request.GET.get('date_from', '')
    date_to = request.GET.get('date_to', '')
    
    # Build queryset
    logs = ShiftChangeLog.objects.select_related(
        'employee__user', 'shift', 'previous_shift', 'changed_by'
    ).order_by('-timestamp')
    
    if employee_filter:
        logs = logs.filter(
            Q(employee__user__first_name__icontains=employee_filter) |
            Q(employee__user__last_name__icontains=employee_filter) |
            Q(employee__user__username__icontains=employee_filter)
        )
    
    if action_filter:
        logs = logs.filter(action=action_filter)
    
    if date_from:
        try:
            from_date = timezone.datetime.strptime(date_from, '%Y-%m-%d').date()
            logs = logs.filter(timestamp__date__gte=from_date)
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = timezone.datetime.strptime(date_to, '%Y-%m-%d').date()
            logs = logs.filter(timestamp__date__lte=to_date)
        except ValueError:
            pass
    
    # Get statistics
    total_changes = logs.count()
    action_stats = logs.values('action').annotate(count=Count('action')).order_by('-count')
    
    context = {
        'user': request.user,
        'employee': employee,
        'logs': logs[:100],  # Limit to first 100 entries
        'total_changes': total_changes,
        'action_stats': action_stats,
        'employee_filter': employee_filter,
        'action_filter': action_filter,
        'date_from': date_from,
        'date_to': date_to,
        'action_choices': ShiftChangeLog.ACTION_CHOICES,
    }
    
    return render(request, 'accounts/shift_audit_log.html', context)
