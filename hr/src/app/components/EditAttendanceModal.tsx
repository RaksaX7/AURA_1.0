import { useState } from 'react';
import { X, Loader2, Save } from 'lucide-react';
import { attendanceApi } from '@/app/api/apiClient';

interface Props {
  record: {
    id: number;
    employee_name: string;
    date: string;
    time: string | null;
    time_out: string | null;
    status: string;
  };
  onClose: () => void;
  onSaved: () => void;
}

const STATUSES = ['PRESENT', 'LATE', 'ABSENT', 'LEAVE'];
const STATUS_COLORS: Record<string, string> = {
  PRESENT: '#10b981',
  LATE: '#f59e0b',
  ABSENT: '#ef4444',
  LEAVE: '#a78bfa',
};

export function EditAttendanceModal({ record, onClose, onSaved }: Props) {
  const [status, setStatus] = useState(record.status);
  const [timeIn, setTimeIn] = useState(record.time?.slice(0, 5) ?? '');
  const [timeOut, setTimeOut] = useState(record.time_out?.slice(0, 5) ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await attendanceApi.update(record.id, {
        status,
        time: timeIn ? `${timeIn}:00` : null,
        time_out: timeOut ? `${timeOut}:00` : null,
      });
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
        <div
          className="relative w-full max-w-md rounded-2xl p-6 shadow-2xl"
          style={{ background: '#0a1628', border: '1px solid #0f2a45' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-white text-[16px] font-bold">Edit Attendance</h3>
              <p className="text-xs mt-0.5" style={{ color: '#4a7aa0' }}>
                {record.employee_name} · {record.date}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white transition-colors"
              style={{ background: '#071424', border: '1px solid #0f2a45' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 px-3 py-2 rounded-lg text-sm text-red-400" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              {error}
            </div>
          )}

          {/* Status Selector */}
          <div className="mb-5">
            <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#4a7aa0' }}>
              Attendance Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map(s => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className="px-3 py-2.5 rounded-xl text-sm font-semibold transition-all"
                  style={
                    status === s
                      ? { background: `${STATUS_COLORS[s]}22`, color: STATUS_COLORS[s], border: `1px solid ${STATUS_COLORS[s]}55` }
                      : { background: '#071424', color: '#4a7aa0', border: '1px solid #0f2a45' }
                  }
                >
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Time In / Out */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: '#4a7aa0' }}>
                Check In
              </label>
              <input
                type="time"
                value={timeIn}
                onChange={e => setTimeIn(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm text-slate-200 focus:outline-none"
                style={{ background: '#071424', border: '1px solid #0f2a45' }}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: '#4a7aa0' }}>
                Check Out
              </label>
              <input
                type="time"
                value={timeOut}
                onChange={e => setTimeOut(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm text-slate-200 focus:outline-none"
                style={{ background: '#071424', border: '1px solid #0f2a45' }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
              style={{ background: '#071424', border: '1px solid #0f2a45' }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#06b6d4,#0891b2)' }}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save Changes</>}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
