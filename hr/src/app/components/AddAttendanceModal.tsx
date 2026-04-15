import React, { useState, useEffect } from 'react';
import { X, Clock, Calendar as CalendarIcon, User, Save, Loader2, AlertCircle } from 'lucide-react';
import { adminApi } from '@/app/api/adminApi';

const CARD_BG = '#0a101f';
const BORDER  = 'rgba(255,255,255,0.06)';

interface AddAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddAttendanceModal({ isOpen, onClose, onSuccess }: AddAttendanceModalProps) {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    employee: '',
    date: new Date().toISOString().split('T')[0],
    check_in_time: '',
    check_out_time: '',
    status: 'PRESENT'
  });

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      adminApi.employeeManagement.list('?is_active=true&page_size=200')
        .then(res => {
          setEmployees(Array.isArray(res) ? res : (res.results || []));
        })
        .catch(err => console.error(err))
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.employee) {
      setError('Please select an employee.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      // payload for manual attendance
      const payload = {
        employee: formData.employee,
        date: formData.date,
        status: formData.status,
        check_in_time: formData.check_in_time || null,
        check_out_time: formData.check_out_time || null,
      };

      await adminApi.attendanceManagement.createManual(payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to add manual attendance.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${BORDER}`, background: 'rgba(255,255,255,0.02)' }}>
          <h3 className="text-white font-bold text-lg">Add Manual Attendance</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 transition-colors text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 ml-1">EMPLOYEE</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <select
                  value={formData.employee}
                  onChange={e => setFormData({ ...formData, employee: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm transition-all focus:outline-none appearance-none"
                  style={{ background: '#111827', border: `1px solid ${BORDER}`, color: formData.employee ? '#fff' : '#64748b' }}
                  required
                >
                  <option value="" disabled>Select an employee</option>
                  {loading ? <option value="" disabled>Loading...</option> : null}
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.user?.first_name} {emp.user?.last_name || ''} ({emp.employee_id || `EMP-${emp.id}`})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 ml-1">DATE</label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm transition-all focus:outline-none"
                  style={{ background: '#111827', border: `1px solid ${BORDER}`, color: '#fff', colorScheme: 'dark' }}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 ml-1">CHECK IN TIME</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="time"
                    value={formData.check_in_time}
                    onChange={e => setFormData({ ...formData, check_in_time: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm transition-all focus:outline-none"
                    style={{ background: '#111827', border: `1px solid ${BORDER}`, color: '#fff', colorScheme: 'dark' }}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 ml-1">CHECK OUT TIME</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="time"
                    value={formData.check_out_time}
                    onChange={e => setFormData({ ...formData, check_out_time: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm transition-all focus:outline-none"
                    style={{ background: '#111827', border: `1px solid ${BORDER}`, color: '#fff', colorScheme: 'dark' }}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 ml-1">STATUS</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl text-sm transition-all focus:outline-none appearance-none"
                style={{ background: '#111827', border: `1px solid ${BORDER}`, color: '#fff' }}
              >
                <option value="PRESENT">Present</option>
                <option value="LATE">Late</option>
                <option value="EARLY_LEAVE">Early Leave</option>
                <option value="ABSENT">Absent</option>
                <option value="LEAVE">On Leave</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 transition-colors hover:text-white hover:bg-white/5"
              style={{ background: '#071424', border: `1px solid ${BORDER}` }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-[2] flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #0ea5e9, #2563eb)' }}
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
