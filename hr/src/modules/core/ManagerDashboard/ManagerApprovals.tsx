import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock, Calendar, AlertCircle, Eye } from 'lucide-react';
import apiClient from '@/app/api/apiClient';
import { ViewLeaveModal } from '@/app/components/ViewLeaveModal';
import { safeFormatDate, safeDaysBetween } from '@/app/utils/dateUtils';


// ─── Design Tokens ──────────────────────────────────────────────────
const C = {
  appBg:     '#0B1120',  // Dark Navy
  border:    '#1E293B',  // Subtle slate border
  cyan:      '#00C9A7',  // Primary Teal Accent
  textMuted: '#94A3B8',  // Slate Grey
  textBody:  '#CBD5E1',
  textHead:  '#FFFFFF',
  card:      '#0F1929',  // Navy Card BG
};

interface LeaveRequest {
  id: number;
  employee_name?: string;
  employee_id?: string;
  employee: number | { user: { first_name: string; last_name: string } };
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  created_at: string;
}

interface OvertimeRequest {
  id: number;
  employee_name?: string;
  employee_id?: string;
  employee: number | { user: { first_name: string; last_name: string } };
  date: string;
  hours: string;
  reason: string;
  status: string;
  created_at: string;
}

function typeBadge(type: string) {
  const map: Record<string, string> = {
    ANNUAL: '#00C9A7', SICK: '#F59E0B', PERSONAL: '#06B6D4',
    MATERNITY: '#EC4899', PATERNITY: '#3B82F6', UNPAID: '#64748B', OTHER: '#94A3B8',
  };
  return map[type.toUpperCase()] ?? '#94A3B8';
}

