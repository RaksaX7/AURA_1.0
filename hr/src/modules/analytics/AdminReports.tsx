import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, Clock, Users, AlertTriangle, Download } from 'lucide-react';
import { StatCard } from '@/app/components/StatCard';
import { adminApi } from '@/app/api/adminApi';
import { reportsApi, attendanceApi } from '@/app/api/apiClient';
import { useState, useEffect } from 'react';

const C = { card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8', textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', amber: '#fbbf24', red: '#f87171', purple: '#c084fc', blue: '#60a5fa' };

const BAR_DATA = [
  { m: 'Apr', Present: 78, Absent: 8, Late: 5 },
  { m: 'May', Present: 84, Absent: 6, Late: 4 },
  { m: 'Jun', Present: 90, Absent: 4, Late: 3 },
  { m: 'Jul', Present: 88, Absent: 5, Late: 4 },
  { m: 'Aug', Present: 92, Absent: 3, Late: 3 },
  { m: 'Sep', Present: 85, Absent: 7, Late: 5 },
  { m: 'Oct', Present: 87, Absent: 6, Late: 4 },
  { m: 'Nov', Present: 90, Absent: 4, Late: 3 },
  { m: 'Dec', Present: 88, Absent: 5, Late: 4 },
  { m: 'Jan', Present: 82, Absent: 8, Late: 6 },
  { m: 'Feb', Present: 85, Absent: 6, Late: 5 },
  { m: 'Mar', Present: 80, Absent: 9, Late: 7 },
];

const DEPT_RATES = [
  { dept: 'Engineering', rate: 92, color: C.cyan },
  { dept: 'Marketing',   rate: 85, color: C.green },
  { dept: 'HR',          rate: 96, color: C.purple },
  { dept: 'Finance',     rate: 88, color: C.amber },
  { dept: 'Design',      rate: 91, color: C.blue },
  { dept: 'Sales',       rate: 79, color: C.red },
];

export function AdminReports() {
  const [absentList, setAbsentList]   = useState<any[]>([]);
  const [kpis, setKpis]               = useState<any>(null);
  const [deptRates, setDeptRates]     = useState<any[]>(DEPT_RATES);
  const [exporting, setExporting]     = useState(false);

  useEffect(() => {
    adminApi.getDailyAbsenceReport().then(data => setAbsentList(data));
    adminApi.getDashboardStats().then(stats => setKpis(stats));
    reportsApi.deptPerformance().then(data => {
      if (Array.isArray(data) && data.length > 0) {
        setDeptRates(data.map((d: any, i: number) => ({
          dept: d.dept,
          rate: d.attendance ?? 0,
          color: Object.values({ cyan: '#2dd4bf', green: '#4ade80', purple: '#c084fc', amber: '#fbbf24', blue: '#60a5fa', red: '#f87171' })[i % 6] as string,
        })));
      }
    }).catch(() => {});
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await attendanceApi.export();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance_report.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { alert('Export failed.'); }
    finally { setExporting(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[28px] font-bold text-white tracking-tight">Analytics &amp; Reports</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>Comprehensive workforce insights and performance metrics</p>
        </div>
        <button onClick={handleExport} disabled={exporting}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80 disabled:opacity-60"
          style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: C.textH }}>
          <Download className="w-4 h-4" style={{ color: '#2dd4bf' }} />
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="AVG ATTENDANCE RATE" value={kpis ? `${Math.round(kpis.presentToday?.value / Math.max(kpis.totalEmployees?.value, 1) * 100)}%` : '—'} sub={<span style={{ color: '#4ade80' }}>Live today</span>} accent="cyan" icon={TrendingUp} />
        <StatCard title="TOTAL EMPLOYEES" value={kpis?.totalEmployees?.value ?? '—'} sub={<span style={{ color: '#4ade80' }}>Active staff</span>} accent="purple" icon={Users} />
        <StatCard title="LATE ARRIVALS"  value={kpis?.lateToday?.value ?? '—'} sub={<span style={{ color: '#f87171' }}>Today</span>} accent="amber" icon={AlertTriangle} />
        <StatCard title="ON LEAVE TODAY" value={kpis?.onLeave?.value ?? '—'} sub={<span style={{ color: '#c084fc' }}>Approved</span>} accent="purple" icon={Clock} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart */}
        <div className="lg:col-span-2 rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <h3 className="text-[16px] font-bold mb-1" style={{ color: C.textH }}>Monthly Attendance Breakdown</h3>
          <p className="text-[12px] mb-4" style={{ color: C.textM }}>Present vs Absent vs Late — Last 12 months</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={BAR_DATA} margin={{ top: 4, right: 8, bottom: 0, left: -20 }} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="m" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.02)' }} contentStyle={{ background: '#0f172a', border: `1px solid ${C.border}`, borderRadius: 12, color: '#f1f5f9' }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8', paddingTop: 16 }} />
              <Bar dataKey="Present" fill={C.cyan} radius={[2, 2, 0, 0]} />
              <Bar dataKey="Absent"  fill={C.red} radius={[2, 2, 0, 0]} />
              <Bar dataKey="Late"    fill={C.amber} radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Dept rates */}
        <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <h3 className="text-[16px] font-bold mb-1" style={{ color: C.textH }}>Dept. Attendance Rate</h3>
          <p className="text-[12px] mb-5" style={{ color: C.textM }}>Current month average</p>
          <div className="space-y-4">
            {deptRates.map(d => (
              <div key={d.dept}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[13px]" style={{ color: C.textB }}>{d.dept}</span>
                  <span className="text-[13px] font-semibold" style={{ color: d.color }}>{d.rate}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <div className="h-full rounded-full" style={{ width: `${d.rate}%`, background: d.color, boxShadow: `0 0 8px ${d.color}40` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Daily Absence Report Table */}
      <div className="rounded-2xl mt-6 p-6" style={{ background: C.card, border: `1px solid ${C.border}` }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Daily Absence Report</h3>
            <p className="text-[12px] mt-0.5" style={{ color: C.textM }}>List of employees marked absent today</p>
          </div>
          <span className="px-3 py-1 text-[12px] font-semibold rounded-full" style={{ background: 'rgba(248,113,113,0.1)', color: C.red }}>
            {absentList.length} Absent
          </span>
        </div>
        
        {absentList.length === 0 ? (
          <div className="text-center py-8 text-[13px]" style={{ color: C.textM }}>
            No absences recorded today. Everyone is present!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  <th className="px-4 py-3 text-left text-[12px] font-medium" style={{ color: C.textM }}>Employee ID</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium" style={{ color: C.textM }}>Name</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium" style={{ color: C.textM }}>Department</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium" style={{ color: C.textM }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {absentList.map((emp, i) => (
                  <tr key={i} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td className="px-4 py-3 text-[13px] font-semibold" style={{ color: C.cyan }}>{emp.employee_id || '-'}</td>
                    <td className="px-4 py-3 text-[14px] font-semibold" style={{ color: C.textH }}>{emp.name}</td>
                    <td className="px-4 py-3 text-[13px]" style={{ color: C.textB }}>{emp.department || 'Unassigned'}</td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgba(248,113,113,0.1)', color: C.red }}>
                        ABSENT
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
