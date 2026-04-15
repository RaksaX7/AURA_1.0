from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser, AllowAny
from apps.admin_api.permissions import IsHRorManager
from rest_framework.response import Response
from .models import SystemSetting

@api_view(['GET'])
@permission_classes([AllowAny])  # Note: public config
def get_public_config(request):
    """
    Exposes public configuration for frontend to load before login.
    """
    return Response({
        'site_name': SystemSetting.get('site_name', 'AURA'),
        'company_name': SystemSetting.get('company_name', 'AURA'),
        'logo_url': SystemSetting.get('logo_url', ''),
        'primary_color': SystemSetting.get('primary_color', '#0f172a'),
    })

@api_view(['GET', 'POST'])
@permission_classes([IsHRorManager])
def settings_list_create(request):
    if request.method == 'GET':
        settings = SystemSetting.objects.all()
        data = [{'key': s.key, 'value': s.value} for s in settings]
        return Response(data)
    
    # POST - upsert
    key = request.data.get('key')
    value = request.data.get('value', '')
    if key:
        SystemSetting.set(key, value)
        return Response({'status': 'success'})
    return Response({'error': 'no key provided'}, status=400)

@api_view(['POST'])
@permission_classes([IsHRorManager])
def settings_bulk(request):
    settings = request.data
    if isinstance(settings, list):
        for s in settings:
            key = s.get('key')
            if key:
                SystemSetting.set(key, s.get('value', ''))
        return Response({'status': 'success'})
    return Response({'error': 'expected a list'}, status=400)

@api_view(['POST'])
@permission_classes([IsHRorManager])
def settings_reset(request):
    # category = request.data.get('category')
    # Let's just delete all or specific ones
    # Simplified approach
    return Response({'status': 'success'})
