import csv
from django.http import HttpResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from apps.accounts.models import Attendance, LeaveRequest, OvertimeRequest

@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_attendance(request):
    format_type = request.query_params.get('format', 'excel')
    queryset = Attendance.objects.all().order_by('-date')

    if format_type == 'pdf':
        try:
            from reportlab.pdfgen import canvas
            from reportlab.lib.pagesizes import letter
            response = HttpResponse(content_type='application/pdf')
            response['Content-Disposition'] = 'attachment; filename="attendance_report.pdf"'
            c = canvas.Canvas(response, pagesize=letter)
            c.setFont("Helvetica-Bold", 14)
            c.drawString(50, 750, "Attendance Report")
            c.setFont("Helvetica", 10)
            y = 720
            
            c.drawString(50, y, "Date")
            c.drawString(150, y, "Employee")
            c.drawString(300, y, "Status")
            c.drawString(400, y, "In / Out")
            c.line(50, y-5, 550, y-5)
            y -= 20
            
            for att in queryset[:30]: # Limit for naive pdf drawing
                c.drawString(50, y, str(att.date))
                c.drawString(150, y, str(att.employee.user.get_full_name()))
                c.drawString(300, y, str(att.status))
                c.drawString(400, y, f"{att.check_in_time} / {att.check_out_time}")
                y -= 20
                if y < 50:
                    c.showPage()
                    c.setFont("Helvetica", 10)
                    y = 750
            c.save()
            return response
        except ImportError:
            return HttpResponse("reportlab package not installed. Please try 'excel' format.", status=501)
            
    else: # Excel via openpyxl or pure CSV
        try:
            import openpyxl
            response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            response['Content-Disposition'] = 'attachment; filename="attendance_report.xlsx"'
            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "Attendance Model"
            
            headers = ['Date', 'Employee', 'Department', 'Check In', 'Check Out', 'Break Out', 'Break In', 'Status']
            ws.append(headers)
            
            for att in queryset:
                ws.append([
                    str(att.date),
                    att.employee.user.get_full_name(),
                    att.employee.department.name if att.employee.department else 'N/A',
                    str(att.check_in_time) if att.check_in_time else '',
                    str(att.check_out_time) if att.check_out_time else '',
                    str(getattr(att, 'break_out_time', '')) if getattr(att, 'break_out_time', None) else '',
                    str(getattr(att, 'break_in_time', '')) if getattr(att, 'break_in_time', None) else '',
                    att.status
                ])
            wb.save(response)
            return response
        except ImportError: # Fallback to CSV natively interpreted by MS Excel
            response = HttpResponse(content_type='text/csv')
            response['Content-Disposition'] = 'attachment; filename="attendance_report.csv"'
            writer = csv.writer(response)
            writer.writerow(['Date', 'Employee', 'Department', 'Check In', 'Check Out', 'Status'])
            for att in queryset:
                writer.writerow([
                    str(att.date),
                    att.employee.user.get_full_name(),
                    att.employee.department.name if att.employee.department else 'N/A',
                    str(att.check_in_time) if att.check_in_time else '',
                    str(att.check_out_time) if att.check_out_time else '',
                    att.status
                ])
            return response

@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_leave(request):
    format_type = request.query_params.get('format', 'excel')
    queryset = LeaveRequest.objects.all().order_by('-start_date')
    
    if format_type == 'pdf':
        try:
            from reportlab.pdfgen import canvas
            from reportlab.lib.pagesizes import letter
            response = HttpResponse(content_type='application/pdf')
            response['Content-Disposition'] = 'attachment; filename="leave_report.pdf"'
            c = canvas.Canvas(response, pagesize=letter)
            c.setFont("Helvetica-Bold", 14)
            c.drawString(50, 750, "Leave Requests")
            c.setFont("Helvetica", 10)
            y = 720
            
            c.drawString(50, y, "Employee")
            c.drawString(200, y, "Duration")
            c.drawString(350, y, "Type")
            c.drawString(450, y, "Status")
            c.line(50, y-5, 550, y-5)
            y -= 20
            
            for lv in queryset[:30]:
                c.drawString(50, y, str(lv.employee.user.get_full_name()))
                c.drawString(200, y, f"{lv.start_date} to {lv.end_date}")
                c.drawString(350, y, str(lv.leave_type))
                c.drawString(450, y, str(lv.status))
                y -= 20
                if y < 50: c.showPage(); y=750
            c.save()
            return response
        except ImportError:
            return HttpResponse("reportlab not installed.", status=501)
    else:
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="leave_report.csv"'
        writer = csv.writer(response)
        writer.writerow(['Employee', 'Department', 'Leave Type', 'Start Date', 'End Date', 'Reason', 'Status'])
        for lv in queryset:
            writer.writerow([
                lv.employee.user.get_full_name(),
                lv.employee.department.name if lv.employee.department else 'N/A',
                lv.leave_type,
                str(lv.start_date),
                str(lv.end_date),
                lv.reason,
                lv.status
            ])
        return response

@api_view(['GET'])
@permission_classes([IsAdminUser])
def export_overtime(request):
    format_type = request.query_params.get('format', 'excel')
    queryset = OvertimeRequest.objects.all().order_by('-date')
    
    if format_type == 'pdf':
        try:
            from reportlab.pdfgen import canvas
            from reportlab.lib.pagesizes import letter
            response = HttpResponse(content_type='application/pdf')
            response['Content-Disposition'] = 'attachment; filename="overtime_report.pdf"'
            c = canvas.Canvas(response, pagesize=letter)
            c.setFont("Helvetica-Bold", 14)
            c.drawString(50, 750, "Overtime Requests")
            c.setFont("Helvetica", 10)
            y = 720
            
            c.drawString(50, y, "Employee")
            c.drawString(200, y, "Date")
            c.drawString(300, y, "Hours")
            c.drawString(400, y, "Status")
            c.line(50, y-5, 500, y-5)
            y -= 20
            
            for ot in queryset[:30]:
                c.drawString(50, y, str(ot.employee.user.get_full_name()))
                c.drawString(200, y, str(ot.date))
                c.drawString(300, y, str(ot.hours))
                c.drawString(400, y, str(ot.status))
                y -= 20
                if y < 50: c.showPage(); y=750
            c.save()
            return response
        except ImportError:
            return HttpResponse("reportlab missing.", status=501)
    else:
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="overtime_report.csv"'
        writer = csv.writer(response)
        writer.writerow(['Employee', 'Date', 'Hours', 'Reason', 'Status'])
        for ot in queryset:
            writer.writerow([
                ot.employee.user.get_full_name(),
                str(ot.date),
                ot.hours,
                ot.reason,
                ot.status
            ])
        return response
