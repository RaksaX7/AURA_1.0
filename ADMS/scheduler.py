import sys
from apscheduler.schedulers.background import BackgroundScheduler
from django_apscheduler.jobstores import DjangoJobStore, register_events
from django.core.management import call_command
from django.conf import settings


def run_mark_absent():
    try:
        call_command("mark_absent")
    except Exception as e:
        print(f"Error executing mark_absent command: {e}")


def run_checkin_warning():
    """Send a warning notification at 11:00 AM to employees who haven't checked in today."""
    try:
        from apps.admin_backend.models import SystemSetting
        if str(SystemSetting.get('notif_late', 'true')).lower() != 'true':
            return

        from django.utils import timezone
        from apps.accounts.models import Employee, Attendance, Notification
        today = timezone.now().date()
        checked_in_ids = Attendance.objects.filter(date=today).values_list('employee_id', flat=True)
        # Only notify regular employees (ROLE_USER). Exclude HR, Admin, Manager.
        missing = Employee.objects.filter(is_active=True, role='USER').exclude(id__in=checked_in_ids)
        for emp in missing:
            # Avoid duplicate warnings
            already = Notification.objects.filter(
                recipient=emp.user,
                message__icontains="haven't checked in",
                created_at__date=today
            ).exists()
            if not already:
                Notification.objects.create(
                    recipient=emp.user,
                    message=f"⚠️ Reminder: You haven't checked in today ({today.strftime('%b %d')}). Please check in as soon as possible.",
                    notif_type='warning'
                )
        print(f"[scheduler] Check-in warning sent to {missing.count()} employees.")
    except Exception as e:
        print(f"Error in run_checkin_warning: {e}")


def run_checkout_warning():
    """Send a warning notification at 5:30 PM to employees who checked in but haven't checked out."""
    try:
        from apps.admin_backend.models import SystemSetting
        if str(SystemSetting.get('notif_late', 'true')).lower() != 'true':
            return

        from django.utils import timezone
        from apps.accounts.models import Attendance, Notification
        today = timezone.now().date()
        no_checkout = Attendance.objects.filter(
            date=today,
            check_in_time__isnull=False,
            check_out_time__isnull=True,
            employee__role='USER'  # Only notify regular employees
        ).select_related('employee__user')
        for att in no_checkout:
            already = Notification.objects.filter(
                recipient=att.employee.user,
                message__icontains="haven't checked out",
                created_at__date=today
            ).exists()
            if not already:
                Notification.objects.create(
                    recipient=att.employee.user,
                    message=f"⚠️ Reminder: You checked in at {att.check_in_time.strftime('%I:%M %p')} but haven't checked out yet. Please check out before leaving.",
                    notif_type='warning'
                )
        print(f"[scheduler] Check-out warning sent to {no_checkout.count()} employees.")
    except Exception as e:
        print(f"Error in run_checkout_warning: {e}")


def run_holiday_reminders():
    """Send holiday reminder notifications 2 and 3 days before upcoming holidays."""
    try:
        from django.utils import timezone
        from datetime import timedelta
        from apps.accounts.models import Employee, Holiday, Notification
        today = timezone.now().date()
        for days_ahead in [2, 3]:
            target_date = today + timedelta(days=days_ahead)
            upcoming = Holiday.objects.filter(date=target_date)
            for holiday in upcoming:
                employees = Employee.objects.filter(is_active=True)
                for emp in employees:
                    already = Notification.objects.filter(
                        recipient=emp.user,
                        message__icontains=holiday.name,
                        created_at__date=today
                    ).exists()
                    if not already:
                        Notification.objects.create(
                            recipient=emp.user,
                            message=f"🎉 Upcoming Holiday: {holiday.name} is in {days_ahead} day{'s' if days_ahead > 1 else ''} on {holiday.date.strftime('%b %d, %Y')}.",
                            notif_type='holiday'
                        )
        print(f"[scheduler] Holiday reminders processed for today={today}.")
    except Exception as e:
        print(f"Error in run_holiday_reminders: {e}")


def start(force=False):
    # Only start scheduler if we're running the server or if forced (standalone mode)
    if not force and not any(x in sys.argv for x in ['runserver', 'runsslserver']):
        return

    scheduler = BackgroundScheduler(timezone=settings.TIME_ZONE)
    scheduler.add_jobstore(DjangoJobStore(), "default")

    # Mark absentees at 23:59
    scheduler.add_job(
        run_mark_absent,
        'cron', hour=23, minute=59,
        id='auto_mark_absences',
        max_instances=1, replace_existing=True,
    )

    # Check-in warning at 11:00 AM
    scheduler.add_job(
        run_checkin_warning,
        'cron', hour=11, minute=0,
        id='checkin_warning',
        max_instances=1, replace_existing=True,
    )

    # Check-out warning at 17:30 (5:30 PM)
    scheduler.add_job(
        run_checkout_warning,
        'cron', hour=17, minute=30,
        id='checkout_warning',
        max_instances=1, replace_existing=True,
    )

    # Holiday reminders at 08:00 AM daily
    scheduler.add_job(
        run_holiday_reminders,
        'cron', hour=8, minute=0,
        id='holiday_reminders',
        max_instances=1, replace_existing=True,
    )

    register_events(scheduler)
    scheduler.start()
    print("BackgroundScheduler started with jobs: mark_absent, checkin_warning, checkout_warning, holiday_reminders.")
