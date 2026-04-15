from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.conf import settings

@api_view(['GET'])
@permission_classes([AllowAny])
def system_config(request):
    """
    Returns the system feature flags to the frontend.
    """
    return Response({
        'enable_chat': getattr(settings, 'ENABLE_CHAT', False),
        'enable_analytics': getattr(settings, 'ENABLE_ANALYTICS', False),
        'enable_advanced_rules': getattr(settings, 'ENABLE_ADVANCED_RULES', False),
    })
