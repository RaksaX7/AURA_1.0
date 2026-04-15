import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, Plus, X, Calendar, FileText, Send, RefreshCw } from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';
import apiClient, { leavesApi, notificationsApi } from '@/app/api/apiClient';
import { C, EmployeeSidebar, EmployeeBottomNav, EmployeePageHeader } from './index';
import { Toaster } from '@/app/components/ui/sonner';
import { toast } from 'sonner';

type FilterTab = 'All' | 'Pending' | 'Approved' | 'Rejected';

interface LeaveEntry {
  iconBg: string;
  iconColor: string;
  emoji: string;
  type: string;
  dates: string;
  duration: string;
  description: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}

const mapStatus = (s: string): LeaveEntry['status'] => {
  if (s === 'APPROVED') return 'Approved';
  if (s === 'REJECTED') return 'Rejected';
  return 'Pending';
};

const mapLeaveTypeConfig = (lt: string) => {
  const configs: Record<string, any> = {
    'ANNUAL':    { iconBg: '#0B3D2E', iconColor: '#4ADE80', emoji: '🌴', label: 'Annual Leave' },
    'SICK':      { iconBg: '#2A1045', iconColor: '#C084FC', emoji: '🩺', label: 'Sick Leave' },
    'PERSONAL':  { iconBg: '#103045', iconColor: '#0EA5E9', emoji: '👤', label: 'Personal Leave' },
    'MATERNITY': { iconBg: '#45103A', iconColor: '#EC4899', emoji: '👶', label: 'Maternity Leave' },
    'OTHER':     { iconBg: '#1A2035', iconColor: '#60A5FA', emoji: '✈️', label: 'Other Leave' },
  };
  return configs[lt] || configs['OTHER'];
};



function StatusBadge({ status }: { status: LeaveEntry['status'] }) {
  const map = {
    Approved: { color: C.green, bg: C.greenDim },
    Pending: { color: C.amber, bg: C.amberDim },
    Rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.15)' },
  };
  const s = map[status];
  return (
    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 whitespace-nowrap" style={{ color: s.color, background: s.bg }}>
      {status === 'Approved' && <CheckCircle2 className="w-3 h-3" strokeWidth={2.5} />}
      {status === 'Pending' && <span style={{ fontSize: 9 }}>⏳</span>}
      {status === 'Rejected' && <X className="w-3 h-3" strokeWidth={2.5} />}
      {status}
    </span>
  );
}

