import axios from 'axios';
import apiClient from './apiClient';

export interface DashboardStats {
  totalEmployees: { value: number; subtext: string; trend?: string };
  presentToday: { value: number; subtext: string };
  onLeave: { value: number; subtext: string };
  lateToday: { value: number; subtext: string };
  absentToday: { value: number; subtext: string };
  pendingRequests: { value: number; subtext: string };
  attendanceRate?: number;
}

export interface RecentActivity {
  id: string;
  user: string;
  action: string;
  time: string;
  date: string;
  type: string;
}

export interface AdminUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_staff: boolean;
  is_active: boolean;
  role: string;
  employee_id: string;
  status: string;
  department: string;
}

export const adminApi = {
  // Fetch KPI Stats for top cards
  getDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const response = await apiClient.get('/dashboard/stats/', { baseURL: '/admin_api/v1' });
      const data = response.data;
      return {
        totalEmployees: { value: data.total_employees || 0, subtext: 'Total Headcount', trend: '+2%' },
        presentToday: { value: data.present_today || 0, subtext: 'Checked in' },
        onLeave: { value: data.on_leave_today || 0, subtext: 'Approved' },
        lateToday: { value: data.late_today || 0, subtext: 'Arrived after 9:00 AM' },
        absentToday: { value: data.absent_today || 0, subtext: 'Unaccounted' },
        pendingRequests: { value: data.pending_requests || 0, subtext: 'Requires Action' },
        attendanceRate: data.attendance_rate || 0,
      };
    } catch {
      // Fallback if backend isn't ready
      return {
        totalEmployees: { value: 0, subtext: 'System Error' },
        presentToday: { value: 0, subtext: 'System Error' },
        onLeave: { value: 0, subtext: 'System Error' },
        lateToday: { value: 0, subtext: 'System Error' },
        absentToday: { value: 0, subtext: 'System Error' },
        pendingRequests: { value: 0, subtext: 'System Error' },
      };
    }
  },

  // Fetch today's absent list
  getDailyAbsenceReport: async (): Promise<any[]> => {
    try {
      const response = await axios.get('/admin_api/v1/dashboard/absent-list/', {
        headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
      });
      return response.data;
    } catch {
      return [];
    }
  },

  // Fetch paginated user list with optional search
  getUsers: async (search?: string, page?: number): Promise<{ count: number; previous: string | null; next: string | null; results: AdminUser[] }> => {
    const response = await apiClient.get('/employees/', {
      baseURL: '/admin_api/v1',
      params: { search, page }
    });
    return response.data;
  },

  // Update a user's role or status
  updateUser: async (id: number, data: Partial<AdminUser>): Promise<AdminUser> => {
    const response = await apiClient.patch(`/employees/${id}/`, data, { baseURL: '/admin_api/v1' });
    return response.data;
  },

  // Soft delete a user
  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`/employees/${id}/`, { baseURL: '/admin_api/v1' });
  },

  // Fetch recent activities
  getActivities: async (): Promise<any[]> => {
    const response = await apiClient.get('/attendance/', { baseURL: '/admin_api/v1', params: { limit: 10 } });
    if (response.data?.results) {
        return response.data.results.map((att: any) => ({
            id: att.id,
            user: att.employee_name || 'Unknown',
            name: att.employee_name || 'Unknown',
            employee_id: att.employee_id || '',
            action: att.status,
            time: att.check_in_time || '',
            date: att.date,
            type: att.status,
            status: att.status,
            department: att.employee_dept || 'General',
            check_out_time: att.check_out_time || '',
            work_hours: att.work_hours || ''
        }));
    }
    return response.data || [];
  },

  // Fetch QR Dashboard stats
  getQRStats: async (): Promise<any> => {
    try {
      const response = await apiClient.get('/qr-dashboard/', { baseURL: '/admin_api/v1' });
      return response.data;
    } catch {
      return { total_sessions: 0, today_scans: 0, avg_duration: '0 min', recent_sessions: [] };
    }
  },

  // Chart: Monthly Attendance Trend
  getMonthlyTrend: async (): Promise<any[]> => {
    try {
      const response = await apiClient.get('/monthly-attendance/', { baseURL: '/admin_api/v1' });
      // Backend returns a flat array of { month, attendance_count }
      return (response.data || []).map((d: any) => ({ month: d.month, rate: d.attendance_count || d.rate || 0 }));
    } catch {
      return [];
    }
  },

  // Chart: Leave Type Distribution
  getLeaveDistribution: async (): Promise<any[]> => {
    try {
      const response = await apiClient.get('/leave-distribution/', { baseURL: '/admin_api/v1' });
      return response.data || [];
    } catch {
      return [];
    }
  },

  // Employee Management - pointed to admin viewset
  employeeManagement: {
    list:   async (params = '') => { const r = await apiClient.get(`/employees/${params}`, { baseURL: '/admin_api/v1' });   return r.data; },
    create: async (data: any)  => { const r = await apiClient.post('/employees/', data, { baseURL: '/admin_api/v1' });      return r.data; },
    update: async (id: number, data: any) => { const r = await apiClient.patch(`/employees/${id}/`, data, { baseURL: '/admin_api/v1' }); return r.data; },
    delete: async (id: number) => { const r = await apiClient.delete(`/employees/${id}/`, { baseURL: '/admin_api/v1' });   return r.data; },
  },

  // Attendance Management - pointed to admin viewset
  attendanceManagement: {
    list:    async (params = '') => { const r = await apiClient.get(`/attendance/${params}`, { baseURL: '/admin_api/v1' });  return r.data; },
    summary: async (params = '') => { const r = await apiClient.get(`/dashboard/stats/${params}`, { baseURL: '/admin_api/v1' }); return r.data; },
    export:  async (params = '') => { const r = await apiClient.get<Blob>(`/attendance/export/${params}`, { baseURL: '/admin_api/v1', responseType: 'blob' }); return r.data; },
    createManual: async (data: any) => { const r = await apiClient.post('/attendance/', data, { baseURL: '/admin_api/v1' }); return r.data; },
  },

  // Leave Management - pointed to admin viewset
  leaveManagement: {
    list:        async (params = '') => { const r = await apiClient.get(`/leaves/${params}`, { baseURL: '/admin_api/v1' });           return r.data; },
    reportStats: async ()            => { const r = await apiClient.get('/leaves/report/', { baseURL: '/admin_api/v1' });             return r.data; },
    export:      async (params = '') => { const r = await apiClient.get<Blob>(`/leaves/export/${params}`, { baseURL: '/admin_api/v1', responseType: 'blob' }); return r.data; },
  },

  // Holiday Management — uses the standard /api/v1/holidays/ ViewSet
  holidayManagement: {
    list:   async (params = '') => { const r = await apiClient.get(`/holidays/${params}`);           return r.data; },
    create: async (data: any)  => { const r = await apiClient.post('/holidays/', data);             return r.data; },
    update: async (id: number, data: any) => { const r = await apiClient.patch(`/holidays/${id}/`, data); return r.data; },
    delete: async (id: number) => { const r = await apiClient.delete(`/holidays/${id}/`);           return r.data; },
    stats:  async ()           => { const r = await apiClient.get('/holidays/stats/', { baseURL: '/admin_api/v1' });              return r.data; },
  },

  // Audit Logs Management
  auditLogManagement: {
    list: async (params: any = {}) => {
      const response = await apiClient.get('/audit-logs/', { baseURL: '/admin_api/v1', params });
      return response.data;
    },
    export: async () => {
      const response = await apiClient.get<Blob>('/audit-logs/export/', { baseURL: '/admin_api/v1', responseType: 'blob' });
      return response.data;
    },
    stats: async () => {
      const response = await apiClient.get(`/audit-logs/stats/`, { baseURL: '/admin_api/v1' });
      return response.data;
    }
  },

  // System Settings Management
  systemSettingsManagement: {
    list: async () => {
      const response = await apiClient.get(`/admin/settings/`, { baseURL: '/api' });
      return response.data; // List of setting objects: { key, value, category, description }
    },
    upsert: async (key: string, value: string, category: string = 'general') => {
      const response = await apiClient.post(`/admin/settings/`, { key, value, category }, { baseURL: '/api' });
      return response.data;
    },
    reset: async (category: string = 'general') => {
      const response = await apiClient.post(`/admin/settings/reset/`, { category }, { baseURL: '/api' });
      return response.data;
    },
    bulkUpsert: async (settings: { key: string; value: string; category?: string; description?: string }[]) => {
      const response = await apiClient.post(`/admin/settings/bulk/`, settings, { baseURL: '/api' });
      return response.data;
    },
    getPublicConfig: async () => {
      const response = await apiClient.get('/admin/public-config/', { baseURL: '/api' });
      return response.data;
    }
  }
};



