import { useState, useRef, useEffect, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard, Users, CalendarCheck, FileText,
  Clock, Calendar, BarChart3, Settings,
  Bell, ChevronLeft, ChevronRight, LogOut,
  Sun, Moon,
} from 'lucide-react';
import { authApi, getAuthUser, notificationsApi } from '@/app/api/apiClient';
import { CheckCheck, AlertCircle } from 'lucide-react';
import { GlobalSearch } from './GlobalSearch';
import { useTheme } from '@/app/context/ThemeContext';
import { useSystemConfig } from '@/app/hooks/useSystemConfig';
import { ProfileDropdown } from './ProfileDropdown';
import { getFriendlyRole } from '@/app/utils/roleUtils';

// ─── Design Tokens ──────────────────────────────────────────────────
const C = {
  appBg:     '#050c1e',
  sidebar:   '#060f20',
  border:    '#0f2a45',
  activeHov: 'rgba(13, 196, 224, 0.10)',
  cyan:      '#0dc4e0',
  textMuted: '#4a7aa0',
  textBody:  '#94a3b8',
  textHead:  '#f1f5f9',
  card:      '#081229',
};

// ─── Nav Items ──────────────────────────────────────────────────────
const MAIN_NAV_ITEMS = [
  { label: 'Dashboard',             icon: LayoutDashboard, to: '/admin/dashboard', feature: 'core' },
  { label: 'Employees',             icon: Users,           to: '/admin/employees', feature: 'core' },
  { label: 'Attendance',            icon: CalendarCheck,   to: '/admin/attendance', feature: 'core' },
  { label: 'Reports',               icon: BarChart3,       to: '/admin/reports', feature: 'analytics' },
];

const SYSTEM_NAV: any[] = [
];

