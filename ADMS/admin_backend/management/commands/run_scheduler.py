import time
import signal
import sys
from django.core.management.base import BaseCommand
from scheduler import start

class Command(BaseCommand):
    help = 'Runs the background scheduler for automated tasks (Absence marking, Warnings)'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('🚀 Starting Background Scheduler...'))
        
        # Start the scheduler in force/standalone mode
        start(force=True)
        
        self.stdout.write(self.style.SUCCESS('✅ Scheduler is active. Press Ctrl+C to stop.'))
        
        # Keep the process alive
        def signal_handler(sig, frame):
            self.stdout.write(self.style.WARNING('\n🛑 Stopping scheduler...'))
            sys.exit(0)

        signal.signal(signal.SIGINT, signal_handler)
        
        while True:
            time.sleep(60)
