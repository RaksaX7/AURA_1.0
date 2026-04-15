import { useState, useEffect, useCallback } from 'react';
import { Sun, Clock, Sunset, Moon, Users, Plus, X, Loader2, Trash2, Check } from 'lucide-react';
import { shiftsApi } from '@/app/api/apiClient';

const C = {
  card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8',
  textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', amber: '#fbbf24',
  purple: '#c084fc', blue: '#60a5fa', red: '#f87171',
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Shift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  description?: string;
}

function shiftIcon(name: string) {
  const n = name?.toLowerCase() || '';
  if (n.includes('morning') || n.includes('early')) return { Icon: Sun,    color: C.amber,  bg: 'rgba(251,191,36,0.1)' };
  if (n.includes('evening') || n.includes('after'))  return { Icon: Sunset, color: C.purple, bg: 'rgba(192,132,252,0.1)' };
  if (n.includes('night'))                            return { Icon: Moon,   color: C.blue,   bg: 'rgba(96,165,250,0.1)' };
  return { Icon: Clock, color: C.cyan, bg: 'rgba(45,212,191,0.1)' };
}

function formatTime(t: string) {
  if (!t) return '';
  try {
    const [h, m] = t.split(':');
    const hour = parseInt(h);
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const hr = hour % 12 || 12;
    return `${hr}:${m} ${suffix}`;
  } catch { return t; }
}

const EMPTY_FORM = { name: '', start_time: '09:00', end_time: '17:00', description: '' };

export function AdminShiftManagement() {
  const [shifts, setShifts]         = useState<Shift[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting]     = useState<number | null>(null);

  const fetchShifts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await shiftsApi.list();
      setShifts(Array.isArray(res) ? res : (res.results ?? []));
    } catch {
      setShifts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchShifts(); }, [fetchShifts]);

  const handleCreate = async () => {
    if (!form.name || !form.start_time || !form.end_time) {
      alert('Name, start time, and end time are required.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await shiftsApi.create(form);
      setShifts(prev => [...prev, created]);
      setShowModal(false);
      setForm(EMPTY_FORM);
    } catch {
      alert('Failed to create shift.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this shift?')) return;
    setDeleting(id);
    try {
      await shiftsApi.delete(id);
      setShifts(prev => prev.filter(s => s.id !== id));
    } catch {
      alert('Failed to delete shift.');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[28px] font-bold text-white tracking-tight">Shift Management</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>
            Manage employee shift schedules and assignments
          </p>
        </div>
        <button
          onClick={() => { setForm(EMPTY_FORM); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
          style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: C.cyan }}>
          <Plus className="w-4 h-4" /> Add Shift
        </button>
      </div>

      {/* Shift Cards */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: C.cyan }} />
        </div>
      ) : shifts.length === 0 ? (
        <div className="text-center py-16 rounded-2xl" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" style={{ color: C.textM }} />
          <p className="text-[14px] font-medium" style={{ color: C.textM }}>No shifts configured yet.</p>
          <p className="text-[13px] mt-1" style={{ color: C.textM }}>Click "Add Shift" to create your first shift.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shifts.map(s => {
            const { Icon, color, bg } = shiftIcon(s.name);
            return (
              <div key={s.id} className="rounded-2xl p-5 space-y-4 group relative" style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <button
                  onClick={() => handleDelete(s.id)}
                  disabled={deleting === s.id}
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:bg-red-500/10 disabled:opacity-50"
                  style={{ border: '1px solid rgba(248,113,113,0.2)' }}>
                  {deleting === s.id
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: C.red }} />
                    : <Trash2 className="w-3.5 h-3.5" style={{ color: C.red }} />
                  }
                </button>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: bg }}>
                  <Icon className="w-5 h-5" style={{ color }} strokeWidth={1.8} />
                </div>
                <div>
                  <h4 className="text-[16px] font-bold" style={{ color: C.textH }}>{s.name}</h4>
                  <p className="text-[12px] mt-0.5" style={{ color: C.textM }}>
                    {formatTime(s.start_time)} – {formatTime(s.end_time)}
                  </p>
                  {s.description && (
                    <p className="text-[12px] mt-1" style={{ color: C.textM }}>{s.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color }}>
                  <Users className="w-4 h-4" strokeWidth={1.8} />
                  Shift Assigned
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Weekly Schedule (static display) */}
      <div className="rounded-2xl overflow-hidden" style={{ background: C.card, border: `1px solid ${C.border}` }}>
        <div className="px-6 py-5 flex items-center justify-between" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div>
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Weekly Schedule Overview</h3>
            <p className="text-[12px] mt-0.5" style={{ color: C.textM }}>Department shift assignments — current week</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.01)' }}>
                <th className="px-6 py-4 text-left text-[12px] font-medium w-36" style={{ color: C.textM }}>Department</th>
                {DAYS.map(d => (
                  <th key={d} className="px-4 py-4 text-left text-[12px] font-medium" style={{ color: C.textM }}>{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { dept: 'Engineering', shifts: ['Day', 'Day', 'Day', 'Day', 'Day', 'Off', 'Off'] },
                { dept: 'Support',     shifts: ['Day', 'Evening', 'Evening', 'Night', 'Night', 'Morning', 'Off'] },
                { dept: 'Security',    shifts: ['Night', 'Night', 'Morning', 'Morning', 'Evening', 'Evening', 'Night'] },
                { dept: 'HR',          shifts: ['Day', 'Day', 'Day', 'Day', 'Day', 'Off', 'Off'] },
                { dept: 'Finance',     shifts: ['Day', 'Day', 'Day', 'Day', 'Day', 'Off', 'Off'] },
              ].map(row => (
                <tr key={row.dept} className="hover:bg-white/[0.02]" style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td className="px-6 py-4 text-[14px] font-semibold" style={{ color: C.textH }}>{row.dept}</td>
                  {row.shifts.map((shift, i) => {
                    const colors: Record<string, string> = { Day: C.cyan, Evening: C.purple, Night: C.blue, Morning: C.amber, Off: C.textM };
                    const bgs: Record<string, string> = { Day: 'rgba(45,212,191,0.08)', Evening: 'rgba(192,132,252,0.08)', Night: 'rgba(96,165,250,0.08)', Morning: 'rgba(251,191,36,0.08)', Off: 'transparent' };
                    return (
                      <td key={i} className="px-4 py-4">
                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md border"
                          style={{ background: bgs[shift] || 'transparent', color: colors[shift] || C.textM, borderColor: shift === 'Off' ? 'transparent' : 'rgba(255,255,255,0.06)' }}>
                          {shift}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Shift Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="w-full max-w-md rounded-2xl shadow-2xl" style={{ background: '#0a101f', border: '1px solid #1e293b' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #1e293b' }}>
              <h3 className="text-white font-semibold">Create New Shift</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Shift Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Day Shift, Night Shift"
                  className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                  style={{ background: '#071424', border: '1px solid #1e293b' }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Start Time *</label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                    style={{ background: '#071424', border: '1px solid #1e293b' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">End Time *</label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                    style={{ background: '#071424', border: '1px solid #1e293b' }}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Description</label>
                <input
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Optional description"
                  className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                  style={{ background: '#071424', border: '1px solid #1e293b' }}
                />
              </div>
            </div>
            <div className="flex gap-3 px-6 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white transition-colors"
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.06)' }}>
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ background: C.cyan, color: '#0c0e1a' }}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {submitting ? 'Creating…' : 'Create Shift'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
