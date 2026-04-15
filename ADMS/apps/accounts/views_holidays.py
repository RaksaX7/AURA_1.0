from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils import timezone
from django.db.models import Q
from datetime import date, datetime, timedelta
import json
from .models import Holiday, HolidayCalendar
from .models import Employee
from django.contrib.admin.views.decorators import staff_member_required

@login_required
def holiday_calendar_view(request):
    """Main holiday calendar view"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    # Verify user has HR access
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access holiday calendar.')
        return redirect('dashboard')
    
    today = date.today()
    current_year = today.year
    current_month = today.month
    
    # Get filter parameters
    year_filter = request.GET.get('year', str(current_year))
    month_filter = request.GET.get('month', str(current_month))
    type_filter = request.GET.get('type', '')
    search_query = request.GET.get('search', '')
    
    try:
        year_filter = int(year_filter)
        month_filter = int(month_filter)
    except ValueError:
        year_filter = current_year
        month_filter = current_month
    
    # Get holidays for the selected month and year
    holidays = Holiday.get_holidays_for_month(year_filter, month_filter)
    
    # Apply filters
    if type_filter:
        holidays = holidays.filter(holiday_type=type_filter)
    if search_query:
        holidays = holidays.filter(
            Q(name__icontains=search_query) |
            Q(description__icontains=search_query)
        )
    
    # Get upcoming holidays (also filtered by search if present)
    upcoming_holidays = Holiday.get_upcoming_holidays(10)
    if search_query:
        upcoming_holidays = upcoming_holidays.filter(
            Q(name__icontains=search_query) |
            Q(description__icontains=search_query)
        )
    
    # Get calendar settings
    calendar_settings, created = HolidayCalendar.objects.get_or_create(
        name="Company Calendar"
    )
    
    # Generate calendar data
    calendar_data = generate_calendar_data(year_filter, month_filter, holidays)
    
    context = {
        'user': request.user,
        'employee': employee,
        'holidays': holidays,
        'upcoming_holidays': upcoming_holidays,
        'calendar_data': calendar_data,
        'current_year': year_filter,
        'current_month': month_filter,
        'type_filter': type_filter,
        'search_query': search_query,
        'calendar_settings': calendar_settings,
        'today': today,
        'year_options': range(2024, 2031),
        'month_options': range(1, 13),
    }
    
    return render(request, 'accounts/holiday_calendar.html', context)


@login_required
def holiday_list_view(request):
    """List all holidays with management features"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to access holiday management.')
        return redirect('dashboard')
    
    # Get filter parameters
    year_filter = request.GET.get('year', str(date.today().year))
    type_filter = request.GET.get('type', '')
    status_filter = request.GET.get('status', '')
    search_query = request.GET.get('search', '')
    
    try:
        year_filter = int(year_filter)
    except ValueError:
        year_filter = date.today().year
    
    holidays = Holiday.get_holidays_by_year(year_filter)
    
    # Apply filters
    if type_filter:
        holidays = holidays.filter(holiday_type=type_filter)
    if status_filter:
        if status_filter == 'active':
            holidays = holidays.filter(is_active=True)
        elif status_filter == 'inactive':
            holidays = holidays.filter(is_active=False)
    if search_query:
        holidays = holidays.filter(
            Q(name__icontains=search_query) |
            Q(description__icontains=search_query)
        )
    
    # Statistics
    total_holidays = holidays.count()
    public_holidays = holidays.filter(holiday_type=Holiday.TYPE_PUBLIC).count()
    company_holidays = holidays.filter(holiday_type=Holiday.TYPE_COMPANY).count()
    optional_holidays = holidays.filter(holiday_type=Holiday.TYPE_OPTIONAL).count()
    
    context = {
        'user': request.user,
        'employee': employee,
        'holidays': holidays,
        'total_holidays': total_holidays,
        'public_holidays': public_holidays,
        'company_holidays': company_holidays,
        'optional_holidays': optional_holidays,
        'year_filter': year_filter,
        'type_filter': type_filter,
        'status_filter': status_filter,
        'search_query': search_query,
        'year_options': range(2024, 2031),
    }
    
    return render(request, 'accounts/holiday_list.html', context)


