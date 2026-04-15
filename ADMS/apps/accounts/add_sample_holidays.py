#!/usr/bin/env python
"""
Script to add sample holidays to the database for testing
"""
import os
import sys
import django

# Setup Django environment
sys.path.append('ADMS')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ADMS.settings')
django.setup()

from apps.accounts.models import Holiday

def add_sample_holidays():
    """Add sample holidays for testing"""
    
    # Clear existing holidays for clean testing
    Holiday.objects.all().delete()
    
    # Add sample holidays
    holidays_data = [
        {
            'name': 'New Year\'s Day',
            'date': '2026-01-01',
            'holiday_type': 'PUBLIC',
            'description': 'Start of the Gregorian calendar year',
            'is_recurring': True
        },
        {
            'name': 'Labor Day',
            'date': '2026-05-01',
            'holiday_type': 'PUBLIC',
            'description': 'International Workers\' Day',
            'is_recurring': True
        },
        {
            'name': 'Company Founding Day',
            'date': '2026-03-15',
            'holiday_type': 'COMPANY',
            'description': 'Company anniversary celebration',
            'is_recurring': False
        },
        {
            'name': 'Songkran Festival',
            'date': '2026-04-13',
            'holiday_type': 'PUBLIC',
            'description': 'Traditional Thai New Year festival',
            'is_recurring': True
        },
        {
            'name': 'Mother\'s Day',
            'date': '2026-08-12',
            'holiday_type': 'OPTIONAL',
            'description': 'Mother\'s Day in Thailand',
            'is_recurring': True
        },
        {
            'name': 'Father\'s Day',
            'date': '2026-12-05',
            'holiday_type': 'OPTIONAL',
            'description': 'Father\'s Day in Thailand',
            'is_recurring': True
        },
        {
            'name': 'Christmas Day',
            'date': '2026-12-25',
            'holiday_type': 'PUBLIC',
            'description': 'Celebration of the birth of Jesus Christ',
            'is_recurring': True
        },
        {
            'name': 'New Year\'s Eve',
            'date': '2026-12-31',
            'holiday_type': 'COMPANY',
            'description': 'End of the Gregorian calendar year',
            'is_recurring': False
        }
    ]
    
    for holiday_data in holidays_data:
        holiday = Holiday.objects.create(**holiday_data)
        print(f"Added holiday: {holiday.name} - {holiday.date}")
    
    print(f"\nSuccessfully added {len(holidays_data)} sample holidays!")
    
    # Show statistics
    holidays = Holiday.get_holidays_by_year(2026)
    stats = Holiday.get_holiday_statistics(2026)
    print(f"\nHoliday Statistics for 2026:")
    print(f"Total: {stats['total']}")
    print(f"Public: {stats['public']}")
    print(f"Company: {stats['company']}")
    print(f"Optional: {stats['optional']}")

if __name__ == '__main__':
    add_sample_holidays()
