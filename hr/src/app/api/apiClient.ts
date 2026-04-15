import axios from 'axios';

const API_BASE_URL = '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for attaching JWT
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for handling 401s
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url.includes('/login/')) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (username: string, password: string) => {
    const response = await apiClient.post('/login/', { username, password });
    const { access, refresh } = response.data;
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    return response.data;
  },
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    window.location.href = '/login';
  },
};

// ─── JWT Decode Utility ───────────────────────────────────────────
export interface AuthUser {
  user_id: number;
  username: string;
  is_staff: boolean;
  role: string;        // Employee model role: 'ADMIN' | 'HR' | 'USER' | etc.
  employee_role?: string;
  department?: string;
  shift?: string;
  phone?: string;
  first_name: string;
  last_name: string;
  email: string;
  leave_balance?: number;
}

export function getAuthUser(): AuthUser | null {
  const token = localStorage.getItem('access_token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      user_id: payload.user_id ?? 0,
      username: payload.username ?? '',
      is_staff: payload.is_staff === true,
      role: payload.employee_role ?? (payload.is_staff ? 'ADMIN' : 'USER'),
      employee_role: payload.employee_role,
      department: payload.department,
      shift: payload.shift,
      phone: payload.phone,
      first_name: payload.first_name ?? '',
      last_name: payload.last_name ?? '',
      email: payload.email ?? '',
      leave_balance: payload.leave_balance,
    };
  } catch {
    return null;
  }
}

// Core APIs


export const qrApi = {
  checkIn:  (code: string) => apiClient.post('/qr/scan/', { code, type: 'check-in' }).then(res => res.data),
  breakOut: (code: string) => apiClient.post('/qr/scan/', { code, type: 'break-out' }).then(res => res.data),
  breakIn:  (code: string) => apiClient.post('/qr/scan/', { code, type: 'break-in' }).then(res => res.data),
  checkOut: (code: string) => apiClient.post('/qr/scan/', { code, type: 'check-out' }).then(res => res.data),
};


export const employeesApi = {
  list:   (params = '') => apiClient.get(`/employees/${params}`).then(res => res.data),
  get:    (id: number) => apiClient.get(`/employees/${id}/`).then(res => res.data),
  create: (data: any) => apiClient.post('/employees/', data).then(res => res.data),
  stats:  (params = '') => apiClient.get(`/employees/stats/${params}`).then(res => res.data),
  me:     () => apiClient.get('/employees/me/').then(res => res.data),
  update: (id: number, data: any) => apiClient.patch(`/employees/${id}/`, data).then(res => res.data),
  delete: (id: number) => apiClient.delete(`/employees/${id}/`).then(res => res.data),
  changePassword: (data: any) => apiClient.post('/employees/change-password/', data).then(res => res.data),
};

export const attendanceApi = {
  list:         (params = '')      => apiClient.get(`/attendance/${params}`).then(res => res.data),
  get:          (id: number)       => apiClient.get(`/attendance/${id}/`).then(res => res.data),
  today:        ()                 => apiClient.get('/attendance/today/').then(res => res.data),
  summary:      (params = '')      => apiClient.get(`/attendance/summary/${params}`).then(res => res.data),
  calendar:     (year: number, month: number) => apiClient.get(`/attendance/calendar/?year=${year}&month=${month}`).then(res => res.data),
  export:       (params = '')      => apiClient.get(`/attendance/export/${params}`, { responseType: 'blob' }).then(res => res.data),
  monthlyTrend: ()                 => apiClient.get('/attendance/monthly-trend/').then(res => res.data),
  lateByDept:   ()                 => apiClient.get('/attendance/late-by-dept/').then(res => res.data),
  update:       (id: number, data: any) => apiClient.patch(`/attendance/${id}/`, data).then(res => res.data),
  delete:       (id: number)       => apiClient.delete(`/attendance/${id}/`).then(res => res.data),
  manual:       (data: any)        => apiClient.post('/attendance/manual/', data).then(res => res.data),
};

export const leavesApi = {
  list:          (params = '')      => apiClient.get(`/leaves/${params}`).then(res => res.data),
  get:           (id: number)       => apiClient.get(`/leaves/${id}/`).then(res => res.data),
  create:        (data: any)        => apiClient.post('/leaves/', data).then(res => res.data),
  approve:       (id: number)       => apiClient.post(`/leaves/${id}/approve/`).then(res => res.data),
  reject:        (id: number, data?: any) => apiClient.post(`/leaves/${id}/reject/`, data || {}).then(res => res.data),
  distribution:  ()                 => apiClient.get('/leaves/distribution/').then(res => res.data),
  export:        (params = '')      => apiClient.get(`/leaves/export/${params}`, { responseType: 'blob' }).then(res => res.data),
  delete:        (id: number)       => apiClient.delete(`/leaves/${id}/`).then(res => res.data),
  managerList:   (params = '')      => apiClient.get(`/leaves/manager/${params}`).then(res => res.data),
  managerApprove:(id: number, data?: any) => apiClient.post(`/leaves/${id}/manager-approve/`, data || {}).then(res => res.data),
  managerReject: (id: number, data?: any) => apiClient.post(`/leaves/${id}/manager-reject/`, data || {}).then(res => res.data),
  personalSummary: (employeeId: number) => apiClient.get(`/leaves/personal-summary/?employee_id=${employeeId}`).then(res => res.data),
};

