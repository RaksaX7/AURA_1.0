import { useState, useEffect, useCallback } from 'react';
import {
  Users, UserCheck, Clock, CalendarClock, FileText,
  TrendingUp, WifiOff, RefreshCw, Edit, Trash2,
  CheckCircle, XCircle, AlertTriangle,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { StatCard } from '@/app/components/StatCard';
import { StatusBadge } from '@/app/components/StatusBadge';
import { EditAttendanceModal } from '@/app/components/EditAttendanceModal';
import {
  attendanceApi,
  employeesApi,
  leavesApi,
} from '@/app/api/apiClient';
import { useConfig } from '@/app/context/ConfigContext';
import { useAuth } from '@/app/context/AuthContext';

const CARD_BG = '#111827';
const BORDER  = 'rgba(255,255,255,0.06)';

// ─── Skeleton helpers ────────────────────────────────────────────
function Skeleton({ className = '', style = {} }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`animate-pulse rounded-lg ${className}`}
      style={{ background: 'linear-gradient(90deg,#1e2a3a 25%,#243040 50%,#1e2a3a 75%)', ...style }}
    />
  );
}

function StatCardSkeleton() {
  return (
    <div className="rounded-xl p-4 overflow-hidden" style={{ background: CARD_BG, border: '1px solid rgba(45,212,191,0.2)', height: 140 }}>
      <Skeleton className="w-24 h-3 mb-3" />
      <Skeleton className="w-16 h-9 mb-2" />
      <Skeleton className="w-32 h-3" />
    </div>
  );
}

function ChartSkeleton({ height = 240 }: { height?: number }) {
  return (
    <div className="flex items-end gap-2 w-full" style={{ height }}>
      {[60, 80, 55, 90, 70, 85, 65, 75, 88, 72, 78, 92].map((h, i) => (
        <Skeleton key={i} className="flex-1 rounded-t-lg" style={{ height: `${h}%`, opacity: 0.6 }} />
      ))}
    </div>
  );
}

// ─── Tooltips ────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg p-3 shadow-2xl text-xs" style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)' }}>
      <p className="text-slate-300 font-medium mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          <span style={{ color: '#94a3b8' }}>Attendance:</span>
          <span className="font-semibold text-white">{p.value}%</span>
        </p>
      ))}
    </div>
  );
};


