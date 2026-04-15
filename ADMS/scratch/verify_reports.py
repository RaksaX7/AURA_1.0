import os, sys, django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIRequestFactory
from apps.api.views import ReportViewSet
from apps.accounts.models import User

factory = APIRequestFactory()
request = factory.get('/api/v1/reports/summary/')
user = User.objects.filter(is_superuser=True).first()
if not user:
    user = User.objects.first()
request.user = user

view = ReportViewSet.as_view({'get': 'summary'})
response = view(request)
print("reportsApi.summary() status:", response.status_code)
print("data:", response.data)
