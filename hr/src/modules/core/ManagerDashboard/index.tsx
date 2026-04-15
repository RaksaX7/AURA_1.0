import { useEffect, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  Users, UserCheck, ClipboardList, Clock, AlertCircle, TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { adminApi, DashboardStats, RecentActivity } from '@/app/api/adminApi';
import { StatCard } from '@/app/components/StatCard';

// ─── Colors (Matched to Admin Dashboard) ─────────────────────────────
const C = {
  card:    '#081229',
  border:  '#0f2a45',
  textM:   '#4a7aa0',
  textB:   '#94a3b8',
  textH:   '#f1f5f9',
  cyan:    '#0dc4e0', 
  green:   '#4ade80',
  purple:  '#c084fc',
  amber:   '#fbbf24',
  red:     '#f87171',
};

// ─── Status Badge ────────────────────────────────────────────────────
function StatusBadge({ type }: { type: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    Present:  { bg: 'rgba(74,222,128,0.1)',   color: '#4ade80', label: 'Present' },
    Late:     { bg: 'rgba(251,191,36,0.1)',   color: '#fbbf24', label: 'Late' },
    'On Leave': { bg: 'rgba(192,132,252,0.1)', color: '#c084fc', label: 'On Leave' },
    Absent:   { bg: 'rgba(248,113,113,0.1)',    color: '#f87171', label: 'Absent' },
  };
  const s = map[type] ?? { bg: 'rgba(100,116,139,0.1)', color: '#94a3b8', label: type };
  return (
    <span
      className="text-[11px] font-semibold px-3 py-1 rounded-full"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
}

// ─── Chart Tooltip ────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (active && payload?.length) {
    return (
      <div className="rounded-xl px-3 py-2" style={{ background: '#1e2a3a', border: `1px solid ${C.border}` }}>
        <p className="text-[13px] font-bold text-white">{label}</p>
        <p className="text-[12px]" style={{ color: C.cyan }}>Attendance: {payload[0].value}%</p>
      </div>
    );
  }
  return null;
}

// ─── Custom Pie Legend ────────────────────────────────────────────────

const PIE_COLORS: Record<string, string> = {
  'Annual': '#0dc4e0',
  'Sick': '#c084fc',
  'Unpaid': '#f87171',
  'Maternity': '#fbbf24',
  'Other': '#60a5fa',
};

// ─── Main Manager Dashboard ───────────────────────────────────────────
export function ManagerDashboard() {
  const [stats,      setStats]      = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [trendData,  setTrendData]  = useState<any[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);
    try {
      const [statsRes, actRes, trendRes, pieRes] = await Promise.all([
        adminApi.getDashboardStats(), // Automatically filters by dept for non-admins
        adminApi.getActivities(),
        adminApi.getMonthlyTrend(),
        adminApi.getLeaveDistribution(),
      ]);
      setStats(statsRes);
      if (actRes?.length) setActivities(actRes);
      if (trendRes?.length) setTrendData(trendRes);
      
    } catch (e) {
      console.error('Manager dashboard load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      adminApi.getActivities().then(res => {
        if (res?.length) setActivities(res);
      });
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const kpiCards: any[] = [
    {
      title: 'Total Team Members', value: stats?.totalEmployees.value ?? '...',
      sub: 'Active employees',
      icon: Users, accent: 'cyan',
    },
    {
      title: 'Present Today', value: stats?.presentToday.value ?? '...',
      sub: stats?.presentToday.subtext ?? 'Checked in',
      icon: UserCheck, accent: 'emerald',
    },
    {
      title: 'On Leave Today', value: stats?.onLeave.value ?? '...',
      sub: stats?.onLeave.subtext ?? 'Approved',
      icon: ClipboardList, accent: 'purple',
    },
    {
      title: 'Late Employees', value: stats?.lateToday.value ?? '...',
      sub: stats?.lateToday.subtext ?? 'Arrived late',
      icon: Clock, accent: 'amber',
    },
    {
      title: 'Pending Requests', value: stats?.pendingRequests.value ?? '...',
      sub: stats?.pendingRequests.subtext ?? 'Requires Review',
      icon: AlertCircle, accent: 'red',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-bold" style={{ color: '#f1f5f9' }}>Manager Dashboard</h2>
          <p className="text-[14px] mt-1" style={{ color: '#64748b' }}>
            Welcome back. Monitor your department's attendance and requests here.
          </p>
        </div>
        <button
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
          style={{ background: 'rgba(13,196,224,0.12)', border: '1px solid rgba(13,196,224,0.3)', color: C.cyan }}
        >
          <TrendingUp className="w-4 h-4" strokeWidth={2} />
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={2} />
          {loading ? '...' : (stats?.presentToday.value || 0)} Present
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map(card => <StatCard key={card.title} {...card} />)}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          className="lg:col-span-3 rounded-2xl p-6"
          style={{ background: C.card, border: `1px solid ${C.border}` }}
        >
          <div className="mb-4">
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Monthly Attendance Trend</h3>
            <p className="text-[12px] mt-0.5" style={{ color: C.textM }}>Department-wide attendance rates</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="cyanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#0dc4e0" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0dc4e0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#4a7aa0', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#4a7aa0', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#0dc4e0', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Area
                  type="monotone" dataKey="rate" stroke={C.cyan} strokeWidth={2.5}
                  fill="url(#cyanGrad)" dot={{ fill: C.cyan, r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: C.cyan, strokeWidth: 2, stroke: '#0c0e1a' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Attendance Activity Table (New match for Admin UI) */}
      <div
        className="rounded-2xl"
        style={{ background: C.card, border: `1px solid ${C.border}` }}
      >
        <div className="px-6 py-5" style={{ borderBottom: `1px solid ${C.border}` }}>
          <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Team Attendance Activity</h3>
          <p className="text-[12px] mt-0.5" style={{ color: C.textM }}>Real-time check-in status for your department</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {['Employee', 'Employee ID', 'Department', 'Status', 'Time In', 'Time Out', 'Hour'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-[12px] font-medium whitespace-nowrap" style={{ color: C.textM }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[14px]" style={{ color: C.textM }}>
                    No check-in activity recorded for today.
                  </td>
                </tr>
              ) : (
                activities.map((a: any, idx: number) => (
                  <tr
                    key={a.id || idx}
                    className="hover:bg-white/[0.02] transition-colors"
                    style={{ borderBottom: `1px solid ${C.border}` }}
                  >
                    <td className="px-6 py-4 text-[14px] font-semibold whitespace-nowrap" style={{ color: C.textH }}>
                      {a.employee || a.user || '—'}
                    </td>
                    <td className="px-6 py-4 text-[13px] whitespace-nowrap" style={{ color: C.textB }}>
                      {a.id || ''}
                    </td>
                    <td className="px-6 py-4 text-[13px] whitespace-nowrap" style={{ color: C.textB }}>
                      {a.department || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge type={a.status || 'Present'} />
                    </td>
                    <td className="px-6 py-4 text-[13px] whitespace-nowrap" style={{ color: C.textB }}>
                      {a.time_in || a.time || '—'}
                    </td>
                    <td className="px-6 py-4 text-[13px] whitespace-nowrap" style={{ color: C.textB }}>
                      {a.time_out || '—'}
                    </td>
                    <td className="px-6 py-4 text-[13px] whitespace-nowrap" style={{ color: C.textB }}>
                      {a.hour || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