@login_required
def holiday_create_view(request):
    """Create a new holiday"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to create holidays.')
        return redirect('dashboard')
    
    if request.method == 'POST':
        name = request.POST.get('name')
        date_str = request.POST.get('date')
        holiday_type = request.POST.get('holiday_type', Holiday.TYPE_PUBLIC)
        description = request.POST.get('description', '')
        is_recurring = request.POST.get('is_recurring', False) == 'on'
        
        try:
            holiday_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            
            # Check if holiday already exists
            if Holiday.objects.filter(name=name, date=holiday_date).exists():
                messages.error(request, 'A holiday with this name and date already exists.')
                return redirect('holiday_list')
            
            Holiday.objects.create(
                name=name,
                date=holiday_date,
                holiday_type=holiday_type,
                description=description,
                is_recurring=is_recurring
            )
            
            messages.success(request, f'Holiday "{name}" created successfully.')
            return redirect('holiday_list')
            
        except ValueError:
            messages.error(request, 'Invalid date format. Please use YYYY-MM-DD format.')
    
    return render(request, 'accounts/holiday_form.html', {
        'user': request.user,
        'employee': employee,
        'holiday_types': Holiday.TYPE_CHOICES,
    })


@login_required
def holiday_edit_view(request, holiday_id):
    """Edit an existing holiday"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to edit holidays.')
        return redirect('dashboard')
    
    holiday = get_object_or_404(Holiday, id=holiday_id)
    
    if request.method == 'POST':
        name = request.POST.get('name')
        date_str = request.POST.get('date')
        holiday_type = request.POST.get('holiday_type', Holiday.TYPE_PUBLIC)
        description = request.POST.get('description', '')
        is_recurring = request.POST.get('is_recurring', False) == 'on'
        is_active = request.POST.get('is_active', False) == 'on'
        
        try:
            holiday_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            
            # Check if another holiday with same name and date exists
            existing = Holiday.objects.filter(name=name, date=holiday_date).exclude(id=holiday_id)
            if existing.exists():
                messages.error(request, 'A holiday with this name and date already exists.')
                return redirect('holiday_list')
            
            holiday.name = name
            holiday.date = holiday_date
            holiday.holiday_type = holiday_type
            holiday.description = description
            holiday.is_recurring = is_recurring
            holiday.is_active = is_active
            holiday.save()
            
            messages.success(request, f'Holiday "{name}" updated successfully.')
            return redirect('holiday_list')
            
        except ValueError:
            messages.error(request, 'Invalid date format. Please use YYYY-MM-DD format.')
    
    return render(request, 'accounts/holiday_form.html', {
        'user': request.user,
        'employee': employee,
        'holiday': holiday,
        'holiday_types': Holiday.TYPE_CHOICES,
    })


@login_required
def holiday_delete_view(request, holiday_id):
    """Delete a holiday"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'error': 'Employee profile not found.'}, status=400)
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'error': 'Permission denied.'}, status=403)
        messages.error(request, 'You do not have permission to delete holidays.')
        return redirect('dashboard')
    
    holiday = get_object_or_404(Holiday, id=holiday_id)
    holiday_name = holiday.name
    holiday.delete()
    
    # Check if this is an AJAX request
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return JsonResponse({
            'success': True,
            'message': f'Holiday "{holiday_name}" deleted successfully.'
        })
    
    messages.success(request, f'Holiday "{holiday_name}" deleted successfully.')
    return redirect('holiday_list')


@login_required
def holiday_toggle_status_view(request, holiday_id):
    """Toggle holiday active status"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'error': 'Employee profile not found.'}, status=400)
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'error': 'Permission denied.'}, status=403)
        messages.error(request, 'You do not have permission to manage holidays.')
        return redirect('dashboard')
    
    holiday = get_object_or_404(Holiday, id=holiday_id)
    holiday.is_active = not holiday.is_active
    holiday.save()
    
    status = 'activated' if holiday.is_active else 'deactivated'
    
    # Check if this is an AJAX request
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return JsonResponse({
            'success': True,
            'message': f'Holiday "{holiday.name}" {status} successfully.'
        })
    
    messages.success(request, f'Holiday "{holiday.name}" {status} successfully.')
    return redirect('holiday_list')


@csrf_exempt
@login_required
def holiday_bulk_delete_view(request):
    """Bulk delete holidays"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'error': 'Employee profile not found.'}, status=400)
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'error': 'Permission denied.'}, status=403)
    
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            holiday_ids = data.get('holiday_ids', [])
            
            if not holiday_ids:
                return JsonResponse({'error': 'No holidays selected.'}, status=400)
            
            deleted_count = Holiday.objects.filter(id__in=holiday_ids).count()
            Holiday.objects.filter(id__in=holiday_ids).delete()
            
            return JsonResponse({
                'success': True,
                'message': f'{deleted_count} holiday(s) deleted successfully.'
            })
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)
    
    return JsonResponse({'error': 'Invalid request method.'}, status=405)


@login_required
def holiday_calendar_api_view(request):
    """API endpoint for calendar data"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        return JsonResponse({'error': 'Employee profile not found.'}, status=400)
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        return JsonResponse({'error': 'Permission denied.'}, status=403)
    
    year = request.GET.get('year', date.today().year)
    month = request.GET.get('month', date.today().month)
    
    try:
        year = int(year)
        month = int(month)
    except ValueError:
        return JsonResponse({'error': 'Invalid year or month.'}, status=400)
    
    holidays = Holiday.get_holidays_for_month(year, month)
    
    holiday_data = []
    for holiday in holidays:
        holiday_data.append({
            'id': holiday.id,
            'name': holiday.name,
            'date': holiday.date.isoformat(),
            'type': holiday.holiday_type,
            'description': holiday.description,
            'is_active': holiday.is_active,
            'is_today': holiday.is_today,
            'days_until': holiday.days_until,
        })
    
    return JsonResponse({
        'holidays': holiday_data,
        'year': year,
        'month': month,
    })


