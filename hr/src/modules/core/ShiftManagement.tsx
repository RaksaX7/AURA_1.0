import { useState, useEffect } from 'react';
import { Plus, Users, Clock, Edit, X, CheckCircle, Loader2 } from 'lucide-react';
import { shiftsApi, employeesApi } from '@/app/api/apiClient';

const CARD_BG = '#0a1628';
const BORDER  = '#0f2a45';
const DAYS    = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ShiftManagement() {
  const [shifts, setShifts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState<number | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);

  const fetchShifts = async () => {
    setLoading(true);
    try {
      const data = await shiftsApi.list();
      setShifts(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Failed to fetch shifts:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await employeesApi.list('?limit=100');
      setEmployees(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    }
  };

  useEffect(() => {
    fetchShifts();
    fetchEmployees();
  }, []);

  const assignedShift = Array.isArray(shifts) ? shifts.find(s => s.id === showAssignModal) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white text-xl font-semibold">Shift Management</h2>
          <p className="text-sm mt-0.5" style={{ color: '#4a7aa0' }}>
            Manage shift schedules and employee assignments
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white hover:opacity-90 transition-all"
          style={{ background: 'linear-gradient(135deg,#06b6d4,#0891b2)' }}
        >
          <Plus className="w-4 h-4" />
          Create Shift
        </button>
      </div>

      {/* Shift Cards */}
      <div className="relative min-h-[200px]">
        {loading && (
          <div className="absolute inset-0 bg-[#050c1e]/40 backdrop-blur-sm flex items-center justify-center z-10 rounded-xl">
            <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
          </div>
        )}
        
        <div className="grid grid-cols-4 gap-4">
          {shifts.map(shift => (
            <div
              key={shift.id}
              className="rounded-xl p-5 transition-all cursor-pointer"
              style={{
                background: CARD_BG,
                border: `1px solid ${selectedShiftId === shift.id ? shift.color || '#0dc4e0' : BORDER}`,
                boxShadow: selectedShiftId === shift.id ? `${shift.color || '#0dc4e0'}20 0 0 20px` : 'none',
              }}
              onClick={() => setSelectedShiftId(selectedShiftId === shift.id ? null : shift.id)}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: `${shift.color || '#0dc4e0'}20` }}
                >
                  <Clock className="w-5 h-5" style={{ color: shift.color || '#0dc4e0' }} />
                </div>
                <button
                  onClick={e => { e.stopPropagation(); }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 transition-colors"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
              </div>

              <h3 className="text-white font-semibold text-sm">{shift.name}</h3>
              <p className="text-xs mt-0.5 font-mono" style={{ color: shift.color || '#0dc4e0' }}>
                {shift.start_time} — {shift.end_time}
              </p>

              <div className="mt-3 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" style={{ color: '#4a7aa0' }} />
                <span className="text-xs text-slate-400">{shift.employee_count || 0} employees</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {DAYS.map(d => (
                  <span
                    key={d}
                    className="px-1.5 py-0.5 rounded text-[10px]"
                    style={
                      shift.days?.includes(d)
                        ? { background: `${shift.color || '#0dc4e0'}20`, color: shift.color || '#0dc4e0' }
                        : { background: '#071424', color: '#2a5070' }
                    }
                  >
                    {d}
                  </span>
                ))}
              </div>

              <button
                onClick={e => { e.stopPropagation(); setShowAssignModal(shift.id); }}
                className="mt-4 w-full py-2 rounded-lg text-xs font-medium transition-all"
                style={{ background: `${shift.color || '#0dc4e0'}15`, color: shift.color || '#0dc4e0', border: `1px solid ${shift.color || '#0dc4e0'}30` }}
              >
                Assign Employees
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Schedule Overview (Placeholder using fetched shifts) */}
      <div className="rounded-xl overflow-hidden" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        <div className="px-5 py-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <h3 className="text-white text-sm font-semibold">Weekly Schedule Overview</h3>
          <p className="text-xs mt-0.5" style={{ color: '#4a7aa0' }}>Employee count per shift per day</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background: '#071424' }}>
                <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#3a6080', width: 160 }}>
                  Shift
                </th>
                {DAYS.map(d => (
                  <th key={d} className="text-center px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#3a6080' }}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shifts.map((shift, si) => (
                <tr
                  key={shift.id}
                  className="hover:bg-white/[0.02] transition-colors"
                  style={{ borderBottom: si < shifts.length - 1 ? `1px solid ${BORDER}` : 'none' }}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: shift.color || '#0dc4e0' }} />
                      <div>
                        <p className="text-slate-200 text-sm font-medium">{shift.name}</p>
                        <p className="text-xs font-mono" style={{ color: shift.color || '#0dc4e0' }}>{shift.start_time}–{shift.end_time}</p>
                      </div>
                    </div>
                  </td>
                  {DAYS.map(d => (
                    <td key={d} className="px-4 py-3.5 text-center">
                      {shift.days?.includes(d) ? (
                        <span
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-semibold"
                          style={{ background: `${shift.color || '#0dc4e0'}15`, color: shift.color || '#0dc4e0' }}
                        >
                          {shift.employee_count || 0}
                        </span>
                      ) : (
                        <span className="text-slate-700 text-sm">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Shift Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(5,12,30,0.9)' }}>
          <div className="w-full max-w-md rounded-2xl shadow-2xl" style={{ background: '#0a1628', border: `1px solid ${BORDER}` }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <h3 className="text-white font-semibold">Create New Shift</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Shift Name</label>
                <input
                  className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                  placeholder="e.g. Afternoon Shift"
                  style={{ background: '#071424', border: `1px solid ${BORDER}` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[{ label: 'Start Time', val: '09:00' }, { label: 'End Time', val: '17:00' }].map(f => (
                  <div key={f.label}>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">{f.label}</label>
                    <input
                      type="time"
                      defaultValue={f.val}
                      className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                      style={{ background: '#071424', border: `1px solid ${BORDER}` }}
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Working Days</label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map(d => (
                    <button
                      key={d}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                      style={{ background: 'rgba(6,182,212,0.15)', color: '#22d3ee', border: '1px solid rgba(6,182,212,0.3)' }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 px-6 py-4" style={{ borderTop: `1px solid ${BORDER}` }}>
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2.5 rounded-lg text-sm text-slate-400"
                style={{ background: '#071424', border: `1px solid ${BORDER}` }}
              >
                Cancel
              </button>
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white hover:opacity-90"
                style={{ background: 'linear-gradient(135deg,#06b6d4,#0891b2)' }}
              >
                Create Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Employees Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(5,12,30,0.9)' }}>
          <div className="w-full max-w-lg rounded-2xl shadow-2xl" style={{ background: '#0a1628', border: `1px solid ${BORDER}` }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <div>
                <h3 className="text-white font-semibold">Assign to {assignedShift?.name}</h3>
                <p className="text-xs mt-0.5" style={{ color: '#4a7aa0' }}>Select employees to assign to this shift</p>
              </div>
              <button onClick={() => setShowAssignModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto space-y-1">
              {employees.map(emp => (
                <div
                  key={emp.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer hover:bg-white/[0.03] transition-colors"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-cyan-400 shrink-0"
                    style={{ background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.2)' }}
                  >
                    {emp.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-200 text-sm font-medium">{emp.full_name}</p>
                    <p className="text-xs" style={{ color: '#4a7aa0' }}>{emp.department} · {emp.designation}</p>
                  </div>
                  <CheckCircle className="w-4 h-4 text-slate-700" />
                </div>
              ))}
            </div>
            <div className="flex gap-3 px-6 py-4" style={{ borderTop: `1px solid ${BORDER}` }}>
              <button
                onClick={() => setShowAssignModal(null)}
                className="flex-1 py-2.5 rounded-lg text-sm text-slate-400"
                style={{ background: '#071424', border: `1px solid ${BORDER}` }}
              >
                Cancel
              </button>
              <button
                onClick={() => setShowAssignModal(null)}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white hover:opacity-90"
                style={{ background: 'linear-gradient(135deg,#06b6d4,#0891b2)' }}
              >
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
