import { useState, useEffect, useCallback } from 'react';
import { Calendar, Globe, Star, Tag, Plus, Gift, Trash2, Edit2, X, Loader2 } from 'lucide-react';
import { holidaysApi } from '@/app/api/apiClient';
import { StatCard } from '@/app/components/StatCard';
import { safeFormatDate } from '@/app/utils/dateUtils';


const C = {
  card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8',
  textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', amber: '#fbbf24',
  purple: '#c084fc', blue: '#60a5fa', red: '#f87171',
};

interface Holiday {
  id: number;
  name: string;
  date: string;
  holiday_type: string; // 'PUBLIC' | 'OPTIONAL' | 'COMPANY'
  description?: string;
  is_active?: boolean;
}

interface HolidayDisplay extends Holiday {
  month: string;
  day: number;
  displayDate: string;
  typeLabel: string;
}

const TYPE_META: Record<string, { color: string; bg: string; label: string; icon: typeof Globe }> = {
  PUBLIC:   { color: '#2dd4bf', bg: 'rgba(45,212,191,0.1)',  label: 'Public',   icon: Globe },
  OPTIONAL: { color: '#c084fc', bg: 'rgba(192,132,252,0.1)', label: 'Optional', icon: Star },
  COMPANY:  { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  label: 'Company',  icon: Tag },
};

function toDisplay(h: Holiday): HolidayDisplay {
  return {
    ...h,
    month: safeFormatDate(h.date, { month: 'short' }),
    day: h.date ? new Date(h.date).getDate() : 0,
    displayDate: safeFormatDate(h.date, { month: 'short', day: 'numeric', year: 'numeric' }),
    typeLabel: TYPE_META[h.holiday_type?.toUpperCase()]?.label || h.holiday_type,
  };
}