@login_required
def holiday_export_view(request):
    """Export holidays to CSV"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to export holidays.')
        return redirect('dashboard')
    
    import csv
    from django.http import HttpResponse
    
    year = request.GET.get('year', date.today().year)
    try:
        year = int(year)
    except ValueError:
        year = date.today().year
    
    holidays = Holiday.get_holidays_by_year(year)
    
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="holidays_{year}.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Name', 'Date', 'Type', 'Description', 'Recurring', 'Active'])
    
    for holiday in holidays:
        writer.writerow([
            holiday.name,
            holiday.date.strftime('%Y-%m-%d'),
            holiday.get_holiday_type_display(),
            holiday.description,
            'Yes' if holiday.is_recurring else 'No',
            'Yes' if holiday.is_active else 'No',
        ])
    
    return response


@login_required
def holiday_import_view(request):
    """Import holidays from CSV"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to import holidays.')
        return redirect('dashboard')
    
    if request.method == 'POST' and request.FILES.get('csv_file'):
        import csv
        from django.utils.dateparse import parse_date
        
        csv_file = request.FILES['csv_file']
        
        if not csv_file.name.endswith('.csv'):
            messages.error(request, 'Please upload a CSV file.')
            return redirect('holiday_list')
        
        try:
            decoded_file = csv_file.read().decode('utf-8').splitlines()
            reader = csv.DictReader(decoded_file)
            
            imported_count = 0
            skipped_count = 0
            
            for row in reader:
                name = row.get('Name', '').strip()
                date_str = row.get('Date', '').strip()
                holiday_type = row.get('Type', Holiday.TYPE_PUBLIC).upper()
                description = row.get('Description', '').strip()
                is_recurring = row.get('Recurring', 'No').lower() == 'yes'
                is_active = row.get('Active', 'Yes').lower() == 'yes'
                
                if not name or not date_str:
                    skipped_count += 1
                    continue
                
                try:
                    holiday_date = parse_date(date_str)
                    if not holiday_date:
                        skipped_count += 1
                        continue
                    
                    # Check if holiday already exists
                    if Holiday.objects.filter(name=name, date=holiday_date).exists():
                        skipped_count += 1
                        continue
                    
                    Holiday.objects.create(
                        name=name,
                        date=holiday_date,
                        holiday_type=holiday_type,
                        description=description,
                        is_recurring=is_recurring,
                        is_active=is_active
                    )
                    imported_count += 1
                    
                except Exception:
                    skipped_count += 1
            
            messages.success(request, f'Imported {imported_count} holidays. Skipped {skipped_count} entries.')
            
        except Exception as e:
            messages.error(request, f'Error importing file: {str(e)}')
    
    return redirect('holiday_list')


def generate_calendar_data(year, month, holidays):
    """Generate calendar data for the specified month and year"""
    import calendar
    
    # Get the calendar for the specified month
    cal = calendar.monthcalendar(year, month)
    
    # Get holiday dates for quick lookup
    holiday_dict = {h.date: h for h in holidays}
    
    calendar_data = []
    for week in cal:
        week_data = []
        for day in week:
            if day == 0:
                week_data.append({
                    'day': 0,
                    'date': None,
                    'holiday': None,
                    'is_weekend': False,
                    'is_today': False,
                })
            else:
                current_date = date(year, month, day)
                is_today = current_date == date.today()
                
                # Check if it's a weekend (Saturday=5, Sunday=6)
                is_weekend = current_date.weekday() >= 5
                
                holiday = holiday_dict.get(current_date)
                
                week_data.append({
                    'day': day,
                    'date': current_date,
                    'holiday': holiday,
                    'is_weekend': is_weekend,
                    'is_today': is_today,
                })
        calendar_data.append(week_data)
    
    return calendar_data


@login_required
def holiday_calendar_settings_view(request):
    """Manage calendar settings"""
    try:
        employee = request.user.employee
    except Employee.DoesNotExist:
        messages.error(request, 'Employee profile not found.')
        return redirect('dashboard')
    
    if employee.role not in [Employee.ROLE_HR, Employee.ROLE_ADMIN, Employee.ROLE_MANAGER]:
        messages.error(request, 'You do not have permission to manage calendar settings.')
        return redirect('dashboard')
    
    calendar_settings, created = HolidayCalendar.objects.get_or_create(
        name="Company Calendar"
    )
    
    if request.method == 'POST':
        work_days = request.POST.getlist('work_days')
        weekend_days = request.POST.getlist('weekend_days')
        
        # Convert to integers
        work_days = [int(day) for day in work_days if day.isdigit()]
        weekend_days = [int(day) for day in weekend_days if day.isdigit()]
        
        calendar_settings.work_days = work_days
        calendar_settings.weekend_days = weekend_days
        calendar_settings.save()
        
        messages.success(request, 'Calendar settings updated successfully.')
        return redirect('holiday_calendar')
    
    return render(request, 'accounts/holiday_calendar_settings.html', {
        'user': request.user,
        'employee': employee,
        'calendar_settings': calendar_settings,
    })
