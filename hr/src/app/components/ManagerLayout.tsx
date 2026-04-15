import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard, Users, CalendarCheck,
  CheckSquare, BarChart3, Clock, CalendarDays,
  Search, Bell, ChevronLeft, ChevronRight, LogOut,
  CheckCheck, AlertCircle, FileText, Settings as SettingsIcon
} from 'lucide-react';
import { authApi, getAuthUser, notificationsApi } from '@/app/api/apiClient';
import { useTheme } from '@/app/context/ThemeContext';
import { ProfileDropdown } from './ProfileDropdown';
import { Sun, Moon } from 'lucide-react';
import { GlobalSearch } from './GlobalSearch';
import { getFriendlyRole } from '@/app/utils/roleUtils';

// ─── Design Tokens ─────────────────────────────────────────────────────
const C = {
  appBg:     '#050c1e',
  sidebar:   '#060f20',
  border:    '#0f2a45',
  cyan:      '#0dc4e0',
  textMuted: '#4a7aa0',
  textBody:  '#94a3b8',
  textHead:  '#FFFFFF',
  card:      '#081229',
};

// ─── Manager Nav Items ───────────────────────────────────────────────
const MAIN_NAV = [
  { label: 'Dashboard',             icon: LayoutDashboard, to: '/manager/dashboard' },
  { label: 'Employees',             icon: Users,           to: '/manager/employees' },
  { label: 'Attendance',            icon: CalendarCheck,   to: '/manager/attendance' },
  { label: 'Reports',               icon: FileText,        to: '/manager/reports' },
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
        style={{ color: isActive ? C.cyan : undefined }}
        strokeWidth={1.8}
      />
      {!collapsed && (
        <span className="text-[14px] font-medium truncate">{item.label}</span>
      )}
      {isActive && !collapsed && (
        <span
          className="ml-auto w-1.5 h-1.5 rounded-full shrink-0"
          style={{ background: C.cyan }}
        />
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
      end={item.to === '/manager/dashboard'}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group relative border ${
          isActive
            ? 'text-white bg-[#0dc4e0]/10 border-[#0dc4e0]/25'
            : 'text-[#4a7aa0] hover:text-white hover:bg-white/[0.04] border-transparent'
        }`
      }
    >
      {({ isActive }) => content(isActive)}
    </NavLink>
  );
}

// ─── Dynamic Page Title ──────────────────────────────────────────────
function PageTitle() {
  const location = useLocation();
  const titles: Record<string, string> = {
    '/manager/dashboard':  'Dashboard',
    '/manager/employees':  'Employees',
    '/manager/attendance': 'Attendance',
    '/manager/calendar':   'Holiday Calendar',
    '/manager/reports':    'Reports',
    '/manager/settings':   'Settings',
  };
  return (
    <h1 className="text-[20px] font-bold" style={{ color: C.textHead }}>
      {titles[location.pathname] ?? 'Manager Dashboard'}
    </h1>
  );
}

// ─── Topbar ──────────────────────────────────────────────────────────
function Topbar({ sidebarW }: { sidebarW: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getAuthUser();

  const [bellOpen, setBellOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const bellRef = useRef<HTMLDivElement>(null);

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
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMarkAllRead = async () => {
    try { await notificationsApi.markAllRead(); fetchNotifications(); } catch { /* silent */ }
  };

  const handleMarkRead = async (id: number) => {
    try { await notificationsApi.markRead(id); fetchNotifications(); } catch { /* silent */ }
  };

  const handleLogout = () => { authApi.logout(); navigate('/login'); };

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });


  return (
    <header
      className="fixed top-0 right-0 z-30 flex items-center justify-between px-6"
      style={{
        left: sidebarW, height: 72,
        background: C.appBg, borderBottom: `1px solid ${C.border}`,
        transition: 'left 0.2s ease',
      }}
    >
      <div>
        <PageTitle />
        <p className="text-[12px]" style={{ color: C.textMuted }}>
          {dateStr} — Manager Dashboard
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <GlobalSearch />



        {/* Live Bell */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => setBellOpen(o => !o)}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors hover:bg-white/5"
            style={{ background: C.card, border: `1px solid ${C.border}` }}
          >
            <Bell className="w-[18px] h-[18px]" style={{ color: C.textBody }} strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                style={{ background: '#ef4444', border: `2px solid ${C.appBg}`, padding: '0 3px' }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-80 rounded-xl shadow-2xl z-50 overflow-hidden"
              style={{ background: C.card, border: `1px solid ${C.border}` }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4" style={{ color: C.cyan }} />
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
                    className="flex items-center gap-1 text-[11px] transition-colors"
                    style={{ color: C.cyan }}
                  >
                    <CheckCheck className="w-3 h-3" />
                    Mark all read
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-80 overflow-y-auto divide-y" style={{ borderColor: C.border }}>
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2">
                    <Bell className="w-8 h-8" style={{ color: '#1a3050' }} />
                    <p className="text-xs" style={{ color: C.textMuted }}>No notifications yet</p>
                  </div>
                ) : notifications.map(n => (
                  <button
                    key={n.id}
                    onClick={() => { handleMarkRead(n.id); setBellOpen(false); }}
                    className="w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.02]"
                    style={{ background: n.is_read ? 'transparent' : 'rgba(0,201,167,0.03)' }}
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        background: n.notif_type === 'leave' ? 'rgba(0,201,167,0.1)' : 'rgba(148,163,184,0.1)',
                        border: `1px solid ${n.notif_type === 'leave' ? 'rgba(0,201,167,0.2)' : 'rgba(148,163,184,0.15)'}`,
                      }}
                    >
                      <AlertCircle className="w-3.5 h-3.5" style={{ color: n.notif_type === 'leave' ? C.cyan : C.textMuted }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs leading-snug" style={{ color: C.textBody }}>{n.message}</p>
                      <p className="text-[10px] mt-1" style={{ color: C.textMuted }}>
                        {n.created_at ? new Date(n.created_at).toLocaleString() : 'Recently'}
                      </p>
                    </div>
                    {!n.is_read && (
                      <div className="w-1.5 h-1.5 rounded-full shrink-0 mt-2" style={{ background: C.cyan }} />
                    )}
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
      </div>
    </header>
  );
}

// ─── Layout Shell ─────────────────────────────────────────────────────
export function ManagerLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const user = getAuthUser();
  const W = collapsed ? 64 : 264;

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
          {MAIN_NAV.map(item => <NavItem key={item.to} item={item} collapsed={collapsed} />)}

          <div className="pt-4 mt-2" style={{ borderTop: `1px solid ${C.border}` }}>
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
        className="flex-1 pt-[72px]"
        style={{ marginLeft: W, transition: 'margin-left 0.2s ease' }}
      >
        <div className="p-6 min-h-screen" style={{ background: C.appBg }}>
          <Outlet />
        </div>
      </main>

    </div>
  );
}
