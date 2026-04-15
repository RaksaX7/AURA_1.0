import { useState, useEffect, useCallback } from 'react';
import { Download, Filter, Search, UserCheck, Clock, UserX, CalendarClock, AlertTriangle, Loader2, Plus } from 'lucide-react';
import { StatusBadge } from '@/app/components/StatusBadge';
import { StatCard } from '@/app/components/StatCard';
import { adminApi } from '@/app/api/adminApi';
import { safeFormatDate } from '@/app/utils/dateUtils';


const CARD_BG = '#0a101f';
const BORDER  = 'rgba(255,255,255,0.06)';

const DEPTS    = ['All', 'Engineering', 'Marketing', 'HR', 'Finance', 'Operations', 'Sales'];
const STATUSES = ['All', 'PRESENT', 'LATE', 'ABSENT', 'LEAVE'];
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
            <p className="text-xs mt-0.5" style={{ color: '#4a7aa0' }}>This action cannot be undone.</p>
          </div>
        </div>
        <p className="text-slate-400 text-sm mb-6">
          Delete attendance record for <span className="text-white font-medium">{name}</span>?
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400"
            style={{ background: '#071424', border: `1px solid ${BORDER}` }}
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

import { AddAttendanceModal } from '@/app/components/AddAttendanceModal';

// ─── Format Helpers ──────────────────────────────────────────────
function getHoursDiff(inTime?: string, outTime?: string) {
  if (!inTime || !outTime) return '—';
  try {
    const [inH, inM] = inTime.split(':').map(Number);
    const [outH, outM] = outTime.split(':').map(Number);
    let diffMins = (outH * 60 + outM) - (inH * 60 + inM);
    if (diffMins < 0) diffMins += 24 * 60; // handle edge cases although unlikely here
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    return `${h}h ${m.toString().padStart(2, '0')}m`;
  } catch {
    return '—';
  }
}

// Removed local formatDate in favor of centralized utils


