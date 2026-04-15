import { createBrowserRouter, Navigate } from 'react-router';
import { useAuth } from '@/app/context/AuthContext';
import { ProtectedRoute } from '@/app/components/ProtectedRoute';
import { Unauthorized } from '@/modules/core/Unauthorized';
import { Login } from '@/modules/core/Login';
import { ErrorPage } from '@/modules/core/ErrorPage';
import { FeatureGatedRoute } from '@/app/components/FeatureGatedRoute';


// ─── HR Pages ────────────────────────────────────────────────────────
import { Layout as HRLayout }      from '@/app/components/Layout';
import { Dashboard as HRDashboard } from '@/modules/core/Dashboard';
import { Employees }       from '@/modules/core/Employees';
import { Attendance }      from '@/modules/core/Attendance';
import { LeaveRequests }   from '@/modules/core/LeaveRequests';
import { ShiftManagement } from '@/modules/core/ShiftManagement';
import { HolidayCalendar } from '@/modules/core/HolidayCalendar';
import { Reports }         from '@/modules/analytics/Reports';
import { AuditLogs }       from '@/modules/core/AuditLogs';
import { Settings }        from '@/modules/core/Settings';
import { PDFExport }       from '@/modules/core/PDFExport';

// ─── Admin Pages ───────────────────────────────────────────────────
import { AdminLayout }            from '@/app/components/AdminLayout';
import { AdminDashboard }         from '@/modules/core/AdminDashboard';
import { QRSession }              from '@/modules/advanced/QRSession';

// ─── Manager Pages ────────────────────────────────────────────────
import { ManagerLayout }          from '@/app/components/ManagerLayout';
import { ManagerDashboard }       from '@/modules/core/ManagerDashboard/index';
import {
  TeamOverview,
  ManagerAttendance,
  ManagerReports,
} from '@/modules/core/ManagerDashboard/SubPages';
import { QRAttendanceMonitor }     from '@/modules/advanced/QRAttendanceMonitor';
import { ManagerApprovals }       from '@/modules/core/ManagerDashboard/ManagerApprovals';
import { ManagerCalendar }        from '@/modules/core/ManagerDashboard/ManagerCalendar';

// ─── Employee Pages ────────────────────────────────────────────────
import { EmployeeDashboard }      from '@/modules/core/EmployeeDashboard';
import { EmployeeCalendar }       from '@/modules/core/EmployeeDashboard/EmployeeCalendar';
import { EmployeeOvertime }       from '@/modules/core/EmployeeDashboard/EmployeeOvertime';
import { EmployeeScan }           from '@/modules/core/EmployeeDashboard/EmployeeScan';
import { EmployeeLogs }           from '@/modules/core/EmployeeDashboard/EmployeeLogs';
import { EmployeeLeave }          from '@/modules/core/EmployeeDashboard/EmployeeLeave';
import { EmployeeProfile }        from '@/modules/core/EmployeeDashboard/EmployeeProfile';

// ─── Chat Feature ────────────────────────────────────────────────
import { ChatLayout } from '@/modules/chat/index';

// ─── Root redirect ─────────────────────────────────────────────────
const RootRedirect = () => {
  const { user, token, isLoading } = useAuth();
  if (isLoading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
      Loading...
    </div>
  );
  if (!token || !user) return <Navigate to="/login" replace />;
  const role = user.role?.toUpperCase();
  switch (role) {
    case 'ADMIN':   return <Navigate to="/admin/dashboard"   replace />;
    case 'HR':      return <Navigate to="/admin/dashboard"   replace />;
    case 'MANAGER': return <Navigate to="/manager/dashboard" replace />;
    default:        return <Navigate to="/employee/dashboard" replace />;
  }
};

