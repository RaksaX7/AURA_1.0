import { useState, useEffect } from 'react';
import { BarChart3, TrendingDown, Clock, Download, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import apiClient from '@/app/api/apiClient';

// ─── Design Tokens ──────────────────────────────────────────────────
const C = {
  appBg:     '#0B1120',
  border:    '#1E293B',
  cyan:      '#00C9A7',
  textMuted: '#94A3B8',
  textBody:  '#CBD5E1',
  textHead:  '#FFFFFF',
  card:      '#0F1929',
  amber:     '#F59E0B',
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl p-4 text-[13px] shadow-lg" style={{ background: '#0B1120', border: `1px solid ${C.border}`, color: C.textHead }}>
      <div className="font-semibold mb-2 text-[14px] text-white text-center">Week {label}</div>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center justify-between gap-4 mt-1">
          <span style={{ color: C.textMuted }}>{p.name}</span>
          <span className="font-medium" style={{ color: p.color }}>{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export function ManagerReports() {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    // Mocking a year's worth of weekly data
    const mockData = Array.from({ length: 12 }).map((_, i) => ({
      week: i + 1,
      present: 80 + Math.floor(Math.random() * 15),
      late: Math.floor(Math.random() * 10),
      absent: Math.floor(Math.random() * 5),
    }));
    setData(mockData);
  }, []);

  const stats = [
    { label: 'Avg Absenteeism', value: '2.4%', icon: TrendingDown, color: '#00C9A7', bg: 'rgba(0,201,167,0.1)' },
    { label: 'Overtime Hours', value: '142h', icon: Clock, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
    { label: 'Generated Reports', value: '18', icon: FileText, color: '#00C9A7', bg: 'rgba(0,201,167,0.1)' },
  ];

  const reports = [
    { title: 'Q1 2026 Attendance Summary', date: 'Mar 31, 2026', size: '2.4 MB', type: 'PDF' },
    { title: 'February Timesheet Export', date: 'Feb 28, 2026', size: '1.1 MB', type: 'CSV' },
    { title: 'Leave Balance Audit - 2025', date: 'Jan 15, 2026', size: '4.8 MB', type: 'XLSX' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {stats.map(s => (
          <div key={s.label} className="flex items-center gap-4 p-5 rounded-2xl" style={{ background: C.card }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: s.bg }}>
              <s.icon className="w-6 h-6" style={{ color: s.color }} strokeWidth={1.8} />
            </div>
            <div>
              <div className="text-[13px] font-medium uppercase tracking-wide" style={{ color: C.textMuted }}>{s.label}</div>
              <div className="text-[26px] font-bold leading-none mt-1" style={{ color: C.textHead }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="xl:col-span-2 rounded-2xl p-6" style={{ background: C.card }}>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-[16px] font-bold" style={{ color: C.textHead }}>12-Week Attendance Comparison</h2>
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold transition-all hover:bg-white/[0.04]" style={{ border: `1px solid ${C.border}`, color: C.textHead }}>
              <Download className="w-4 h-4" /> Export Data
            </button>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barSize={12} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                <XAxis dataKey="week" tick={{ fill: C.textMuted, fontSize: 12 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis tick={{ fill: C.textMuted, fontSize: 12 }} axisLine={false} tickLine={false} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 13, color: '#94A3B8', paddingTop: 20 }} iconType="circle" iconSize={8} />
                <Bar dataKey="present" name="Present" fill="#00C9A7" radius={[4,4,0,0]} />
                <Bar dataKey="late" name="Late" fill="#F59E0B" radius={[4,4,0,0]} />
                <Bar dataKey="absent" name="Absent" fill="#EF4444" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Saved Reports List */}
        <div className="rounded-2xl p-6 flex flex-col" style={{ background: C.card }}>
          <h2 className="text-[16px] font-bold mb-6" style={{ color: C.textHead }}>Saved Reports Library</h2>
          <div className="space-y-4 flex-1">
            {reports.map((r, i) => (
              <div key={i} className="group p-4 rounded-xl transition-all hover:bg-white/[0.03] cursor-pointer" style={{ border: `1px solid ${C.border}` }}>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 font-bold text-[11px]" style={{ background: 'rgba(6,182,212,0.1)', color: '#06B6D4' }}>
                    {r.type}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[14px] font-bold truncate group-hover:text-[#00C9A7] transition-colors" style={{ color: C.textHead }}>{r.title}</h3>
                    <div className="flex items-center gap-3 mt-1 text-[12px]" style={{ color: C.textMuted }}>
                      <span>{r.date}</span>
                      <span>•</span>
                      <span>{r.size}</span>
                    </div>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <Download className="w-4 h-4" style={{ color: C.cyan }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-6 py-3 rounded-xl text-[14px] font-bold transition-all hover:bg-white/[0.04]" style={{ border: `1px dashed ${C.textMuted}`, color: C.textHead }}>
            Generate New Report
          </button>
        </div>
      </div>
    </div>
  );
}