export const shiftsApi = {
  list: () => apiClient.get('/shifts/').then(res => res.data),
  create: (data: any) => apiClient.post('/shifts/', data).then(res => res.data),
  update: (id: number, data: any) => apiClient.patch(`/shifts/${id}/`, data).then(res => res.data),
  delete: (id: number) => apiClient.delete(`/shifts/${id}/`).then(res => res.data),
  assign: (shiftId: number, employeeIds: number[]) => apiClient.post(`/shifts/${shiftId}/assign/`, { employee_ids: employeeIds }).then(res => res.data),
};

export const holidaysApi = {
  list:     (params = '')      => apiClient.get(`/holidays/${params}`).then(res => res.data),
  calendar: (year: number, month: number) => apiClient.get(`/holidays/?year=${year}&month=${month}`).then(res => res.data),
  stats:    (year?: number)    => apiClient.get(`/holidays/stats/${year ? `?year=${year}` : ''}`).then(res => res.data),
  create:   (data: any)        => apiClient.post('/holidays/', data).then(res => res.data),
  update:   (id: number, data: any) => apiClient.put(`/holidays/${id}/`, data).then(res => res.data),
  delete:   (id: number)       => apiClient.delete(`/holidays/${id}/`).then(res => res.data),
};

export const reportsApi = {
  summary: () => apiClient.get('/reports/summary/').then(res => res.data),
  deptPerformance: () => apiClient.get('/reports/dept-performance/').then(res => res.data),
};

export const auditLogsApi = {
  list: (params?: string) => apiClient.get(`/audit-logs/${params || ''}`).then(res => res.data),
};

export const settingsApi = {
  list: () => apiClient.get('/settings/').then(res => res.data),
  update: (data: any) => apiClient.post('/settings/', data).then(res => res.data),
};

export const notificationsApi = {
  list:       (params = '') => apiClient.get(`/notifications/${params}`).then(res => res.data),
  markRead:   (id: number) => apiClient.post(`/notifications/${id}/read/`).then(res => res.data),
  markAllRead:()           => apiClient.post('/notifications/mark-all-read/').then(res => res.data),
};

// ─── Departments API ─────────────────────────────────────────────────
export const departmentsApi = {
  list: () => apiClient.get('/departments/').then(res => res.data),
};

export const employeeScanApi = {
  scan: (payload: { session_id: number; token: string }) => apiClient.post('/employee/scan/', payload).then(res => res.data),
};

// ─── Manager API ─────────────────────────────────────────────────────
export const managerApi = {
  dashboard: () => apiClient.get('/manager/dashboard/').then(res => res.data),
  liveAttendance: () => apiClient.get('/manager/live-attendance/').then(res => res.data),
};

// ─── Calendar API ─────────────────────────────────────────────────────
export const calendarApi = {
  team: (teamIds?: number[]) => {
    const params = teamIds?.length ? `?team_ids=${teamIds.join(',')}` : '';
    return apiClient.get(`/calendar/team/${params}`).then(res => res.data);
  },
  personal: (employeeId: number) => apiClient.get(`/calendar/personal/?employee_id=${employeeId}`).then(res => res.data),
};

// ─── Overtime API ─────────────────────────────────────────────────────
export const overtimeApi = {
  list:           (params = '')      => apiClient.get(`/overtime/${params}`).then(res => res.data),
  summary:        (employeeId?: number) => apiClient.get(`/overtime/summary/${employeeId ? `?employee_id=${employeeId}` : ''}`).then(res => res.data),
  managerSummary: ()                 => apiClient.get('/overtime/manager-summary/').then(res => res.data),
  // Overtime requests (full CRUD with approve/reject)
  requests: {
    list:    (params = '')      => apiClient.get(`/overtime-requests/${params}`).then(res => res.data),
    create:  (data: any)        => apiClient.post('/overtime-requests/', data).then(res => res.data),
    approve: (id: number)       => apiClient.post(`/overtime-requests/${id}/approve/`).then(res => res.data),
    reject:  (id: number, data?: any) => apiClient.post(`/overtime-requests/${id}/reject/`, data || {}).then(res => res.data),
    myList:  ()                 => apiClient.get('/overtime-requests/my-requests/').then(res => res.data),
    export:  (params = '')      => apiClient.get(`/overtime-requests/export/${params}`, { responseType: 'blob' }).then(res => res.data),
  },
};

// ─── QR Sessions API ──────────────────────────────────────────────────
export const qrSessionsApi = {
  list: () => apiClient.get('/qr-sessions/').then(res => res.data),
  create: (type: 'check-in' | 'check-out' = 'check-in', lat?: number, lng?: number) => axios.post('/admin_api/v1/qr-session/create/', { type, lat, lng }, {
    headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
  }).then(res => res.data),
  end: (id: number) => axios.post(`/admin_api/v1/qr-session/${id}/end/`, {}, {
    headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
  }).then(res => res.data),
  active: () => apiClient.get('/qr-sessions/active/').then(res => res.data),
};

// ─── Search API ──────────────────────────────────────────────────────
export const searchApi = {
  globalSearch: (query: string) => axios.get(`/admin_api/v1/search/?q=${encodeURIComponent(query)}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
  }).then(res => res.data),
};

export default apiClient;
