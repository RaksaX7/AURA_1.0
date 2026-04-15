import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Users,
  Clock,
  FileText,
  Calendar,
  CalendarDays,
  BarChart3,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
  Search,
  LogOut,
  ChevronDown,
  Building2,
  CheckCheck,
  AlertCircle,
} from 'lucide-react';
import { GlobalSearch } from './GlobalSearch';
import { authApi, getAuthUser, notificationsApi } from '@/app/api/apiClient';
import { Sun, Moon } from 'lucide-react';
import { useConfig } from '@/app/context/ConfigContext';
import { ProfileDropdown } from './ProfileDropdown';
import { getFriendlyRole } from '@/app/utils/roleUtils';

const navMain = [
  { path: '/hr/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { path: '/hr/employees', label: 'Employees', icon: Users },
  { path: '/hr/attendance', label: 'Attendance', icon: Clock },
  { path: '/hr/reports', label: 'Reports', icon: BarChart3 },
];

const navSystem: any[] = [
];

function getDynamicDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const bellRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { config } = useConfig();

  // Fetch notifications on mount and every 30s
  const fetchNotifications = async () => {
    try {
      const data = await notificationsApi.list('?limit=10');
      const items = Array.isArray(data) ? data : (data.results || []);
      setNotifications(items);
      setUnreadCount(items.filter((n: any) => !n.is_read).length);
    } catch { /* silent fail */ }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close bell on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      fetchNotifications();
    } catch { /* silent */ }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await notificationsApi.markRead(id);
      fetchNotifications();
    } catch { /* silent */ }
  };

  const authUser = getAuthUser();

  const currentPage =
    navMain.find(item =>
      item.end ? location.pathname === item.path : location.pathname.startsWith(item.path)
    ) ?? { label: 'Settings' };

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ fontFamily: "'Inter', sans-serif", background: '#050c1e' }}
    >
      {/* Mobile Menu Toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-lg text-slate-400 bg-[#060f20] border border-[#0f2a45]"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>

      {/* ─── Sidebar ─── */}
      <aside
        className={`fixed lg:relative flex flex-col shrink-0 transition-all duration-300 z-40 ${collapsed ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'
          }`}
        style={{
          width: collapsed ? 64 : 264,
          background: '#060f20',
          borderRight: '1px solid #0f2a45',
          height: '100vh',
          transition: 'width 0.2s ease',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-3 px-4 py-5 overflow-hidden shrink-0"
          style={{ borderBottom: '1px solid rgba(15, 42, 69, 0.5)', height: 72 }}
        >
          {collapsed ? (
            <div style={{ width: 44, height: 20, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img
                src="/aura_sidebar_cropped.png"
                alt="AURA"
                style={{ width: 60, height: 'auto' }}
              />
            </div>
          ) : (
            <div className="flex flex-col justify-center" style={{ marginTop: 2 }}>
              <div style={{ width: 160, height: 36, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -24 }}>
                <img
                  src="/aura_sidebar_cropped.png"
                  alt="AURA"
                  style={{ width: 160, height: 'auto' }}
                />
              </div>
              <div className="text-[12px] tracking-wide ml-2" style={{ color: '#4a7aa0', marginTop: -1 }}>
                {getFriendlyRole(authUser?.role)}
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
          {!collapsed && (
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] px-3 mb-2" style={{ color: '#4a7aa0' }}>
              Main Menu
            </p>
          )}
          {navMain.map(item => {
            const Icon = item.icon;

            const content = (isActive: boolean) => (
              <>
                <Icon className={`shrink-0 ${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`}
                  style={{ color: isActive ? '#0dc4e0' : undefined }}
                  strokeWidth={1.8}
                />
                {!collapsed && <span className="text-[14px] font-medium truncate">{item.label}</span>}
                {isActive && !collapsed && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#0dc4e0] shrink-0" />
                )}
              </>
            );

            if (item.label === 'Messages') {
              return (
                <button
                  key={item.path}
                  onClick={toggleChat}
                  title={collapsed ? item.label : undefined}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-[14px] font-medium text-[#4a7aa0] hover:text-white hover:bg-white/[0.04] w-full text-left"
                >
                  {content(false)}
                </button>
              );
            }

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-[14px] font-medium border ${isActive
                    ? 'text-white bg-[#0dc4e0]/10 border-[#0dc4e0]/25'
                    : 'text-[#4a7aa0] hover:text-white hover:bg-white/[0.04] border-transparent'
                  }`
                }
              >
                {({ isActive }) => content(isActive)}
              </NavLink>
            );
          })}

          {/* System Section */}
          <div className="pt-4 mt-2" style={{ borderTop: '1px solid rgba(15, 42, 69, 0.5)' }}>
            {!collapsed && (
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] px-3 mb-2" style={{ color: '#4a7aa0' }}>
                System
              </p>
            )}
            {navSystem.map(item => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-[14px] font-medium border ${isActive
                      ? 'text-white bg-[#0dc4e0]/10 border-[#0dc4e0]/25'
                      : 'text-[#4a7aa0] hover:text-white hover:bg-white/[0.04] border-transparent'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`shrink-0 ${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`}
                        style={{ color: isActive ? '#0dc4e0' : undefined }}
                        strokeWidth={1.8}
                      />
                      {!collapsed && <span className="text-[14px] font-medium">{item.label}</span>}
                      {isActive && !collapsed && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#0dc4e0] shrink-0" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Collapse toggle */}
        <div className="p-3 shrink-0" style={{ borderTop: '1px solid #0f2a45' }}>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 p-2 rounded-lg text-slate-500 hover:text-slate-200 transition-colors"
            style={{ background: 'transparent' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#0d1f3a')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                <span className="text-xs">Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ─── Main area ─── */}
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-0">
        {/* Header */}
        <header
          className="flex items-center justify-between px-4 lg:px-8 py-3 lg:py-4 shrink-0"
          style={{ background: '#060f20', borderBottom: '1px solid rgba(15, 42, 69, 0.5)' }}
        >
          <div>
            <h1 className="text-white text-xl lg:text-[22px] font-bold tracking-tight">{currentPage.label}</h1>
            <p className="text-[12px] lg:text-[14px] mt-0.5" style={{ color: '#4a7aa0' }}>
              {getDynamicDate()} — {config.company_name}
            </p>
          </div>

          <div className="flex-1 max-w-xl px-4 flex justify-end">
            <GlobalSearch />
          </div>

          <div className="flex items-center gap-2 lg:gap-4">

            {/* Bell */}
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen(o => !o)}
                className="relative rounded-[12px] text-slate-400 hover:text-slate-200 transition-colors flex items-center justify-center shrink-0"
                style={{ background: '#0a1628', border: '1px solid rgba(15, 42, 69, 0.8)', width: 36, height: 36 }}
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ background: '#ef4444', border: '1.5px solid #060f20', padding: '0 3px' }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-80 rounded-xl shadow-2xl z-50 overflow-hidden"
                  style={{ background: '#0a1628', border: '1px solid #0f2a45' }}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #0f2a45' }}>
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-cyan-400" />
                      <span className="text-white text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors"
                      >
                        <CheckCheck className="w-3 h-3" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* Notification list */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#0f2a45]">
                    {notifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 gap-2">
                        <Bell className="w-8 h-8" style={{ color: '#1a3050' }} />
                        <p className="text-xs" style={{ color: '#3a6080' }}>No notifications yet</p>
                      </div>
                    ) : notifications.map(n => (
                      <button
                        key={n.id}
                        onClick={() => { handleMarkRead(n.id); setBellOpen(false); }}
                        className="w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.02]"
                        style={{ background: n.is_read ? 'transparent' : 'rgba(13,196,224,0.03)' }}
                      >
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                          style={{
                            background: n.notif_type === 'leave' ? 'rgba(34,211,238,0.1)' : n.notif_type === 'attendance' ? 'rgba(245,158,11,0.1)' : 'rgba(100,116,139,0.1)',
                            border: `1px solid ${n.notif_type === 'leave' ? 'rgba(34,211,238,0.2)' : n.notif_type === 'attendance' ? 'rgba(245,158,11,0.2)' : 'rgba(100,116,139,0.2)'}`,
                          }}
                        >
                          <AlertCircle className="w-3.5 h-3.5" style={{ color: n.notif_type === 'leave' ? '#22d3ee' : n.notif_type === 'attendance' ? '#f59e0b' : '#64748b' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-slate-200 leading-snug">{n.message}</p>
                          <p className="text-[10px] mt-1" style={{ color: '#4a7aa0' }}>
                            {n.created_at ? new Date(n.created_at).toLocaleString() : 'Recently'}
                          </p>
                        </div>
                        {!n.is_read && (
                          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 mt-2" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User dropdown */}
            <ProfileDropdown
              user={authUser}
              isOpen={userOpen}
              onClose={() => setUserOpen(false)}
              onToggle={() => setUserOpen(o => !o)}
            />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-6 py-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

    </div>
  );
}