export function Attendance() {
  const todayStr = new Date().toISOString().split('T')[0];
  const [records, setRecords] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [dept, setDept]       = useState('All');
  const [status, setStatus]   = useState('All');
  const [date, setDate]       = useState(todayStr);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let params = `?date=${date}`;
      if (search) params += `&search=${search}`;
      if (dept !== 'All') params += `&department=${dept}`;
      if (status !== 'All') params += `&status=${status}`;

      const [recordsData, summaryData] = await Promise.all([
        adminApi.attendanceManagement.list(params),
        adminApi.attendanceManagement.summary(`?date=${date}`),
      ]);

      setRecords(Array.isArray(recordsData) ? recordsData : recordsData.results || []);
      setSummary(summaryData);
    } catch (err) {
      console.error('Failed to fetch attendance:', err);
    } finally {
      setLoading(false);
    }
  }, [search, dept, status, date]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex flex-col">
          <div className="text-white text-[28px] font-bold tracking-tight">Attendance Records</div>
          <p className="text-[14px] mt-1" style={{ color: '#64748b' }}>
            Daily attendance tracking and time management
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #0ea5e9, #2563eb)', color: '#fff' }}
          >
            <Plus className="w-[16px] h-[16px]" />
            Add Manual Entry
          </button>
          
          <div className="relative">
            <CalendarClock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[16px] h-[16px]" style={{ color: '#64748b' }} />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="pl-[36px] pr-4 py-2 rounded-xl text-[14px] font-medium transition-all cursor-pointer focus:outline-none"
              style={{ background: '#111827', border: `1px solid ${BORDER}`, color: '#94a3b8', colorScheme: 'dark' }}
            />
          </div>
          <button
            onClick={async () => {
              try {
                const blob = await adminApi.attendanceManagement.export(`?date=${date}`);
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `attendance_${date}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              } catch (err) { alert('Export failed'); }
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium transition-all hover:brightness-110"
            style={{ background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.2)', color: '#2dd4bf' }}
          >
            <Download className="w-[16px] h-[16px]" />
            Export CSV
          </button>
        </div>
      </div>

      <AddAttendanceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchData}
      />

      {/* Stats - Interactive StatCards with large icons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="PRESENT" value={summary?.present_today || summary?.present || 0} accent="emerald" icon={UserCheck} />
        <StatCard title="ABSENT" value={summary?.absent_today || summary?.absent || 0} accent="red" icon={UserX} />
        <StatCard title="LATE" value={summary?.late_today || summary?.late || 0} accent="amber" icon={Clock} />
        <StatCard title="ON LEAVE" value={summary?.on_leave_today || summary?.leave || 0} accent="purple" icon={CalendarClock} />
      </div>

      {/* Table Section */}
      <div className="rounded-2xl overflow-hidden relative" style={{ background: '#111827', border: `1px solid ${BORDER}` }}>
        
        {/* Table Header Row */}
        <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <h3 className="text-white font-bold text-[15px]">
            Today's Attendance — {safeFormatDate(date)}

          </h3>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[15px] h-[15px]" style={{ color: '#64748b' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search..."
                className="pl-[36px] pr-4 py-2 text-[13px] rounded-xl focus:outline-none transition-all placeholder:text-slate-500"
                style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`, color: '#f8fafc', width: 200 }}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4" style={{ color: '#64748b' }} />
              <select
                value={dept}
                onChange={e => setDept(e.target.value)}
                className="px-3 py-2 text-[13px] rounded-xl focus:outline-none transition-all"
                style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`, color: '#f8fafc' }}
              >
                {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="px-3 py-2 text-[13px] rounded-xl focus:outline-none transition-all"
                style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`, color: '#f8fafc' }}
              >
                {STATUSES.map(s => <option key={s} value={s}>{s === 'LEAVE' ? 'ON LEAVE' : s}</option>)}
              </select>
            </div>
          </div>
        </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden relative" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        {loading && (
          <div className="absolute inset-0 bg-[#111827]/50 flex items-center justify-center z-10 backdrop-blur-sm">
            <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                {['Employee', 'Department', 'Date', 'Check-In', 'Check-Out', 'Break', 'Hours', 'Status'].map(h => (
                  <th key={h} className="px-5 py-3 text-[13px] font-medium" style={{ color: '#64748b' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.length === 0 && !loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-20">
                    <div className="flex flex-col items-center gap-3">
                      <UserX className="w-10 h-10 text-slate-700" />
                      <p className="text-slate-500 font-medium">No records found for the current selection.</p>
                    </div>
                  </td>
                </tr>
              ) : records.map((rec, i) => (
                <tr
                  key={rec.id}
                  className="hover:bg-white/[0.02] transition-colors"
                  style={{ borderTop: `1px solid ${BORDER}` }}
                >
                  <td className="px-5 py-4">
                    <div className="flex flex-col">
                      <p className="text-white text-[14px] font-medium">{rec.employee_name || (rec.employee?.user?.first_name ? `${rec.employee.user.first_name} ${rec.employee.user.last_name || ''}` : 'Generic Employee')}</p>
                      <p className="text-[11px] mt-1 font-mono" style={{ color: '#06b6d4' }}>{rec.employee_id || '-'}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[14px]" style={{ color: '#94a3b8' }}>{rec.employee?.department || rec.department || '—'}</td>
                  <td className="px-5 py-4 text-[14px]" style={{ color: '#94a3b8' }}>{safeFormatDate(rec.date)}</td>

                  <td className="px-5 py-4 text-[14px] font-medium text-white">
                    {rec.check_in_time ? `${rec.check_in_time.slice(0,5)}` : '—'}
                  </td>
                  <td className="px-5 py-4 text-[14px] font-medium text-white">
                    {rec.check_out_time ? `${rec.check_out_time.slice(0,5)}` : '—'}
                  </td>
                  <td className="px-5 py-4 text-[14px]" style={{ color: '#94a3b8' }}>
                    {rec.break_time || '—'}
                  </td>
                  <td className="px-5 py-4 text-[14px]" style={{ color: '#94a3b8' }}>
                    {rec.work_hours || getHoursDiff(rec.check_in_time, rec.check_out_time) || '—'}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={rec.status} showDot />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </div>
  );
}
