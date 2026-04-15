import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  Bell, CheckCircle2, ChevronRight, Clock, TrendingUp,
  Home, FileText, User as UserIcon, Menu, X,
  Timer, Calendar, LogOut, Moon, Sun
} from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';
import { useConfig } from '@/app/context/ConfigContext';
import apiClient, { attendanceApi, notificationsApi } from '@/app/api/apiClient';
import { getFriendlyRole } from '@/app/utils/roleUtils';

// ─── Shared Design Tokens ──────────────────────────────────────────────────
export const C = {
  bg: '#020B13',
  surface: '#051928',
  surfaceAlt: '#071E30',
  cyan: '#00D1FF',
  cyanDim: 'rgba(0, 209, 255, 0.12)',
  cyanBorder: 'rgba(0, 209, 255, 0.20)',
  amber: '#FFB800',
  amberDim: 'rgba(255, 184, 0, 0.15)',
  green: '#4ADE80',
  greenDim: 'rgba(74, 222, 128, 0.15)',
  purple: '#C084FC',
  textPrimary: '#FFFFFF',
  textSecondary: '#B0C4DE',
  textMuted: '#6B8299',
  border: 'rgba(255, 255, 255, 0.06)',
  borderCyan: 'rgba(0, 209, 255, 0.18)',
  sidebar: '#030F1A',
  sidebarItem: 'rgba(0, 209, 255, 0.08)',
  sidebarActive: 'rgba(0, 209, 255, 0.14)',
};

// ─── Custom SVG Icons ─────────────────────────────────────────────────────

// ─── Sidebar Component ────────────────────────────────────────────────────
interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoute: string;
  onNavigate: (path: string) => void;
  userName: string;
  userTitle: string;
  onSignOut: () => void;
}