// ─── Router ────────────────────────────────────────────────────────
export const router = createBrowserRouter([
  { path: '/login',        Component: Login,        errorElement: <ErrorPage /> },
  { path: '/unauthorized', Component: Unauthorized, errorElement: <ErrorPage /> },
  { path: '/',             Component: RootRedirect, errorElement: <ErrorPage /> },

  // ── Employee (/employee/*) ────────────────────────────────────────
  {
    path: '/employee',
    element: <ProtectedRoute allowedRoles={['EMPLOYEE', 'USER', 'ADMIN', 'HR', 'MANAGER']} />,
    errorElement: <ErrorPage />,
    children: [
      { path: 'dashboard', Component: EmployeeDashboard },
      { path: 'calendar',  Component: EmployeeCalendar },
      { path: 'overtime',  Component: EmployeeOvertime },
      { path: 'scan',      Component: EmployeeScan },
      { path: 'logs',      Component: EmployeeLogs },
      { path: 'leave',     Component: EmployeeLeave },
      { path: 'profile',   Component: EmployeeProfile },
      { path: '', element: <Navigate to="dashboard" replace /> },
    ],
  },

  // ── Manager (/manager/*) ─────────────────────────────────────────
  {
    path: '/manager',
    element: <ProtectedRoute allowedRoles={['MANAGER', 'ADMIN', 'HR']} />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: '',
        Component: ManagerLayout,
        children: [
          { index: true,         element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard',   Component: ManagerDashboard },
          { path: 'employees',   Component: Employees },
          { path: 'attendance',  Component: ManagerAttendance },
          {
            element: <FeatureGatedRoute feature="enable_advanced_rules" />,
            children: [{ path: 'qr-monitor',  Component: QRAttendanceMonitor }],
          },
          { path: 'calendar',    Component: ManagerCalendar },
          { path: 'approvals',   Component: ManagerApprovals },
          {
            element: <FeatureGatedRoute feature="enable_analytics" />,
            children: [{ path: 'reports',     Component: Reports }],
          },
          { path: 'audit-logs',  Component: AuditLogs },
          { path: 'settings',    Component: Settings },
        ],
      },
    ],
  },

  // ── HR (/hr/*) ────────────────────────────────────────────────────
  {
    path: '/hr',
    element: <ProtectedRoute allowedRoles={['HR', 'ADMIN']} />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: '',
        Component: HRLayout,
        children: [
          { index: true,             element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard',       Component: HRDashboard },
          { path: 'employees',       Component: Employees },
          { path: 'attendance',      Component: Attendance },
          { path: 'leave-requests',  Component: LeaveRequests },
          { path: 'holidays',        Component: HolidayCalendar },
          {
            element: <FeatureGatedRoute feature="enable_analytics" />,
            children: [{ path: 'reports',         Component: Reports }],
          },
          { path: 'audit-logs',      Component: AuditLogs },
          { path: 'settings',        Component: Settings },
        ],
      },
    ],
  },


  // ── Admin (/admin/*) ──────────────────────────────────────────────
  {
    path: '/admin',
    element: <ProtectedRoute allowedRoles={['ADMIN', 'HR']} />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: '',
        Component: AdminLayout,
        children: [
          { index: true,            element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard',      Component: AdminDashboard },
          
          // Gated Advanced Features
          {
            element: <FeatureGatedRoute feature="enable_advanced_rules" />,
            children: [{ path: 'qr-session', Component: QRSession }],
          },
          
          { path: 'employees',      Component: Employees },
          { path: 'attendance',     Component: Attendance },
          { path: 'leave-requests', Component: LeaveRequests },
          { path: 'holidays',       Component: HolidayCalendar },
          
          // Gated Analytics
          {
            element: <FeatureGatedRoute feature="enable_analytics" />,
            children: [{ path: 'reports', Component: Reports }],
          },
          
          { path: 'audit-logs',     Component: AuditLogs },
          { path: 'settings',       Component: Settings },
          
          // Gated Chat
          {
            element: <FeatureGatedRoute feature="enable_chat" />,
            children: [{ path: 'chat', Component: ChatLayout }],
          },
        ],
      },
    ],
  },

  // ── PDF Export ───────────────────────────────────────────────────
  { path: '/pdf-export', Component: PDFExport },

  // ── Chat (Universal) ──────────────────────────────────────────────
  {
    path: '/chat',
    element: <ProtectedRoute allowedRoles={['EMPLOYEE', 'USER', 'MANAGER', 'HR', 'ADMIN']} />,
    children: [
      { path: '', Component: ChatLayout },
    ]
  },

  // ── Catchall ─────────────────────────────────────────────────────
  { path: '*', element: <Navigate to="/" replace /> },
]);