// ─── Delete confirmation ────────────────────────────────────────
function DeleteConfirm({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="rounded-2xl p-6 w-full max-w-sm shadow-2xl" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <p className="text-white font-semibold">Delete Record</p>
            <p className="text-xs mt-0.5 text-slate-500">This action cannot be undone</p>
          </div>
        </div>
        <p className="text-slate-400 text-sm mb-6">
          Are you sure you want to delete the attendance record for <span className="text-white font-medium">{name}</span>?
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400"
            style={{ background: '#1e293b', border: `1px solid ${BORDER}` }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(135deg,#dc2626,#b91c1c)' }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// Static leave type colours matching Figma
const LEAVE_COLORS: Record<string, string> = {
  'Annual Leave':         '#2dd4bf',
  'Sick Leave':           '#c084fc',
  'Unpaid Leave':         '#f87171',
  'Maternity/Paternity':  '#fbbf24',
  'Other':                '#60a5fa',
};
const LEAVE_COLOR_FALLBACKS = ['#2dd4bf', '#c084fc', '#f87171', '#fbbf24', '#60a5fa', '#94a3b8'];

// ─── Main Dashboard ─────────────────────────────────────────────
export function Dashboard() {
  const { config } = useConfig();
  const { user } = useAuth();
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(false);
  const [summary, setSummary]           = useState<any>(null);
  const [stats, setStats]               = useState<any>(null);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [recentLeaves, setRecentLeaves] = useState<any[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<any[]>([]);

  // Edit / delete state
  const [editRecord, setEditRecord]     = useState<any | null>(null);
  const [deleteRecord, setDeleteRecord] = useState<any | null>(null);
  const [deletingId, setDeletingId]     = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    const today = new Date().toISOString().split('T')[0];
    try {
      const [
        summaryData, statsData, trendData, distData,
        leavesData, attendanceData,
      ] = await Promise.all([
        attendanceApi.summary(),
        employeesApi.stats(),
        attendanceApi.monthlyTrend(),
        leavesApi.distribution(),
        leavesApi.list('?limit=5'),
        attendanceApi.list(`?date=${today}&limit=8`),
      ]);

      setSummary(summaryData);
      setStats(statsData);
      // For the area chart we only need the 'present' rate — use monthlyTrend.present or compute from data
      setMonthlyTrend(Array.isArray(trendData) ? trendData : []);
      setRecentLeaves(Array.isArray(leavesData) ? leavesData.slice(0, 5) : leavesData.results?.slice(0, 5) || []);
      setTodayAttendance(Array.isArray(attendanceData) ? attendanceData.slice(0, 8) : attendanceData.results?.slice(0, 8) || []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Leave approve / reject
  const handleApprove = async (id: number) => {
    try { await leavesApi.approve(id); fetchData(); } catch {}
  };
  const handleReject = async (id: number) => {
    try { await leavesApi.reject(id); fetchData(); } catch {}
  };

  // Attendance delete
  const confirmDelete = async () => {
    if (!deleteRecord) return;
    setDeletingId(deleteRecord.id);
    try {
      await attendanceApi.delete(deleteRecord.id);
      setTodayAttendance(prev => prev.filter(r => r.id !== deleteRecord.id));
    } catch {}
    setDeletingId(null);
    setDeleteRecord(null);
  };

  // 5 KPI cards matching Figma exactly
  const kpiStats = [
    { title: 'TOTAL EMPLOYEES',  value: loading ? '—' : stats?.total_employees ?? 0,  icon: Users,         accent: 'cyan'    as const, sub: 'All departments',              trend: '+3 this month', trendUp: true },
    { title: 'PRESENT TODAY',    value: loading ? '—' : summary?.present ?? 0,         icon: UserCheck,     accent: 'emerald' as const, sub: `${summary?.attendance_rate ?? 0}% attendance` },
    { title: 'ON LEAVE TODAY',   value: loading ? '—' : summary?.leave ?? 0,           icon: CalendarClock, accent: 'purple'  as const, sub: 'Active leave today' },
    { title: 'LATE EMPLOYEES',   value: loading ? '—' : summary?.late ?? 0,            icon: Clock,         accent: 'amber'   as const, sub: 'Arrived after shift start' },
    { title: 'PENDING REQUESTS', value: loading ? '—' : summary?.pending_leaves ?? 0,  icon: FileText,      accent: 'red'     as const, sub: 'Awaiting approval' },
  ];

  // Attendance rate as a single value for the area chart
  const areaData = monthlyTrend.map((d: any) => ({
    month: d.month,
    rate: typeof d.present === 'number' ? Math.round(d.present) : (d.rate ?? 0),
  }));

  return (
    <div className="px-6 py-6 space-y-6">
      {/* Error Banner */}
      {error && (
        <div
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
        >
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-red-300 text-sm font-medium">
              Unable to connect to the server. Data may be outdated.
            </p>
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-300 hover:text-white transition-colors"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* ── PAGE HEADER ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-white" style={{ fontSize: 22, fontWeight: 700 }}>
            {config.company_name} Dashboard
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Welcome back, {user?.first_name || 'Admin'}. Here's what's happening today.
          </p>
        </div>
        {/* Attendance badge */}
        <div
          className="flex items-center gap-2 px-4 py-2 rounded-xl flex-shrink-0"
          style={{ background: 'rgba(45,212,191,0.08)', border: '1px solid rgba(45,212,191,0.2)' }}
        >
          <TrendingUp className="text-teal-400" style={{ width: 16, height: 16 }} />
          <span className="text-teal-400 text-sm" style={{ fontWeight: 600 }}>
            {loading ? '—' : `${summary?.attendance_rate ?? 0}%`} Attendance Rate
          </span>
        </div>
      </div>

      {/* ── STAT CARDS (5) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
          : kpiStats.map(s => <StatCard key={s.title} {...s} />)
        }
      </div>

      {/* ── CHARTS ROW ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly Attendance Trend — single teal line */}
        <div
          className="lg:col-span-3 rounded-xl p-5"
          style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}
        >
          <div className="mb-4">
            <h3 className="text-white" style={{ fontWeight: 700, fontSize: 15 }}>
              Monthly Attendance Trend
            </h3>
            <p className="text-slate-500 text-xs mt-0.5">Past 12 months — % of total workforce</p>
          </div>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={areaData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="attendanceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#2dd4bf" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="rate"
                  stroke="#2dd4bf"
                  strokeWidth={2}
                  fill="url(#attendanceGrad)"
                  dot={{ fill: '#2dd4bf', r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>

      {/* ── TODAY'S ATTENDANCE ACTIVITY ── */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}
      >
        <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div>
            <h3 className="text-white" style={{ fontWeight: 700, fontSize: 15 }}>
              Today's Attendance Activity
            </h3>
            <p className="text-slate-500 text-xs mt-0.5">Real-time check-in status</p>
          </div>
          <a href="/admin/attendance" className="text-xs text-teal-400 hover:text-teal-300 transition-colors font-medium">
            Manage all →
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                {['Employee', 'Department', 'Status', 'Time In'].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-slate-500 text-xs" style={{ fontWeight: 600 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} style={{ borderTop: `1px solid ${BORDER}` }}>
                      <td className="px-5 py-3.5"><div className="flex items-center gap-2.5"><Skeleton className="w-7 h-7 rounded-full shrink-0" /><Skeleton className="w-28 h-3" /></div></td>
                      <td className="px-5 py-3.5"><Skeleton className="w-20 h-3" /></td>
                      <td className="px-5 py-3.5"><Skeleton className="w-20 h-5 rounded-full" /></td>
                      <td className="px-5 py-3.5"><Skeleton className="w-16 h-3" /></td>
                    </tr>
                  ))
                : todayAttendance.length === 0
                ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10">
                      <p className="text-sm font-medium text-slate-500">No attendance records for today yet.</p>
                    </td>
                  </tr>
                )
                : todayAttendance.map((rec) => (
                  <tr
                    key={rec.id}
                    style={{ borderTop: `1px solid ${BORDER}`, opacity: deletingId === rec.id ? 0.4 : 1 }}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                          style={{ background: 'rgba(45,212,191,0.15)', color: '#2dd4bf', border: '1px solid rgba(45,212,191,0.25)' }}
                        >
                          {rec.employee_name?.charAt(0) || 'U'}
                        </div>
                        <span className="text-white text-sm" style={{ fontWeight: 500 }}>{rec.employee_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-sm">{rec.department || '—'}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={rec.status} showDot />
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-sm">{rec.time?.slice(0, 5) || '—'}</td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {/* ── RECENT LEAVE REQUESTS ── */}
      <div className="rounded-xl overflow-hidden" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div>
            <h3 className="text-white" style={{ fontWeight: 700, fontSize: 15 }}>Recent Leave Requests</h3>
            <p className="text-slate-500 text-xs mt-0.5">Latest submissions awaiting review</p>
          </div>
          <a href="/admin/leave-requests" className="text-xs text-teal-400 hover:text-teal-300 transition-colors font-medium">
            View all →
          </a>
        </div>
        <table className="w-full">
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
              {['Employee', 'Department', 'Type', 'Date Range', 'Days', 'Status', 'Actions'].map(h => (
                <th key={h} className="text-left px-5 py-3 text-slate-500 text-xs" style={{ fontWeight: 600 }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} style={{ borderTop: `1px solid ${BORDER}` }}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-5 py-3.5"><Skeleton className="w-20 h-3" /></td>
                    ))}
                  </tr>
                ))
              : recentLeaves.map((req) => (
                <tr
                  key={req.id}
                  style={{ borderTop: `1px solid ${BORDER}` }}
                  className="hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                        style={{ background: 'rgba(45,212,191,0.15)', color: '#2dd4bf', border: '1px solid rgba(45,212,191,0.25)' }}
                      >
                        {req.employee_name?.charAt(0) || 'U'}
                      </div>
                      <span className="text-white text-sm">{req.employee_name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-slate-400">{req.department || '—'}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{req.leave_type}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-400">{req.start_date} → {req.end_date}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{req.duration}d</td>
                  <td className="px-5 py-3.5"><StatusBadge status={req.status} showDot /></td>
                  <td className="px-5 py-3.5">
                    {req.status === 'PENDING' || req.status === 'Pending' ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleApprove(req.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-90"
                          style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleReject(req.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-90"
                          style={{ background: 'rgba(239,68,68,0.08)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">—</span>
                    )}
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>

      {/* Modals */}
      {editRecord && (
        <EditAttendanceModal
          record={editRecord}
          onClose={() => setEditRecord(null)}
          onSaved={() => { fetchData(); setEditRecord(null); }}
        />
      )}
      {deleteRecord && (
        <DeleteConfirm
          name={deleteRecord.employee_name}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteRecord(null)}
        />
      )}
    </div>
  );
}
