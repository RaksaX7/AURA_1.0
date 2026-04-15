from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from apps.accounts.models import QRSession, Attendance, Employee
from apps.admin_api.permissions import IsHRorManager
from django.utils import timezone

@api_view(['POST'])
@permission_classes([IsHRorManager])
def create_qr_session(request):
    try:
        session_type = request.data.get('type', 'check-in')
        session_lat = request.data.get('lat')
        session_lng = request.data.get('lng')
        
        session = QRSession.objects.create(
            created_by=request.user, 
            session_type=session_type,
            session_lat=session_lat,
            session_lng=session_lng
        )

        # Log action
        try:
            from apps.admin_backend.models import AuditLog, AdminUser
            if isinstance(request.user, AdminUser):
                AuditLog.objects.create(
                    user=request.user,
                    action=AuditLog.ACTION_QR_START,
                    target=f"Session: {session.id}",
                    details=f"Started {session_type} QR session"
                )
        except Exception:
            pass

        return Response({
            'session_id': session.id,
            'token': str(session.session_token),
            'type': session.session_type,
            'expires_at': session.expires_at,
        })
    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsHRorManager])
def end_qr_session(request, pk):
    try:
        session = QRSession.objects.get(pk=pk)
        session.is_active = False
        session.save()
        return Response({'status': 'Session ended'})
    except QRSession.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)

@api_view(['GET'])
@permission_classes([IsHRorManager])
def qr_dashboard_stats(request):
    """
    GET /api/advanced-attendance/qr-dashboard/
    """
    today = timezone.now().date()
    total_sessions = QRSession.objects.count()
    today_scans = Attendance.objects.filter(date=today, marked_via='QR').count()
    
    avg_duration = "15 min" # Placeholder or calculation
    
    recent = QRSession.objects.all().order_by('-created_at')[:5]
    recent_data = []
    for s in recent:
        recent_data.append({
            'id': s.id,
            'type': s.session_type,
            'created_at': s.created_at,
            'is_active': s.is_active
        })
        
    return Response({
        'total_sessions': total_sessions,
        'today_scans': today_scans,
        'avg_duration': avg_duration,
        'recent_sessions': recent_data
    })
