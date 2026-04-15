import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { attendanceApi } from '@/app/api/apiClient';

interface ManualAttendanceModalProps {
  onClose: () => void;
  onSaved: () => void;
}

const CARD_BG = '#0a1628';
const BORDER = '#0f2a45';

export function ManualAttendanceModal({ onClose, onSaved }: ManualAttendanceModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    employee_id: '',
    date: new Date().toISOString().split('T')[0],
    check_in: '',
    check_out: '',
    status: 'Present',
    note: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!formData.employee_id || !formData.date) {
      setError('Employee ID and Date are required');
      return;
    }
    
    setLoading(true);
    try {
      await attendanceApi.manual(formData);
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create attendance record');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div 
        className="rounded-2xl w-full max-w-md shadow-2xl"
        style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}
      >
        <div className="flex items-center justify-between p-5" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div>
            <h3 className="text-white text-lg font-bold">Manual Attendance Entry</h3>
            <p className="text-[13px] mt-0.5" style={{ color: '#4a7aa0' }}>Add attendance record for employee</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg text-sm text-red-400" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              {error}
            </div>
          )}

          <div>
            <label className="block text-[13px] font-medium mb-1.5" style={{ color: '#94a3b8' }}>
              Employee ID
            </label>
            <input
              type="number"
              value={formData.employee_id}
              onChange={e => setFormData({ ...formData, employee_id: e.target.value })}
              placeholder="Enter employee ID"
              className="w-full px-4 py-2.5 rounded-lg text-sm focus:outline-none transition-all"
              style={{ background: '#071424', border: `1px solid ${BORDER}`, color: '#cbd5e1' }}
              required
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium mb-1.5" style={{ color: '#94a3b8' }}>
              Date
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm focus:outline-none transition-all"
              style={{ background: '#071424', border: `1px solid ${BORDER}`, color: '#0dc4e0', colorScheme: 'dark' }}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-medium mb-1.5" style={{ color: '#94a3b8' }}>
                Check In
              </label>
              <input
                type="time"
                value={formData.check_in}
                onChange={e => setFormData({ ...formData, check_in: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm focus:outline-none transition-all"
                style={{ background: '#071424', border: `1px solid ${BORDER}`, color: '#cbd5e1', colorScheme: 'dark' }}
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-1.5" style={{ color: '#94a3b8' }}>
                Check Out
              </label>
              <input
                type="time"
                value={formData.check_out}
                onChange={e => setFormData({ ...formData, check_out: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm focus:outline-none transition-all"
                style={{ background: '#071424', border: `1px solid ${BORDER}`, color: '#cbd5e1', colorScheme: 'dark' }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium mb-1.5" style={{ color: '#94a3b8' }}>
              Status
            </label>
            <select
              value={formData.status}
              onChange={e => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm focus:outline-none transition-all"
              style={{ background: '#071424', border: `1px solid ${BORDER}`, color: '#cbd5e1' }}
            >
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Absent">Absent</option>
              <option value="Leave">On Leave</option>
            </select>
          </div>

          <div>
            <label className="block text-[13px] font-medium mb-1.5" style={{ color: '#94a3b8' }}>
              Note (optional)
            </label>
            <textarea
              value={formData.note}
              onChange={e => setFormData({ ...formData, note: e.target.value })}
              placeholder="Add a note..."
              rows={2}
              className="w-full px-4 py-2.5 rounded-lg text-sm focus:outline-none transition-all resize-none"
              style={{ background: '#071424', border: `1px solid ${BORDER}`, color: '#cbd5e1' }}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400"
              style={{ background: '#071424', border: `1px solid ${BORDER}` }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #0dc4e0, #0891b2)' }}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Add Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