export function EmployeeSidebar({ isOpen, onClose, activeRoute, onNavigate, userName, userTitle, onSignOut }: SidebarProps) {
  const { config } = useConfig();
  const initials = userName.slice(0, 2).toUpperCase();

  const navItems = [
    { label: 'Home', icon: Home, path: '/employee/dashboard' },
    { label: 'Attendance Logs', icon: FileText, path: '/employee/logs' },
    { label: 'Profile', icon: UserIcon, path: '/employee/profile' },
  ];

  const actionItems: any[] = [];

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 transition-opacity duration-300"
        style={{
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(2px)',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
        }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className="fixed top-0 left-1/2 z-50 h-full flex flex-col"
        style={{
          width: '290px',
          maxWidth: '80vw',
          background: C.sidebar,
          borderRight: `1px solid ${C.borderCyan}`,
          transform: isOpen
            ? 'translateX(calc(-50vw))'
            : 'translateX(calc(-50vw - 300px))',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div className="flex items-center justify-between px-5 pt-10 pb-6 border-b border-white/5 overflow-hidden shrink-0">
          <div className="flex flex-col justify-center" style={{ marginTop: 2 }}>
            <div style={{ width: 160, height: 36, overflow: 'hidden', display: 'flex', alignItems: 'center', marginLeft: -18 }}>
              <img
                src="/aura_sidebar_cropped.png"
                alt="AURA"
                style={{ width: 160, height: 'auto' }}
              />
            </div>
            <div className="text-[12px] tracking-wide ml-2" style={{ color: C.textMuted, marginTop: -1 }}>
              {getFriendlyRole('EMPLOYEE')}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.10)' }}
          >
            <X className="w-4 h-4" style={{ color: C.textSecondary }} />
          </button>
        </div>

        {/* User Card */}
        <div className="mx-4 mb-5 p-3.5 rounded-2xl flex items-center gap-3" style={{ background: C.sidebarItem, border: `1px solid ${C.borderCyan}` }}>
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-[15px] font-bold shrink-0"
            style={{ background: `linear-gradient(135deg, #00A8CC, ${C.cyan})`, color: '#001520' }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold truncate" style={{ color: C.textPrimary }}>{userName}</p>
            <p className="text-[11px]" style={{ color: C.textMuted }}>{userTitle}</p>
          </div>
          <div className="w-2 h-2 rounded-full shrink-0 ml-auto" style={{ background: C.green, boxShadow: `0 0 6px ${C.green}` }} />
        </div>

        {/* Navigation */}
        <div className="px-4 mb-4">
          <p className="text-[10px] font-bold tracking-widest mb-2 ml-1" style={{ color: C.textMuted }}>NAVIGATION</p>
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = activeRoute === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => { onNavigate(item.path); onClose(); }}
                  className="flex items-center gap-3 px-4 py-3 rounded-2xl text-left w-full transition-colors"
                  style={{
                    background: active ? C.sidebarActive : 'transparent',
                    border: `1px solid ${active ? C.cyanBorder : 'transparent'}`,
                  }}
                >
                  <item.icon className="w-5 h-5 shrink-0" style={{ color: active ? C.cyan : C.textMuted }} />
                  <span className="text-[14px] font-semibold" style={{ color: active ? C.cyan : C.textSecondary }}>{item.label}</span>
                  {active && <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: C.cyan }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 mb-4">
          <p className="text-[10px] font-bold tracking-widest mb-2 ml-1" style={{ color: C.textMuted }}>ACTIONS</p>
          <div className="flex flex-col gap-2">
            {actionItems.map((item, idx) => (
              <button
                key={idx}
                onClick={() => { onNavigate(item.path); onClose(); }}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-left w-full"
                style={{ background: C.sidebarItem, border: `1px solid rgba(255,255,255,0.05)` }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: item.iconBg }}>
                  <item.icon className="w-5 h-5" style={{ color: item.iconColor }} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold" style={{ color: item.iconColor }}>{item.label}</p>
                  <p className="text-[11px]" style={{ color: C.textMuted }}>{item.sublabel}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1" />

        {/* Sign Out */}
        <div className="px-4 pb-8">
          <button
            onClick={onSignOut}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl"
            style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)' }}
          >
            <LogOut className="w-5 h-5" style={{ color: '#EF4444' }} />
            <span className="text-[14px] font-semibold" style={{ color: '#EF4444' }}>Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Shared Page Header ───────────────────────────────────────────────────
interface PageHeaderProps {
  subtitle?: React.ReactNode;
  onMenuOpen: () => void;
}

export function EmployeePageHeader({ subtitle, onMenuOpen }: PageHeaderProps) {
  const { config } = useConfig();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchNotifs = () => {
      if (localStorage.getItem('push_notifications_disabled') === 'true') {
        setNotifications([]);
        return;
      }
      notificationsApi.list()
        .then((r: any) => setNotifications(Array.isArray(r) ? r : r.results || []))
        .catch(() => { });
    };

    fetchNotifs();

    // Listen for toggle updates from profile page
    window.addEventListener('push_notif_toggled', fetchNotifs);
    return () => window.removeEventListener('push_notif_toggled', fetchNotifs);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifPanel(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch { }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="px-5 pt-10 pb-4 flex items-center justify-between shrink-0">
      <div>
        <div className="flex items-center gap-2 mb-0.5">
          <button
            onClick={onMenuOpen}
            className="w-8 h-8 rounded-lg flex items-center justify-center mr-1"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" style={{ color: C.textSecondary }} />
          </button>
          <div className="w-[3px] h-[20px] rounded-full" style={{ background: C.cyan }} />
          <span className="text-[20px] font-extrabold tracking-wider truncate" style={{ color: C.cyan, maxWidth: '160px' }}>AURA</span>
        </div>
        {subtitle && (
          typeof subtitle === 'string'
            ? <p className="text-[13px] ml-11" style={{ color: C.textMuted }}>{subtitle}</p>
            : <div className="ml-11">{subtitle}</div>
        )}
      </div>

      <div className="flex items-center gap-2">


        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifPanel(prev => !prev)}
            className="w-10 h-10 rounded-full flex items-center justify-center relative"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.10)' }}
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" style={{ color: C.textSecondary }} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold border-[1.5px]"
                style={{ background: '#ef4444', color: '#fff', borderColor: C.bg }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifPanel && (
            <div
              className="absolute right-0 top-12 w-[320px] max-h-[420px] rounded-2xl overflow-hidden flex flex-col z-50"
              style={{ background: C.surface, border: `1px solid ${C.borderCyan}`, boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}
            >
              <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ borderBottom: `1px solid rgba(255,255,255,0.06)` }}>
                <span className="text-[14px] font-bold" style={{ color: C.textPrimary }}>Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-[11px] font-semibold" style={{ color: C.cyan }}>Mark all read</button>
                )}
              </div>
              <div className="overflow-y-auto flex-1">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10" style={{ color: C.textMuted }}>
                    <Bell className="w-8 h-8 mb-2 opacity-40" />
                    <p className="text-[13px]">No notifications yet</p>
                  </div>
                ) : notifications.map(n => (
                  <div
                    key={n.id}
                    className="px-4 py-3 flex gap-3 items-start"
                    style={{
                      background: n.is_read ? 'transparent' : 'rgba(0, 209, 255, 0.05)',
                      borderBottom: `1px solid rgba(255,255,255,0.04)`
                    }}
                  >
                    <span style={{ fontSize: 16, flexShrink: 0 }}>
                      {n.notif_type === 'attendance' ? '✅' :
                        n.notif_type === 'leave' ? '🌴' :
                          n.notif_type === 'overtime' ? '⏱️' :
                            n.notif_type === 'holiday' ? '🎉' :
                              n.notif_type === 'warning' ? '⚠️' : '🔔'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] leading-snug" style={{ color: n.is_read ? C.textMuted : C.textPrimary }}>{n.message}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: C.textMuted }}>
                        {new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    {!n.is_read && <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: C.cyan }} />}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Shared Bottom Nav ────────────────────────────────────────────────────
interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string, path: string) => void;
}

export function EmployeeBottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <div
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] h-[72px] grid grid-cols-3 items-center z-30"
      style={{
        background: 'rgba(5, 25, 40, 0.97)',
        backdropFilter: 'blur(16px)',
        borderTop: `1px solid rgba(0, 209, 255, 0.12)`,
      }}
    >
      <button className="flex flex-col items-center justify-center gap-1 h-full" onClick={() => onTabChange('home', '/employee/dashboard')}>
        <Home className="w-[22px] h-[22px]" style={{ color: activeTab === 'home' ? C.cyan : C.textMuted }} />
        <span className="text-[10px] font-semibold" style={{ color: activeTab === 'home' ? C.cyan : C.textMuted }}>Home</span>
      </button>
      <button className="flex flex-col items-center justify-center gap-1 h-full" onClick={() => onTabChange('logs', '/employee/logs')}>
        <FileText className="w-[22px] h-[22px]" style={{ color: activeTab === 'logs' ? C.cyan : C.textMuted }} />
        <span className="text-[10px] font-semibold" style={{ color: activeTab === 'logs' ? C.cyan : C.textMuted }}>Logs</span>
      </button>
      <button className="flex flex-col items-center justify-center gap-1 h-full" onClick={() => onTabChange('profile', '/employee/profile')}>
        <UserIcon className="w-[22px] h-[22px]" style={{ color: activeTab === 'profile' ? C.cyan : C.textMuted }} />
        <span className="text-[10px] font-semibold" style={{ color: activeTab === 'profile' ? C.cyan : C.textMuted }}>Profile</span>
      </button>
    </div>
  );
}

