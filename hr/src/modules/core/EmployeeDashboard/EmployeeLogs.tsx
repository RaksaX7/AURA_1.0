import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, TrendingUp, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';
import apiClient from '@/app/api/apiClient';
import { C, EmployeeSidebar, EmployeeBottomNav, EmployeePageHeader } from './index';
import { safeFormatDate } from '@/app/utils/dateUtils';


interface LogEntry {
  date: string;
  dayLabel: string;
  checkIn: string;
  checkOut: string;
  duration: string;
  status: 'On time' | 'Late' | 'Leave' | 'Absent' | 'In Progress';
  lateBy?: string;
}

const maxHours = 12;

function StatusPill({ status, lateBy }: { status: LogEntry['status']; lateBy?: string }) {
  const map: Record<string, { color: string; bg: string; label: string }> = {
    'On time':    { color: C.green, bg: C.greenDim, label: 'On time' },
    'In Progress':{ color: C.cyan,  bg: C.cyanDim,  label: 'In Progress' },
    'Late':       { color: C.amber, bg: C.amberDim, label: lateBy || 'Late' },
    'Leave':      { color: '#C084FC', bg: 'rgba(192,132,252,0.15)', label: 'Sick Leave' },
    'Absent':     { color: '#EF4444', bg: 'rgba(239,68,68,0.15)', label: 'Absent' },
  };
  const s = map[status] || map['On time'];
  return (
    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap" style={{ color: s.color, background: s.bg }}>
      {s.label}
    </span>
  );
}

