import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Plus, Timer, Clock, CheckCircle2, TrendingUp, Info, Zap, FileText, XCircle, X, Send, RefreshCw, AlertCircle } from 'lucide-react';
import apiClient, { overtimeApi } from '@/app/api/apiClient';
import { useAuth } from '@/app/context/AuthContext';
import { C, EmployeeSidebar, EmployeeBottomNav, EmployeePageHeader } from './index';

const CARD_BG = C.surface;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    dayName: days[d.getDay()],
    dayNum: String(d.getDate()),
    dateStr: `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`,
  };
}

function formatTime(t: string | null | undefined) {
  if (!t) return '—';
  // t is "HH:MM:SS"
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

function hoursLabel(h: number) {
  if (h === 0) return '0h';
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

const OT_CAP = 20; // monthly hour cap

// ─── New OTR Modal ────────────────────────────────────────────────────────────
interface NewOTRModalProps {
  onClose: () => void;
  onSuccess: () => void;
}
function NewOTRModal({ onClose, onSuccess }: NewOTRModalProps) {
  const [form, setForm] = useState({ date: '', start_time: '', end_time: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const computeHours = () => {
    if (!form.start_time || !form.end_time) return 0;
    const [sh, sm] = form.start_time.split(':').map(Number);
    const [eh, em] = form.end_time.split(':').map(Number);
    return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hours = computeHours();
    if (hours <= 0) { setError('End time must be after start time.'); return; }
    setSubmitting(true);
    setError('');
    try {
      await overtimeApi.requests.create({
        date: form.date,
        start_time: form.start_time + ':00',
        end_time: form.end_time + ':00',
        hours: parseFloat(hours.toFixed(2)),
        reason: form.reason,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const hours = computeHours();

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[430px] rounded-t-3xl p-6 flex flex-col gap-5" style={{ background: C.surface, border: `1px solid rgba(255,184,0,0.2)` }}>
        {/* Handle */}
        <div className="w-10 h-1 rounded-full mx-auto mb-1" style={{ background: 'rgba(255,255,255,0.15)' }} />

        <div className="flex items-center justify-between">
          <h3 className="text-[20px] font-extrabold text-white">New OT Request</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <X className="w-4 h-4 text-white/60" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Date */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>Date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
              className="w-full rounded-xl px-4 py-3 text-[14px] outline-none"
              style={{ background: C.surfaceAlt, border: '1px solid rgba(255,255,255,0.06)', color: C.textPrimary }}
            />
          </div>

          {/* Time range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>Start Time</label>
              <input
                type="time"
                required
                value={form.start_time}
                onChange={e => setForm({ ...form, start_time: e.target.value })}
                className="w-full rounded-xl px-4 py-3 text-[14px] outline-none"
                style={{ background: C.surfaceAlt, border: '1px solid rgba(255,255,255,0.06)', color: C.textPrimary }}
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>End Time</label>
              <input
                type="time"
                required
                value={form.end_time}
                onChange={e => setForm({ ...form, end_time: e.target.value })}
                className="w-full rounded-xl px-4 py-3 text-[14px] outline-none"
                style={{ background: C.surfaceAlt, border: '1px solid rgba(255,255,255,0.06)', color: C.textPrimary }}
              />
            </div>
          </div>

          {/* Duration preview */}
          {hours > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: 'rgba(255,184,0,0.08)', border: '1px solid rgba(255,184,0,0.2)' }}>
              <Clock className="w-4 h-4" style={{ color: C.amber }} />
              <span className="text-[13px] font-semibold" style={{ color: C.amber }}>{hoursLabel(hours)} overtime</span>
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-widest mb-2 block" style={{ color: C.textMuted }}>Reason</label>
            <textarea
              required
              placeholder="e.g. Sprint deadline — feature completion"
              value={form.reason}
              onChange={e => setForm({ ...form, reason: e.target.value })}
              className="w-full rounded-xl px-4 py-3 text-[14px] h-20 resize-none outline-none"
              style={{ background: C.surfaceAlt, border: '1px solid rgba(255,255,255,0.06)', color: C.textPrimary }}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <AlertCircle className="w-4 h-4 text-red-400" />
              <span className="text-[12px] text-red-400">{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-xl flex items-center justify-center gap-2 text-[15px] font-bold active:scale-95 transition-transform"
            style={{ background: `linear-gradient(90deg, #d97706, ${C.amber})`, color: '#001520', opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-4 h-4" />}
            {submitting ? 'Submitting…' : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export function EmployeeOvertime() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);

  // API state
  const [records, setRecords] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total_hours: 0, pending_count: 0, approved_count: 0, rejected_count: 0, monthly: '0h' });
  const [loading, setLoading] = useState(true);
  const [empId, setEmpId] = useState<number | null>(null);

  const userName = user?.first_name
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : user?.username || 'Employee';
  const userTitle = user?.department || 'Employee';

  const fetchData = async (id?: number) => {
    const eid = id ?? empId;
    if (!eid) return;
    try {
      const [reqRes, sumRes] = await Promise.all([
        overtimeApi.requests.myList(),
        overtimeApi.summary(eid),
      ]);
      const list = Array.isArray(reqRes) ? reqRes : reqRes.results ?? [];
      setRecords(list);
      setSummary(sumRes);
    } catch (err) {
      console.error('Failed to load overtime data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    apiClient.get('/employees/me/')
      .then(res => {
        const id = res.data.id;
        setEmpId(id);
        fetchData(id);
      })
      .catch(() => setLoading(false));
  }, [user]);

  // ─── Derived ────
  const approvedHours = summary.total_hours ?? 0;
  const capPct = Math.min((approvedHours / OT_CAP) * 100, 100);

  const FILTER_MAP: Record<string, string> = {
    'All': '',
    'Pending': 'PENDING',
    'Approved': 'APPROVED',
    'Rejected': 'REJECTED',
  };
  const filteredRecords = activeFilter === 'All'
    ? records
    : records.filter(r => r.status === FILTER_MAP[activeFilter]);

  return (
    <div className="min-h-screen w-full flex justify-center font-sans tracking-wide" style={{ background: '#000D1A' }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col pb-[80px]" style={{ background: C.bg }}>

        <EmployeeSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeRoute="/employee/overtime"
          onNavigate={navigate}
          userName={userName}
          userTitle={userTitle}
          onSignOut={() => { logout?.(); navigate('/login'); }}
        />

        <EmployeePageHeader subtitle="Overtime requests & approvals" onMenuOpen={() => setSidebarOpen(true)} />

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 flex flex-col gap-4">

          {/* Main Stats Card */}
          <div className="rounded-[20px] p-5 relative overflow-hidden" style={{ background: 'linear-gradient(145deg, rgba(25,20,10,0.7), rgba(15,10,5,0.9))', border: `1px solid rgba(255,184,0,0.2)` }}>
            <div className="absolute top-[-50px] right-[-50px] w-[150px] h-[150px] rounded-full blur-[60px] opacity-20 pointer-events-none" style={{ background: C.amber }} />

            <div className="flex items-start justify-between mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center border" style={{ background: 'rgba(255,184,0,0.1)', borderColor: 'rgba(255,184,0,0.2)' }}>
                  <Timer className="w-5 h-5" style={{ color: C.amber }} />
                </div>
                <div>
                  <h3 className="text-[17px] font-bold text-white">Overtime Requests</h3>
                  <p className="text-[12px] mt-0.5 text-white/50">{new Date().getFullYear()} OT tracking & approvals</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-bold text-white active:scale-95 transition-transform"
                style={{ background: `linear-gradient(90deg, #d97706, ${C.amber})`, boxShadow: '0 4px 12px rgba(245,158,11,0.3)' }}
              >
                <Plus className="w-4 h-4" />
                New OTR
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 relative z-10">
              <div className="flex flex-col items-center justify-center p-3 rounded-2xl border" style={{ background: 'rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.05)' }}>
                <Timer className="w-[16px] h-[16px] mb-2" style={{ color: C.amber }} />
                <span className="text-[20px] font-extrabold leading-none" style={{ color: C.amber }}>
                  {loading ? '—' : hoursLabel(approvedHours)}
                </span>
                <span className="text-[11px] mt-1 text-white/40 font-medium">Approved</span>
              </div>
              <div className="flex flex-col items-center justify-center p-3 rounded-2xl border" style={{ background: 'rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.05)' }}>
                <Info className="w-[16px] h-[16px] mb-2" style={{ color: C.cyan }} />
                <span className="text-[20px] font-extrabold leading-none" style={{ color: C.cyan }}>
                  {loading ? '—' : summary.pending_count}
                </span>
                <span className="text-[11px] mt-1 text-white/40 font-medium">Pending</span>
              </div>
              <div className="flex flex-col items-center justify-center p-3 rounded-2xl border" style={{ background: 'rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.05)' }}>
                <CheckCircle2 className="w-[16px] h-[16px] mb-2" style={{ color: C.green }} />
                <span className="text-[20px] font-extrabold leading-none" style={{ color: C.green }}>
                  {loading ? '—' : summary.approved_count}
                </span>
                <span className="text-[11px] mt-1 text-white/40 font-medium">Requests</span>
              </div>
            </div>
          </div>

          {/* Monthly OT Cap */}
          <div className="rounded-[16px] px-4 py-3 border flex flex-col justify-center" style={{ background: CARD_BG, borderColor: C.border }}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4" style={{ color: C.amber }} />
                <h4 className="text-[13px] font-bold text-white">Monthly OT Cap</h4>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-extrabold text-white">
                  {hoursLabel(approvedHours)} <span className="text-white/40 font-medium">/ {OT_CAP}h</span>
                </span>
                <TrendingUp className="w-3.5 h-3.5 text-white/40" />
              </div>
            </div>
            <div className="w-full h-[6px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${capPct}%`,
                  background: capPct >= 90
                    ? `linear-gradient(90deg, #ef4444, #dc2626)`
                    : `linear-gradient(90deg, #d97706, ${C.amber})`,
                  boxShadow: `0 0 8px rgba(245,158,11,0.5)`
                }}
              />
            </div>
          </div>

          {/* Segmented Filter */}
          <div className="flex items-center p-1.5 rounded-[16px] mb-1" style={{ background: CARD_BG, border: `1px solid ${C.border}` }}>
            {['All', 'Pending', 'Approved', 'Rejected'].map(tab => {
              const isActive = activeFilter === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  className="flex-1 py-1.5 text-[12px] font-bold rounded-[12px] transition-all"
                  style={{
                    background: isActive ? 'rgba(255,255,255,0.06)' : 'transparent',
                    color: isActive ? C.amber : 'rgba(255,255,255,0.3)',
                    border: isActive ? '1px solid rgba(245,158,11,0.3)' : '1px solid transparent'
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Requests List */}
          <div className="flex flex-col gap-3 pb-6">
            {loading && (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="rounded-[20px] h-[120px] animate-pulse" style={{ background: CARD_BG, border: `1px solid ${C.border}` }} />
                ))}
              </div>
            )}

            {!loading && filteredRecords.length === 0 && (
              <div className="flex flex-col items-center py-14 gap-3" style={{ color: C.textMuted }}>
                <Timer className="w-10 h-10 opacity-30" />
                <p className="text-[13px]">No {activeFilter.toLowerCase()} overtime requests.</p>
                {activeFilter === 'All' && (
                  <button
                    onClick={() => setShowModal(true)}
                    className="mt-2 flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold"
                    style={{ background: 'rgba(255,184,0,0.1)', color: C.amber, border: '1px solid rgba(255,184,0,0.2)' }}
                  >
                    <Plus className="w-4 h-4" /> Submit First Request
                  </button>
                )}
              </div>
            )}

            {!loading && filteredRecords.map((req: any) => {
              const isApproved = req.status === 'APPROVED';
              const isPending  = req.status === 'PENDING';
              const isRejected = req.status === 'REJECTED';
              const fmt = formatDate(req.date);
              const startFmt = formatTime(req.start_time);
              const endFmt   = formatTime(req.end_time);
              const borderColor = isPending ? 'rgba(0,209,255,0.15)' : C.border;

              return (
                <div
                  key={req.id}
                  className="rounded-[20px] p-4 flex flex-col border"
                  style={{ background: CARD_BG, borderColor }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex gap-4">
                      {/* Date Circle */}
                      <div
                        className="w-12 h-12 rounded-full flex flex-col items-center justify-center shrink-0 border"
                        style={{
                          background: 'rgba(255,255,255,0.03)',
                          borderColor: isApproved ? 'rgba(74,222,128,0.3)' : isPending ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.3)'
                        }}
                      >
                        <span className="text-[9px] font-bold text-white/50 tracking-wider">{fmt.dayName}</span>
                        <span className="text-[16px] font-extrabold mt-[-2px]" style={{ color: isApproved ? C.green : isPending ? C.amber : '#ef4444' }}>
                          {fmt.dayNum}
                        </span>
                      </div>

                      <div className="flex flex-col justify-center">
                        <h4 className="text-[15px] font-extrabold text-white mb-0.5">{fmt.dateStr}</h4>
                        <p className="text-[12px] text-white/40">{startFmt} — {endFmt}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 mt-0.5">
                      {/* Status Badge */}
                      {isApproved && (
                        <div className="flex items-center gap-1.5 pl-2 pr-3 py-1 rounded-full border bg-green-500/10" style={{ borderColor: 'rgba(74,222,128,0.3)' }}>
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                          <span className="text-[11px] font-bold text-green-400">Approved</span>
                        </div>
                      )}
                      {isPending && (
                        <div className="flex items-center gap-1.5 pl-2 pr-3 py-1 rounded-full border bg-amber-500/10" style={{ borderColor: 'rgba(245,158,11,0.3)' }}>
                          <Info className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[11px] font-bold text-amber-400">Pending</span>
                        </div>
                      )}
                      {isRejected && (
                        <div className="flex items-center gap-1.5 pl-2 pr-3 py-1 rounded-full border bg-red-500/10" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                          <XCircle className="w-3.5 h-3.5 text-red-400" />
                          <span className="text-[11px] font-bold text-red-400">Rejected</span>
                        </div>
                      )}
                      {/* Duration Pill */}
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 border border-white/5 text-white/40">
                        <Clock className="w-3 h-3" />
                        <span className="text-[10px] font-semibold">{req.hours}h</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/5">
                    <p className="text-[12px] text-white/50 mb-1.5">
                      <FileText className="w-3.5 h-3.5 inline mr-1.5 opacity-60 relative top-[-1px]" />
                      {req.reason || 'No reason provided'}
                    </p>
                    {req.approved_by && (
                      <p className="text-[11px] text-white/30 ml-5">
                        Approved by <span className="text-white/60 font-medium">{req.approved_by}</span>
                      </p>
                    )}
                    {req.rejection_reason && (
                      <p className="text-[11px] text-red-400/60 ml-5 mt-0.5">
                        Reason: {req.rejection_reason}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <EmployeeBottomNav activeTab="home" onTabChange={(_, path) => navigate(path)} />

        {/* New OTR Modal */}
        {showModal && (
          <NewOTRModal
            onClose={() => setShowModal(false)}
            onSuccess={() => empId && fetchData(empId)}
          />
        )}
      </div>
    </div>
  );
}