export function ManagerApprovals() {
  const [activeTab, setActiveTab] = useState<'leaves' | 'overtime'>('leaves');
  const [viewMode, setViewMode] = useState<'pending' | 'history'>('pending');
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [otRequests, setOtRequests] = useState<OvertimeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [viewTarget, setViewTarget] = useState<any>(null);

  const fetchRequests = () => {
    setLoading(true);
    Promise.allSettled([
      apiClient.get('/leaves/'),
      apiClient.get('/overtime-requests/')
    ]).then(([leavesRes, otRes]) => {
      // Leaves processing
      if (leavesRes.status === 'fulfilled') {
        const data = Array.isArray(leavesRes.value.data) ? leavesRes.value.data : (leavesRes.value.data.results ?? []);
        setLeaveRequests(data);
      } else {
        setLeaveRequests([]);
      }
      
      // OT processing
      if (otRes.status === 'fulfilled') {
        const data = Array.isArray(otRes.value.data) ? otRes.value.data : (otRes.value.data.results ?? []);
        setOtRequests(data);
      } else {
        setOtRequests([]);
      }
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchRequests(); }, []);

  const actionLeave = async (id: number, act: 'approve' | 'reject') => {
    setActioning(id);
    try {
      await apiClient.post(`/leaves/${id}/${act}/`);
      setToast({ msg: `Leave request ${act}d successfully.`, ok: true });
      setLeaveRequests(prev => prev.filter(r => r.id !== id));
    } catch {
      setToast({ msg: `Failed to ${act} request.`, ok: false });
    } finally {
      setActioning(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const actionOt = async (id: number, act: 'approve' | 'reject') => {
    setActioning(id);
    try {
      await apiClient.post(`/overtime-requests/${id}/${act}/`);
      setToast({ msg: `Overtime request ${act}d successfully.`, ok: true });
      setOtRequests(prev => prev.filter(r => r.id !== id));
    } catch {
      setToast({ msg: `Failed to ${act} overtime request.`, ok: false });
    } finally {
      setActioning(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const getEmployeeName = (req: LeaveRequest | OvertimeRequest) => {
    if (req.employee_name) return req.employee_name;
    if (typeof req.employee === 'object' && req.employee.user) {
      const name = `${req.employee.user.first_name} ${req.employee.user.last_name}`.trim();
      return name || (req.employee as any).user.username || `Employee #${req.id}`;
    }
    return `Employee #${(req.employee as any)}`;
  };

  // Removed local formatDate and daysBetween in favor of centralized utils


  // Mock stats dynamically computed based on fetched counts
  const pendingL = leaveRequests.filter(r => r.status.toUpperCase() === 'PENDING').length;
  const pendingO = otRequests.filter(r => r.status.toUpperCase() === 'PENDING').length;

  const summaryStats = [
    { label: 'Pending Leave',     value: pendingL, icon: Calendar, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
    { label: 'Pending Overtime',  value: pendingO, icon: Clock, color: '#06B6D4', bg: 'rgba(6,182,212,0.1)' },
  ];

  const filteredLeaves = viewMode === 'pending'
    ? leaveRequests.filter(r => r.status.toUpperCase() === 'PENDING')
    : leaveRequests.filter(r => r.status.toUpperCase() !== 'PENDING');

  const filteredOt = viewMode === 'pending'
    ? otRequests.filter(r => r.status.toUpperCase() === 'PENDING')
    : otRequests.filter(r => r.status.toUpperCase() !== 'PENDING');

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-6 right-6 z-50 px-5 py-3.5 rounded-xl text-[14px] font-medium shadow-2xl flex items-center gap-2"
          style={{
            background: toast.ok ? 'rgba(0,201,167,0.15)' : 'rgba(239,68,68,0.15)',
            border: `1px solid ${toast.ok ? '#00C9A7' : '#EF4444'}`,
            color: toast.ok ? '#00C9A7' : '#EF4444',
            backdropFilter: 'blur(8px)',
          }}
        >
          {toast.ok ? <CheckCircle className="w-5 h-5"/> : <AlertCircle className="w-5 h-5"/>}
          {toast.msg}
        </div>
      )}

      {/* ── Summary Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {summaryStats.map(stat => (
          <div
            key={stat.label}
            className="flex items-center gap-4 p-5 rounded-2xl"
            style={{ background: C.card }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: stat.bg }}
            >
              <stat.icon className="w-6 h-6" style={{ color: stat.color }} strokeWidth={1.8} />
            </div>
            <div>
              <div className="text-[13px] font-medium uppercase tracking-wide" style={{ color: C.textMuted }}>{stat.label}</div>
              <div className="text-[26px] font-bold leading-none mt-1" style={{ color: C.textHead }}>{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main List Area ── */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('leaves')}
              className={`text-[16px] font-bold px-4 py-2 border-b-2 transition-all ${activeTab === 'leaves' ? 'border-[#00C9A7]' : 'border-transparent opacity-50'}`}
              style={{ color: C.textHead }}
            >
              Leave Approvals
            </button>
            <button
              onClick={() => setActiveTab('overtime')}
              className={`text-[16px] font-bold px-4 py-2 border-b-2 transition-all ${activeTab === 'overtime' ? 'border-[#00C9A7]' : 'border-transparent opacity-50'}`}
              style={{ color: C.textHead }}
            >
              Overtime Approvals
            </button>
          </div>
          
          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex items-center p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <button
                onClick={() => setViewMode('pending')}
                className={`px-4 py-1.5 rounded-md text-[13px] font-semibold transition-all ${viewMode === 'pending' ? 'bg-[#1E293B] text-white shadow' : 'text-[#94A3B8] hover:text-white'}`}
              >
                Pending
              </button>
              <button
                onClick={() => setViewMode('history')}
                className={`px-4 py-1.5 rounded-md text-[13px] font-semibold transition-all ${viewMode === 'history' ? 'bg-[#1E293B] text-white shadow' : 'text-[#94A3B8] hover:text-white'}`}
              >
                History
              </button>
            </div>
            
            <button
              onClick={fetchRequests}
              className="px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-all hover:bg-white/[0.04]"
              style={{ background: 'transparent', color: C.textBody, border: `1px solid ${C.border}` }}
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-16 text-[14px]" style={{ color: C.textMuted }}>Loading requests...</div>
        ) : (activeTab === 'leaves' ? filteredLeaves : filteredOt).length === 0 ? (
          <div
            className="rounded-2xl p-16 text-center"
            style={{ background: C.card }}
          >
            <CheckCircle className="w-12 h-12 mx-auto mb-4" style={{ color: viewMode === 'pending' ? '#00C9A7' : '#94A3B8' }} strokeWidth={1.5} />
            <p className="text-[18px] font-bold" style={{ color: C.textHead }}>
              {viewMode === 'pending' ? 'All caught up!' : 'No History'}
            </p>
            <p className="text-[14px] mt-1.5" style={{ color: C.textMuted }}>
              {viewMode === 'pending' ? `No pending ${activeTab} requests require action.` : `No approved or rejected ${activeTab} requests found.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {(activeTab === 'leaves' ? filteredLeaves : filteredOt).map((req: any) => (
              <div
                key={req.id}
                className="rounded-2xl p-5 transition-colors"
                style={{ background: C.card }}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                  {/* Left: Info */}
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-[14px] font-bold"
                      style={{ background: 'rgba(6,182,212,0.1)', color: '#06B6D4' }} 
                    >
                      {getEmployeeName(req as any).split(' ').map((n: string) => n[0]).join('').slice(0,2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-1">
                        <span className="font-bold text-[15px]" style={{ color: C.textHead }}>
                          {getEmployeeName(req as any)}
                        </span>
                        {req.employee_id && (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-400/10 text-cyan-400 border border-cyan-400/20">
                            {req.employee_id}
                          </span>
                        )}
                        {activeTab === 'leaves' && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5"
                            style={{ background: `${typeBadge(req.leave_type)}1A`, color: typeBadge(req.leave_type) }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: typeBadge(req.leave_type) }} />
                            {req.leave_type.replace('_', ' ')}
                          </span>
                        )}
                        {activeTab === 'overtime' && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5"
                            style={{ background: 'rgba(6,182,212,0.1A)', color: '#06B6D4' }}
                          >
                            <Clock className="w-3 h-3" />
                            Overtime
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-5 mt-2 flex-wrap text-[13px] font-medium" style={{ color: C.textMuted }}>
                        {activeTab === 'leaves' ? (
                          <>
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-4 h-4" strokeWidth={1.8} style={{ color: C.cyan }} />
                              {safeFormatDate(req.start_date)} — {safeFormatDate(req.end_date)}

                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-4 h-4" strokeWidth={1.8} style={{ color: '#8B5CF6' }} />
                              {safeDaysBetween(req.start_date, req.end_date)} day{safeDaysBetween(req.start_date, req.end_date) !== 1 ? 's' : ''}

                            </span>
                          </>
                        ) : (
                          <>
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-4 h-4" strokeWidth={1.8} style={{ color: C.cyan }} />
                              {safeFormatDate(req.date)}

                            </span>
                            <span className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                              <span className="font-bold text-cyan-400">{req.hours}</span> logged
                            </span>
                          </>
                        )}
                      </div>
                      {req.reason && (
                        <p className="text-[13px] mt-2.5 line-clamp-2" style={{ color: C.textBody }}>
                          "{req.reason}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions or Status */}
                  <div className="flex items-center gap-3 shrink-0 md:pl-6 md:border-l flex-wrap md:flex-nowrap" style={{ borderColor: C.border }}>
                    {activeTab === 'leaves' && (
                      <button
                        onClick={() => setViewTarget(req)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-semibold transition-all hover:bg-[rgba(6,182,212,0.15)] active:scale-95 cursor-pointer"
                        style={{ color: '#00C9A7', border: '1px solid rgba(0,201,167,0.3)' }}
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                    )}
                    {viewMode === 'pending' ? (
                      <>
                        <button
                          onClick={() => activeTab === 'leaves' ? actionLeave(req.id, 'reject') : actionOt(req.id, 'reject')}
                          disabled={actioning === req.id}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-all hover:bg-[#EF4444]/10 disabled:opacity-50"
                          style={{ color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)' }}
                        >
                          <XCircle className="w-4 h-4" strokeWidth={2} />
                          Reject
                        </button>
                        <button
                          onClick={() => activeTab === 'leaves' ? actionLeave(req.id, 'approve') : actionOt(req.id, 'approve')}
                          disabled={actioning === req.id}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-all hover:bg-[#00C9A7]/10 disabled:opacity-50"
                          style={{ color: '#00C9A7', border: '1px solid rgba(0,201,167,0.3)' }}
                        >
                          <CheckCircle className="w-4 h-4" strokeWidth={2} />
                          Approve
                        </button>
                      </>
                    ) : (
                      <div className={`px-4 py-2 rounded-lg text-[13px] font-bold flex items-center gap-2 ${req.status.toUpperCase() === 'APPROVED' ? 'text-[#00C9A7] bg-[#00C9A7]/10' : 'text-[#EF4444] bg-[#EF4444]/10'}`}>
                        {req.status.toUpperCase() === 'APPROVED' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {req.status.toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewTarget && (
        <ViewLeaveModal
          isOpen={true}
          leaveRequest={viewTarget}
          onClose={() => setViewTarget(null)}
        />
      )}
    </div>
  );
}