// ─── Home / Dashboard Screen ──────────────────────────────────────────────
export function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const userName = user?.first_name
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : user?.username || 'Alex';
  const [empProfile, setEmpProfile] = useState<any>(null);
  const userTitle = empProfile?.employee_id || user?.department || 'Employee';

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [monthlyStats, setMonthlyStats] = useState({ present: 0, total: 0, rate: '0%' });

  useEffect(() => {
    if (!user) return;

    const loadDashboard = async () => {
      try {
        // 1. Get real employee profile ID
        const profileRes = await apiClient.get('/employees/me/');
        const profile = profileRes.data;
        setEmpProfile(profile);
        const empId = profile.id;


        // 3. Fetch Today's Attendance (timezone-safe date)
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        apiClient.get(`/attendance/?date=${todayStr}&employee=${empId}`)
          .then(r => {
            const results = Array.isArray(r.data) ? r.data : r.data?.results || [];
            if (results.length) setTodayAttendance(results[0]);
          })
          .catch(() => { });


        // 5. Fetch monthly attendance stats using date_from/date_to
        const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        const lastDay = todayStr;
        apiClient.get(`/attendance/?employee=${empId}&date_from=${firstDay}&date_to=${lastDay}&page_size=100`)
          .then(r => {
            const all = Array.isArray(r.data) ? r.data : r.data?.results || [];
            const presentCount = all.filter((a: any) => a.status === 'PRESENT' || a.status === 'LATE').length;
            const total = all.length;
            setMonthlyStats({
              present: presentCount,
              total,
              rate: total > 0 ? `${Math.round((presentCount / total) * 100)}%` : '0%'
            });
          })
          .catch(() => { });

      } catch (err) {
        console.error('Failed to load dashboard', err);
      }
    };

    loadDashboard();
  }, [user]);


  return (
    <div className="min-h-screen w-full flex justify-center font-sans" style={{ background: '#000D1A' }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col relative pb-[80px]" style={{ background: C.bg }}>

        <EmployeeSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeRoute="/employee/dashboard"
          onNavigate={navigate}
          userName={userName}
          userTitle={userTitle}
          onSignOut={() => { logout?.(); navigate('/login'); }}
        />

        <EmployeePageHeader
          subtitle={<p className="text-[14px] font-medium" style={{ color: C.textPrimary }}>Good morning, {userName.split(' ')[0]} 👋</p>}
          onMenuOpen={() => setSidebarOpen(true)}
        />

        {/* Scrollable Content */}
        <div className="flex-1 px-4 flex flex-col gap-3 overflow-y-auto">

          {/* Status Bar */}
          <div className="flex items-center justify-between px-5 py-4 rounded-2xl" style={{ background: C.surface, border: `1px solid ${C.borderCyan}` }}>
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: todayAttendance ? C.green : C.cyan, boxShadow: `0 0 8px ${todayAttendance ? C.green : C.cyan}` }} />
              <span className="text-[13px]" style={{ color: C.textSecondary }}>Today — </span>
              <span className="text-[13px] font-semibold" style={{ color: C.textPrimary }}>
                {todayAttendance
                  ? `Checked In ${todayAttendance.check_in_time?.slice(0, 5)}`
                  : 'Not Checked In'}
              </span>
            </div>
            {todayAttendance ? (
              <CheckCircle2 className="w-5 h-5" style={{ color: C.green }} strokeWidth={2.5} />
            ) : (
              <Clock className="w-5 h-5" style={{ color: C.cyan }} strokeWidth={2.5} />
            )}
          </div>



          {/* Quick Stats — monthly */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { value: String(monthlyStats.present), label: 'Days Present', icon: CheckCircle2, color: C.cyan, iconBg: C.cyanDim },
              { value: todayAttendance?.work_hours || '0h', label: 'Work Hours', icon: Clock, color: C.amber, iconBg: 'rgba(255,184,0,0.12)' },
              { value: monthlyStats.rate, label: 'Attend. Rate', icon: TrendingUp, color: C.cyan, iconBg: C.cyanDim }
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col items-center justify-center text-center py-4 px-2 rounded-2xl" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
                <div className="w-9 h-9 rounded-full flex items-center justify-center mb-2" style={{ background: stat.iconBg }}>
                  <stat.icon className="w-[18px] h-[18px]" style={{ color: stat.color }} strokeWidth={2.5} />
                </div>
                <span className="text-[18px] font-extrabold leading-none" style={{ color: stat.color }}>{stat.value}</span>
                <span className="text-[11px] mt-1 leading-tight" style={{ color: C.textMuted }}>{stat.label}</span>
              </div>
            ))}
          </div>



        </div>

        {/* Bottom Nav */}
        <EmployeeBottomNav
          activeTab="home"
          onTabChange={(_, path) => navigate(path)}
        />
      </div>

    </div>
  );
}