interface FormState { name: string; date: string; holiday_type: string; description: string }
const EMPTY_FORM: FormState = { name: '', date: '', holiday_type: 'PUBLIC', description: '' };
const FILTER_TABS = ['All', 'PUBLIC', 'OPTIONAL', 'COMPANY'];
const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export function AdminHolidayCalendar() {
  const [holidays, setHolidays]     = useState<HolidayDisplay[]>([]);
  const [loading, setLoading]       = useState(true);
  const [filter, setFilter]         = useState('All');
  const [showModal, setShowModal]   = useState(false);
  const [editing, setEditing]       = useState<HolidayDisplay | null>(null);
  const [form, setForm]             = useState<FormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting]     = useState<number | null>(null);

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await holidaysApi.list();
      const items: Holiday[] = Array.isArray(res) ? res : (res.results ?? []);
      setHolidays(items.map(toDisplay));
    } catch {
      // keep empty list
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHolidays(); }, [fetchHolidays]);

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (h: HolidayDisplay) => {
    setEditing(h);
    setForm({ name: h.name, date: h.date, holiday_type: h.holiday_type, description: h.description ?? '' });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.date) { alert('Name and Date are required.'); return; }
    setSubmitting(true);
    try {
      if (editing) {
        const updated = await holidaysApi.update(editing.id, form);
        setHolidays(prev => prev.map(h => h.id === editing.id ? toDisplay(updated) : h));
      } else {
        const created = await holidaysApi.create(form);
        setHolidays(prev => [...prev, toDisplay(created)]);
      }
      setShowModal(false);
    } catch {
      alert('Failed to save holiday. Check backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this holiday?')) return;
    setDeleting(id);
    try {
      await holidaysApi.delete(id);
      setHolidays(prev => prev.filter(h => h.id !== id));
    } catch {
      alert('Failed to delete holiday.');
    } finally {
      setDeleting(null);
    }
  };

  const filtered  = holidays.filter(h => filter === 'All' || h.holiday_type?.toUpperCase() === filter);
  const total     = holidays.length;
  const pub       = holidays.filter(h => h.holiday_type?.toUpperCase() === 'PUBLIC').length;
  const optional  = holidays.filter(h => h.holiday_type?.toUpperCase() === 'OPTIONAL').length;
  const today     = new Date();
  const upcoming  = holidays.filter(h => { try { return new Date(h.date) >= today; } catch { return false; } }).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[28px] font-bold text-white tracking-tight">Holiday Calendar</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>Company holidays and observances for 2026</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
          style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: C.cyan }}>
          <Plus className="w-4 h-4" /> Add Holiday
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="TOTAL HOLIDAYS"  value={total}    accent="cyan"    icon={Calendar} />
        <StatCard title="PUBLIC HOLIDAYS" value={pub}      accent="emerald" icon={Globe} />
        <StatCard title="OPTIONAL DAYS"   value={optional} accent="purple"  icon={Star} />
        <StatCard title="UPCOMING"        value={upcoming} accent="amber"   icon={Gift} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mini Calendar (Static Display) */}
        <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center justify-between mb-5">
            <button className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-white/5"
              style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}`, color: C.textB }}>‹</button>
            <div className="text-center">
              <h3 className="text-[18px] font-bold text-white">April</h3>
              <p className="text-[12px]" style={{ color: C.textM }}>2026</p>
            </div>
            <button className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-white/5"
              style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}`, color: C.textB }}>›</button>
          </div>
          <div className="grid grid-cols-7 mb-2">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
              <div key={d} className="text-center text-[11px] py-1" style={{ color: C.textM }}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {MONTH_DAYS.map(day => (
              <div key={day} className="flex flex-col items-center py-1 rounded-lg"
                style={day === 18 || day === 21 ? { background: C.cyan, color: '#0c0e1a' } : { color: C.textB }}>
                <span className="text-[13px] font-medium">{day}</span>
                {(day === 18 || day === 21) && <span className="w-1.5 h-1.5 rounded-full mt-0.5 bg-[#0c0e1a]" />}
              </div>
            ))}
          </div>
          <div className="mt-5 pt-4" style={{ borderTop: `1px solid ${C.border}` }}>
            <p className="text-[11px] font-bold uppercase tracking-widest mb-3" style={{ color: C.textM }}>Legend</p>
            {[
              { label: 'Public Holiday', val: pub,      color: C.cyan   },
              { label: 'Optional',       val: optional, color: C.purple },
              { label: 'Company',        val: holidays.filter(h => h.holiday_type?.toUpperCase() === 'COMPANY').length, color: C.amber },
            ].map(l => (
              <div key={l.label} className="flex items-center justify-between py-1.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4" style={{ color: l.color }} strokeWidth={1.5} />
                  <span className="text-[13px]" style={{ color: C.textB }}>{l.label}</span>
                </div>
                <span className="text-[13px] font-semibold" style={{ color: l.color }}>{l.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Holiday List */}
        <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>All Holidays</h3>
              <p className="text-[12px] mt-0.5" style={{ color: C.textM }}>{filtered.length} of {holidays.length} shown</p>
            </div>
            <div className="flex gap-1">
              {FILTER_TABS.map(t => (
                <button key={t} onClick={() => setFilter(t)}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all"
                  style={{
                    background: filter === t ? 'rgba(45,212,191,0.08)' : 'transparent',
                    color:      filter === t ? C.cyan : C.textM,
                    border:     filter === t ? '1px solid rgba(45,212,191,0.2)' : '1px solid transparent',
                  }}>
                  {t === 'All' ? 'All' : TYPE_META[t]?.label || t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {loading && (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin" style={{ color: C.cyan }} />
              </div>
            )}

            {!loading && filtered.length === 0 && (
              <p className="text-center py-8 text-[13px]" style={{ color: C.textM }}>
                No holidays found. Click "Add Holiday" to get started.
              </p>
            )}

            {!loading && filtered.map((h, idx) => {
              const meta = TYPE_META[h.holiday_type?.toUpperCase()] || TYPE_META.PUBLIC;
              const Icon = meta.icon;
              return (
                <div key={h.id} className="flex items-center gap-4 py-3 group" style={{ borderBottom: `1px solid ${C.border}` }}>
                  <div className="text-[13px] font-medium w-5" style={{ color: C.textM }}>{idx + 1}</div>
                  <div className="w-12 rounded-xl flex flex-col items-center justify-center py-2 shrink-0" style={{ background: meta.bg }}>
                    <span className="text-[10px] font-bold uppercase" style={{ color: meta.color }}>{h.month}</span>
                    <span className="text-[18px] font-extrabold leading-none" style={{ color: meta.color }}>{h.day}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold truncate" style={{ color: C.textH }}>{h.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[12px]" style={{ color: C.textM }}>
                      <Icon className="w-3 h-3" />
                      <span>{meta.label} Holiday · {h.displayDate}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      onClick={() => openEdit(h)}
                      title="Edit"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/5 transition-colors"
                      style={{ border: '1px solid rgba(96,165,250,0.2)' }}>
                      <Edit2 className="w-3.5 h-3.5" style={{ color: C.blue }} />
                    </button>
                    <button
                      onClick={() => handleDelete(h.id)}
                      disabled={deleting === h.id}
                      title="Delete"
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-500/10 disabled:opacity-50 transition-colors"
                      style={{ border: '1px solid rgba(248,113,113,0.2)' }}>
                      {deleting === h.id
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: C.red }} />
                        : <Trash2 className="w-3.5 h-3.5" style={{ color: C.red }} />
                      }
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="w-full max-w-md rounded-2xl shadow-2xl" style={{ background: '#0a101f', border: '1px solid #1e293b' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #1e293b' }}>
              <h3 className="text-white font-semibold">{editing ? 'Edit Holiday' : 'Add New Holiday'}</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Holiday Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Independence Day"
                  className="w-full px-3 py-2.5 rounded-lg text-slate-200 text-sm focus:outline-none"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b' }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Date *</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg text-slate-200 text-sm focus:outline-none"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b' }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Holiday Type</label>
                <select
                  value={form.holiday_type}
                  onChange={e => setForm(f => ({ ...f, holiday_type: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg text-slate-200 text-sm focus:outline-none"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b' }}>
                  <option value="PUBLIC">Public Holiday</option>
                  <option value="OPTIONAL">Optional / Bank Holiday</option>
                  <option value="COMPANY">Company Holiday</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Description</label>
                <input
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Optional description"
                  className="w-full px-3 py-2.5 rounded-lg text-slate-200 text-sm focus:outline-none"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b' }}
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
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ background: C.cyan, color: '#0c0e1a' }}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {submitting ? 'Saving…' : editing ? 'Save Changes' : 'Add Holiday'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