// ─── Sidebar Nav Item ────────────────────────────────────────────────
function NavItem({ item, collapsed }: { item: typeof MAIN_NAV[0]; collapsed: boolean }) {
  const Icon = item.icon;
  
  const content = (isActive: boolean) => (
    <>
      <Icon
        className={`shrink-0 ${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`}
        style={{ color: isActive ? '#0dc4e0' : undefined }}
        strokeWidth={1.8}
      />
      {!collapsed && (
        <>
          <span className="text-sm flex-1 truncate" style={{ fontWeight: isActive ? 600 : 400 }}>
            {item.label}
          </span>
          {isActive && (
            <span
              className="ml-auto w-1.5 h-1.5 rounded-full bg-[#0dc4e0] shrink-0"
            />
          )}
        </>
      )}
      {collapsed && (
        <span
          className="absolute left-full ml-2 px-2 py-1 rounded text-[12px] font-medium text-white whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50"
          style={{ background: '#1e2a3a' }}
        >
          {item.label}
        </span>
      )}
    </>
  );

  return (
    <NavLink
      to={item.to}
      end={item.to === '/admin/dashboard'}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-[14px] font-medium border ${
          isActive
            ? 'text-white bg-[#0dc4e0]/10 border-[#0dc4e0]/25'
            : 'text-[#4a7aa0] hover:text-white hover:bg-white/[0.04] border-transparent'
        }`
      }
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        if (!el.classList.contains('active')) {
          el.style.background = 'rgba(255,255,255,0.04)';
          el.style.color = '#94a3b8';
        }
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        if (!el.classList.contains('active')) {
          el.style.background = 'transparent';
          el.style.color = '#64748b';
        }
      }}
    >
      {({ isActive }) => content(isActive)}
    </NavLink>
  );
}

// ─── Topbar ─────────────────────────────────────────────────────────
function Topbar({ sidebarW }: { sidebarW: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getAuthUser();
  
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const data = await notificationsApi.list('?limit=10');
      const items = Array.isArray(data) ? data : (data.results || []);
      setNotifications(items);
      setUnreadCount(items.filter((n: any) => !n.is_read).length);
    } catch { /* silent */ }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) setShowNotifs(false);
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setShowProfile(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try { await notificationsApi.markAllRead(); fetchNotifications(); } catch { /* silent */ }
  };

  const handleMarkRead = async (id: number) => {
    try { await notificationsApi.markRead(id); fetchNotifications(); } catch { /* silent */ }
  };

  const handleLogout = () => {
    authApi.logout();
    navigate('/login');
  };

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <header
      className="fixed top-0 right-0 z-30 flex items-center justify-between px-6"
      style={{
        left: sidebarW,
        height: 72,
        background: C.appBg,
        borderBottom: `1px solid ${C.border}`,
        transition: 'left 0.2s ease',
      }}
    >
      {/* Title area — reads from location */}
      <div>
        <PageTitle />
        <p className="text-[12px]" style={{ color: C.textMuted }}>
          {dateStr} — AURA Management System
        </p>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <GlobalSearch />



        {/* Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:bg-white/5 active:scale-95"
            style={{ background: showNotifs ? 'rgba(255,255,255,0.08)' : C.card, border: `1px solid ${C.border}` }}
          >
            <Bell className="w-[18px] h-[18px]" style={{ color: showNotifs ? C.cyan : C.textBody }} strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                style={{ background: '#ef4444', border: `2px solid ${C.appBg}`, padding: '0 3px' }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          
          {/* Notifications Dropdown */}
          {showNotifs && (
            <div className="absolute right-0 mt-3 w-80 rounded-2xl shadow-2xl overflow-hidden z-50"
                 style={{ background: '#0a101f', border: `1px solid ${C.border}` }}>
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4" style={{ color: C.cyan }} />
                  <span className="font-bold text-white text-sm">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button onClick={handleMarkAllRead} className="flex items-center gap-1 text-[11px] transition-colors" style={{ color: C.cyan }}>
                    <CheckCheck className="w-3 h-3" /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y" style={{ borderColor: C.border }}>
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2">
                    <Bell className="w-8 h-8" style={{ color: '#1a3050' }} />
                    <p className="text-xs" style={{ color: C.textMuted }}>No notifications yet</p>
                  </div>
                ) : notifications.map(n => (
                  <button
                    key={n.id}
                    onClick={() => { handleMarkRead(n.id); setShowNotifs(false); }}
                    className="w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.02]"
                    style={{ background: n.is_read ? 'transparent' : 'rgba(45,212,191,0.03)' }}
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        background: n.notif_type === 'leave' ? 'rgba(45,212,191,0.1)' : 'rgba(148,163,184,0.1)',
                        border: `1px solid ${n.notif_type === 'leave' ? 'rgba(45,212,191,0.2)' : 'rgba(148,163,184,0.15)'}`,
                      }}
                    >
                      <AlertCircle className="w-3.5 h-3.5" style={{ color: n.notif_type === 'leave' ? C.cyan : C.textMuted }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-200 leading-snug">{n.message}</p>
                      <p className="text-[10px] mt-1" style={{ color: C.textMuted }}>
                        {n.created_at ? new Date(n.created_at).toLocaleString() : 'Recently'}
                      </p>
                    </div>
                    {!n.is_read && <div className="w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0 mt-2" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User chip */}
        <ProfileDropdown 
          user={user} 
          isOpen={showProfile} 
          onClose={() => setShowProfile(false)} 
          onToggle={() => setShowProfile(o => !o)} 
        />
        
        {/* Dedicated Logout Icon (as seen in user image) */}
        <button 
          onClick={handleLogout}
          className="w-10 h-10 flex items-center justify-center rounded-xl transition-all hover:bg-red-500/10 group ml-1"
          title="Logout"
        >
          <LogOut className="w-[18px] h-[18px] text-slate-400 group-hover:text-red-400 transition-colors" />
        </button>
      </div>
    </header>
  );
}

// ─── Dynamic page title ──────────────────────────────────────────────
function PageTitle() {
  const path = window.location.pathname;
  const titles: Record<string, string> = {
    '/admin/dashboard':               'Dashboard',
    '/admin/employees':               'Employees',
    '/admin/attendance':              'Attendance',
    '/admin/leave-requests':          'Leave Request Reports',
    '/admin/holidays':               'Holiday Calendar',
    '/admin/reports':                'Reports',
    '/admin/settings':               'Settings',
  };
  return (
    <h1 className="text-[20px] font-bold" style={{ color: C.textHead }}>
      {titles[path] ?? 'Dashboard'}
    </h1>
  );
}

// ─── Layout Shell ────────────────────────────────────────────────────
export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const user = getAuthUser();
  const isChat = location.pathname.includes('/chat');
  const W = collapsed ? 64 : 264;

  const { enable_chat, enable_analytics, enable_advanced_rules, fetchConfig } = useSystemConfig();

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const filteredNav = MAIN_NAV_ITEMS.filter(item => {
    if (item.feature === 'core') return true;
    if (item.feature === 'chat') return enable_chat;
    if (item.feature === 'analytics') return enable_analytics;
    if (item.feature === 'advanced_rules') return enable_advanced_rules;
    return true;
  });

  return (
    <div className="min-h-screen flex" style={{ background: C.appBg }}>
      {/* ── Sidebar ── */}
      <aside
        className="fixed top-0 left-0 bottom-0 z-40 flex flex-col"
        style={{
          width: W,
          background: C.sidebar,
          borderRight: `1px solid ${C.border}`,
          transition: 'width 0.2s ease',
        }}
      >
        <div
          className="flex items-center gap-3 px-4 py-5 overflow-hidden shrink-0"
          style={{ borderBottom: `1px solid ${C.border}`, height: 72 }}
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
              <div style={{ width: 160, height: 36, overflow: 'hidden', display: 'flex', alignItems: 'center', marginLeft: -18 }}>
                <img
                  src="/aura_sidebar_cropped.png"
                  alt="AURA"
                  style={{ width: 160, height: 'auto' }}
                />
              </div>
              <div className="text-[12px] tracking-wide ml-2" style={{ color: '#4a7aa0', marginTop: -1 }}>
                {getFriendlyRole(user?.role)}
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-4 space-y-0.5 px-2">
          {!collapsed && (
            <p className="text-[10px] font-bold uppercase tracking-widest px-2 mb-2" style={{ color: C.textMuted }}>
              Main Menu
            </p>
          )}
          {filteredNav.map(item => <NavItem key={item.to} item={item} collapsed={collapsed} />)}

          <div className="pt-4">
            {!collapsed && (
              <p className="text-[10px] font-bold uppercase tracking-widest px-2 mb-2" style={{ color: C.textMuted }}>
                System
              </p>
            )}
            {SYSTEM_NAV.map(item => <NavItem key={item.to} item={item} collapsed={collapsed} />)}
          </div>
        </div>

        {/* Collapse button */}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="flex items-center gap-2 px-4 py-4 text-[13px] transition-colors hover:text-white"
          style={{ color: C.textMuted, borderTop: `1px solid ${C.border}` }}
        >
          {collapsed
            ? <ChevronRight className="w-4 h-4" strokeWidth={2} />
            : <><ChevronLeft className="w-4 h-4" strokeWidth={2} /><span>Collapse</span></>
          }
        </button>
      </aside>

      {/* ── Main ── */}
      <Topbar sidebarW={W} />
      <main
        className="flex-1 flex flex-col"
        style={{ marginLeft: W, paddingTop: 72, transition: 'margin-left 0.2s ease', height: '100vh' }}
      >
        <div
          className={`flex-1 overflow-auto ${isChat ? '' : 'p-6'}`}
          style={{ background: C.appBg }}
          id="admin-main-content"
        >
          <Outlet />
        </div>
      </main>

    </div>
  );
}