export function EmployeeLogs() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [stats, setStats] = useState({ present: 0, late: 0, absent: 0, avgHrs: '0h', rate: '0%' });
  const [weekBars, setWeekBars] = useState<any[]>([
    { day: 'Mon', hours: 0 }, { day: 'Tue', hours: 0 }, { day: 'Wed', hours: 0 }, { day: 'Thu', hours: 0 }, { day: 'Fri', hours: 0 }
  ]);

  useEffect(() => {
    if (!user) return;
    
    const fetchLogs = async () => {
      try {
        const profileRes = await apiClient.get('/employees/me/');
        const empId = profileRes.data?.id;
        if (!empId) return;

        const res = await apiClient.get(`/attendance/?employee=${empId}`);
        const data = Array.isArray(res.data) ? res.data : res.data.results || [];
        setAttendanceRecords(data);

        // Process Stats
        const presentCount = data.filter((r: any) => r.status === 'PRESENT' || r.status === 'LATE').length;
        const lateCount = data.filter((r: any) => r.status === 'LATE').length;
        const absentCount = data.filter((r: any) => r.status === 'ABSENT').length;
        
        // Calculate weekday hours for chart
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
        const today = new Date();
        const currentDayOfWeek = today.getDay(); // 0 is Sunday, 1 is Monday...
        const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
        
        const monday = new Date(today);
        monday.setDate(today.getDate() + diffToMonday);

        const currentWeekBars = days.map((dayLabel, index) => {
          const targetDate = new Date(monday);
          targetDate.setDate(monday.getDate() + index);
          
          // Format as YYYY-MM-DD safely
          const dateStr = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;
          const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          
          const rec = data.find((r: any) => r.date === dateStr);
          let hours = 0;
          if (rec?.work_hours) {
            const hMatch = rec.work_hours.match(/(\d+)h/);
            const mMatch = rec.work_hours.match(/(\d+)m/);
            hours = (hMatch ? parseInt(hMatch[1]) : 0) + (mMatch ? parseInt(mMatch[1])/60 : 0);
          }
          return { day: dayLabel, hours: Math.round(hours * 10) / 10, active: dateStr === todayStr };
        });
        setWeekBars(currentWeekBars);

        setStats({
          present: presentCount,
          late: lateCount,
          absent: absentCount,
          avgHrs: presentCount > 0 ? (data.reduce((acc: number, r: any) => {
             if (!r.work_hours) return acc;
             const h = parseInt(r.work_hours.split('h')[0]) || 0;
             return acc + h;
          }, 0) / presentCount).toFixed(1) + 'h' : '0h',
          rate: data.length > 0 ? Math.round((presentCount / data.length) * 100) + '%' : '0%'
        });
      } catch (err) {
        console.error('Failed to fetch logs', err);
      }
    };
    fetchLogs();
  }, [user]);

  const userName = user?.first_name
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : user?.username || 'Alex';
  const userTitle = user?.department || 'Employee';

  const formatStatus = (s: string) => {
    if (s === 'PRESENT') return 'On time';
    if (s === 'LATE') return 'Late';
    if (s === 'LEAVE') return 'Leave';
    if (s === 'ABSENT') return 'Absent';
    return 'In Progress';
  };
  return (
    <div className="min-h-screen w-full flex justify-center font-sans" style={{ background: '#000D1A' }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col pb-[80px]" style={{ background: C.bg }}>

        <EmployeeSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeRoute="/employee/logs"
          onNavigate={navigate}
          userName={userName}
          userTitle={userTitle}
          onSignOut={() => { logout?.(); navigate('/login'); }}
        />

        <EmployeePageHeader subtitle="Your recent activity" onMenuOpen={() => setSidebarOpen(true)} />

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 flex flex-col gap-3">

          <div className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[16px] font-bold" style={{ color: C.textPrimary }}>{new Date().toLocaleString('default', { month: 'long' })} {new Date().getFullYear()}</h3>
                <p className="text-[12px]" style={{ color: C.textMuted }}>Attendance Summary</p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full" style={{ background: C.cyanDim, border: `1px solid ${C.cyanBorder}` }}>
                <TrendingUp className="w-3.5 h-3.5" style={{ color: C.cyan }} />
                <span className="text-[12px] font-bold" style={{ color: C.cyan }}>{stats.rate}</span>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Present', value: String(stats.present), color: C.cyan },
                { label: 'Late', value: String(stats.late), color: C.amber },
                { label: 'Absent', value: String(stats.absent), color: '#EF4444' },
                { label: 'Avg Hrs', value: stats.avgHrs, color: C.purple },
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center py-3 rounded-xl" style={{ background: C.surfaceAlt }}>
                  <span className="text-[18px] font-bold leading-none" style={{ color: item.color }}>{item.value}</span>
                  <span className="text-[10px] mt-1" style={{ color: C.textMuted }}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* This Week Bar Chart */}
          <div className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[15px] font-bold" style={{ color: C.textPrimary }}>This Week</h3>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" style={{ color: C.textMuted }} />
                <span className="text-[12px]" style={{ color: C.textMuted }}>Hours worked</span>
              </div>
            </div>

            {/* Day labels at top */}
            <div className="grid grid-cols-5 gap-2 mb-2">
              {weekBars.map((b) => (
                <div key={b.day} className="flex justify-center">
                  <span
                    className="text-[12px] font-semibold px-2.5 py-0.5 rounded-full"
                    style={{
                      color: b.active ? '#001520' : C.textMuted,
                      background: b.active ? C.cyan : 'transparent',
                    }}
                  >
                    {b.day}
                  </span>
                </div>
              ))}
            </div>

            {/* Bar chart */}
            <div className="grid grid-cols-5 gap-2 items-end" style={{ height: 100 }}>
              {weekBars.map((b) => {
                const pct = b.hours / maxHours;
                const barH = Math.max(pct * 90, b.hours === 0 ? 0 : 4);
                return (
                  <div key={b.day} className="flex flex-col items-center justify-end" style={{ height: 90 }}>
                    <div
                      className="w-full rounded-t-lg"
                      style={{
                        height: barH,
                        background: b.active
                          ? `linear-gradient(180deg, ${C.cyan}, #007A99)`
                          : b.hours === 0
                            ? 'rgba(255,255,255,0.05)'
                            : 'rgba(0,209,255,0.35)',
                        boxShadow: b.active ? `0 0 12px rgba(0,209,255,0.4)` : 'none',
                        minHeight: b.hours === 0 ? 0 : 4,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Y labels */}
            <div className="grid grid-cols-5 gap-2 mt-1">
              {weekBars.map((b) => (
                <div key={b.day} className="flex justify-center">
                  <span className="text-[10px]" style={{ color: b.hours === 0 ? C.textMuted + '50' : C.textMuted }}>
                    {b.hours === 0 ? '—' : `${b.hours}h`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Logs */}
          <div>
            <h3 className="text-[16px] font-bold mb-3" style={{ color: C.textPrimary }}>Daily Logs</h3>
            <div className="flex flex-col gap-2.5 pb-2">
              {attendanceRecords.length === 0 && (
                <div className="text-center py-10" style={{ color: C.textMuted }}>
                  <p className="text-[14px]">No attendance records found</p>
                </div>
              )}
              {attendanceRecords.map((log, i) => {
                const displayStatus = formatStatus(log.status);
                const checkInStr = log.check_in_time ? new Date(`2000-01-01T${log.check_in_time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
                const checkOutStr = log.check_out_time ? new Date(`2000-01-01T${log.check_out_time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
                
                return (
                  <div
                    key={i}
                    className="rounded-2xl px-4 py-3.5"
                    style={{ background: C.surface, border: `1px solid ${C.border}` }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            background: displayStatus === 'In Progress' ? C.cyanDim : log.status === 'LEAVE' ? 'rgba(192,132,252,0.12)' : C.surfaceAlt,
                          }}
                        >
                          {displayStatus === 'In Progress' && <CheckCircle2 className="w-4 h-4" style={{ color: C.cyan }} strokeWidth={2.5} />}
                          {log.status === 'PRESENT' && <CheckCircle2 className="w-4 h-4" style={{ color: C.green }} strokeWidth={2.5} />}
                          {log.status === 'LATE' && <AlertCircle className="w-4 h-4" style={{ color: C.amber }} strokeWidth={2.5} />}
                          {log.status === 'LEAVE' && <span style={{ fontSize: 14 }}>🏖</span>}
                          {log.status === 'ABSENT' && <AlertCircle className="w-4 h-4" style={{ color: '#EF4444' }} strokeWidth={2.5} />}
                        </div>
                        <div>
                          <p className="text-[14px] font-bold" style={{ color: C.textPrimary }}>{safeFormatDate(log.date, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                          <p className="text-[12px]" style={{ color: C.textMuted }}>
                            {checkInStr} {checkOutStr !== '—' ? `→ ${checkOutStr}` : '→ —'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <StatusPill status={displayStatus as any} />
                        <p className="text-[12px] font-semibold mt-1" style={{ color: displayStatus === 'In Progress' ? C.cyan : C.textSecondary }}>
                          {log.work_hours || '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <EmployeeBottomNav
          activeTab="logs"
          onTabChange={(_, path) => navigate(path)}
        />
      </div>
    </div>
  );
}