export function EmployeeLeave() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<FilterTab>('All');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  
  // Form State
  const [formData, setFormData] = useState({
    leave_type: 'ANNUAL',
    start_date: '',
    end_date: '',
    reason: '',
  });

  const fetchLeaves = async (empId: number) => {
    try {
      const res = await leavesApi.list(`?employee=${empId}`);
      const items = Array.isArray(res) ? res : res.results ?? [];
      setLeaves(items);
    } catch (err) {
      console.error('Failed to fetch leaves', err);
    }
  };

  const fetchProfileAndLeaves = async () => {
    if (!user) return;
    try {
      const res = await apiClient.get('/employees/me/');
      setProfile(res.data);
      fetchLeaves(res.data.id);
    } catch (err) {
      console.error('Failed to fetch profile', err);
    }
  };

  const fetchUnreadNotifications = async () => {
    try {
      const res = await notificationsApi.list('?is_read=false');
      const unread = res.results || [];
      if (unread.length > 0) {
        unread.forEach((n: any) => {
          toast.success(n.message, {
            style: { background: 'rgba(0, 209, 255, 0.1)', border: '1px solid rgba(0, 209, 255, 0.2)', color: '#00D1FF' }
          });
          notificationsApi.markRead(n.id);
        });
        if (profile) fetchLeaves(profile.id);
        fetchProfileAndLeaves();
      }
    } catch (err) {}
  };

  useEffect(() => {
    fetchProfileAndLeaves();
    
    // Poll notifications every 5 seconds
    fetchUnreadNotifications();
    const interval = setInterval(fetchUnreadNotifications, 5000);
    return () => clearInterval(interval);
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await leavesApi.create({ ...formData, employee: profile?.id });
      setShowRequestModal(false);
      setFormData({ leave_type: 'ANNUAL', start_date: '', end_date: '', reason: '' });
      if (profile) fetchLeaves(profile.id);
    } catch (err) {
      console.error('Failed to submit leave', err);
      alert('Failed to submit leave request. Please check dates.');
    } finally {
      setSubmitting(false);
    }
  };

  const userName = user?.first_name
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : user?.username || 'Alex';
  const userTitle = user?.department || 'Employee';

  const isEligibleForMaternity = 
    (profile?.gender?.toLowerCase() === 'female' || profile?.gender === 'F') && 
    profile?.marital_status?.toLowerCase() === 'married';

  const leaveTypes = [
    { label: 'Annual Leave', color: C.cyan, used: 12 - (profile?.leave_balance ?? 12), total: 12, left: profile?.leave_balance ?? 12 },
    { label: 'Sick Leave', color: '#C084FC', used: 10 - (profile?.sick_leave_balance ?? 10), total: 10, left: profile?.sick_leave_balance ?? 10 },
    ...(isEligibleForMaternity ? [
      { label: 'Maternity Leave', color: '#EC4899', used: 90 - (profile?.maternity_leave_balance ?? 90), total: 90, left: profile?.maternity_leave_balance ?? 90 }
    ] : []),
  ];

  const filtered = tab === 'All' 
    ? leaves 
    : leaves.filter(l => mapStatus(l.status) === tab);
    
  const tabs: FilterTab[] = ['All', 'Pending', 'Approved', 'Rejected'];

  return (
    <div className="min-h-screen w-full flex justify-center font-sans relative" style={{ background: '#000D1A' }}>
      <Toaster position="top-center" />
      <div className="w-full max-w-[430px] min-h-screen flex flex-col pb-[80px]" style={{ background: C.bg }}>

        <EmployeeSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeRoute="/employee/leave"
          onNavigate={navigate}
          userName={userName}
          userTitle={userTitle}
          onSignOut={() => { logout?.(); navigate('/login'); }}
        />

        <EmployeePageHeader subtitle="Manage your time off" onMenuOpen={() => setSidebarOpen(true)} />

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 flex flex-col gap-3">

          {/* Leave Balance Card */}
          <div className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[16px] font-bold" style={{ color: C.textPrimary }}>Leave Balance</h3>
                <p className="text-[12px]" style={{ color: C.textMuted }}>2026 Annual Allowance</p>
              </div>
              <button
                onClick={() => setShowRequestModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-bold active:scale-95 transition-transform"
                style={{ background: C.cyanDim, color: C.cyan, border: `1px solid ${C.cyanBorder}` }}
              >
                <Plus className="w-3.5 h-3.5" />
                Request
              </button>
            </div>

            <div className="flex flex-col gap-4">
              {leaveTypes.map((lt) => (
                <div key={lt.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: lt.color }} />
                      <span className="text-[13px] font-semibold" style={{ color: C.textPrimary }}>{lt.label}</span>
                    </div>
                    <span className="text-[13px] font-bold" style={{ color: lt.color }}>{lt.left} left</span>
                  </div>
                  <div className="w-full h-[5px] rounded-full mb-1" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${(lt.left / lt.total) * 100}%`, background: lt.color, opacity: 0.85 }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px]" style={{ color: C.textMuted }}>
                    <span>{lt.used} used</span>
                    <span>{lt.total} total</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="flex-1 py-2.5 text-[12px] font-bold rounded-xl transition-colors"
                style={{
                  background: tab === t ? C.cyan : C.surface,
                  color: tab === t ? '#001520' : C.textMuted,
                  border: `1px solid ${tab === t ? C.cyan : C.border}`,
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Leave List */}
          <div className="flex flex-col gap-3 pb-2">
            {filtered.length === 0 && (
              <div className="text-center py-10" style={{ color: C.textMuted }}>
                <p className="text-[14px]">No {tab.toLowerCase()} requests</p>
              </div>
            )}
            {filtered.map((req, i) => {
              const cfg = mapLeaveTypeConfig(req.leave_type);
              return (
                <div
                  key={i}
                  className="rounded-2xl overflow-hidden"
                  style={{ background: C.surface, border: `1px solid ${C.border}` }}
                >
                  <div className="flex items-center gap-3 px-4 pt-4 pb-3">
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-[22px] shrink-0" style={{ background: cfg.iconBg }}>
                      {cfg.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[15px] font-bold" style={{ color: C.textPrimary }}>{cfg.label}</span>
                        <StatusBadge status={mapStatus(req.status)} />
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-[12px]" style={{ color: C.textMuted }}>{req.start_date} → {req.end_date}</span>
                        <span className="text-[12px] font-semibold" style={{ color: C.textSecondary }}>{req.duration}d</span>
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-2.5 mx-4 mb-3 rounded-xl text-[12px]" style={{ background: 'rgba(255,255,255,0.03)', color: C.textMuted }}>
                    {req.reason}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowRequestModal(false)} />
            <div className="relative w-full max-w-[380px] rounded-3xl p-6 overflow-hidden" style={{ background: C.surface, border: `1px solid ${C.borderCyan}` }}>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-[20px] font-extrabold" style={{ color: C.textPrimary }}>Request Leave</h3>
                <button onClick={() => setShowRequestModal(false)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                {/* Type Selection */}
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>Leave Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['ANNUAL', 'SICK', 'PERSONAL', ...(isEligibleForMaternity ? ['MATERNITY'] : [])].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setFormData({ ...formData, leave_type: t })}
                        className="py-3 rounded-xl text-[13px] font-bold transition-all"
                        style={{
                          background: formData.leave_type === t ? C.cyanDim : C.surfaceAlt,
                          color: formData.leave_type === t ? C.cyan : C.textSecondary,
                          border: `1px solid ${formData.leave_type === t ? C.cyan : 'transparent'}`,
                        }}
                      >
                        {t === 'ANNUAL' ? '🌴 Annual' : t === 'SICK' ? '🩺 Sick' : t === 'PERSONAL' ? '👤 Personal' : '👶 Maternity'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>Start Date</label>
                    <div className="relative">
                      <input
                        type="date"
                        required
                        value={formData.start_date}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                        className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-3 text-[14px] outline-none focus:border-cyan-500/50"
                        style={{ color: C.textPrimary }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>End Date</label>
                    <input
                      type="date"
                      required
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                      className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-3 text-[14px] outline-none focus:border-cyan-500/50"
                      style={{ color: C.textPrimary }}
                    />
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>Reason / Notes</label>
                  <textarea
                    required
                    placeholder="e.g. Family vacation"
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-3 text-[14px] h-24 resize-none outline-none focus:border-cyan-500/50"
                    style={{ color: C.textPrimary }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-xl flex items-center justify-center gap-2 text-[15px] font-bold active:scale-95 transition-transform mt-2"
                  style={{ background: `linear-gradient(135deg, #00A8CC, ${C.cyan})`, color: '#001520', opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-4 h-4" />}
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </form>
            </div>
          </div>
        )}

        <EmployeeBottomNav
          activeTab="leave"
          onTabChange={(_, path) => navigate(path)}
        />
      </div>
    </div>
  );
}
