import { useState, useCallback, useEffect } from 'react';
import { Users, UserCheck, UserX, Search, ChevronLeft, ChevronRight, Mail, Phone, Filter, Plus, X, Loader2, Eye } from 'lucide-react';
import { employeesApi } from '@/app/api/apiClient';
import { StatCard } from '@/app/components/StatCard';
import { safeFormatDate } from '@/app/utils/dateUtils';


const C = { card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8', textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', red: '#f87171', purple: '#c084fc', amber: '#fbbf24', blue: '#60a5fa' };

const AVATAR_COLORS = ['#0284c7','#14b8a6','#a855f7','#f59e0b','#ef4444','#3b82f6'];

interface Employee {
  id: number;
  employee_id: string;
  department: string;
  role: string;
  is_active: boolean;
  join_date: string | null;
  full_name: string;
  avatar_initials: string;
  user: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
  };
}

function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    ADMIN:   { bg: 'rgba(45,212,191,0.1)',   color: '#2dd4bf' },
    HR:      { bg: 'rgba(192,132,252,0.1)',  color: '#c084fc' },
    USER:    { bg: 'rgba(148,163,184,0.1)',  color: '#94a3b8' },
    MANAGER: { bg: 'rgba(74,222,128,0.1)',   color: '#4ade80' },
  };
  const s = map[role?.toUpperCase()] ?? map.USER;
  return (
    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide" style={{ background: s.bg, color: s.color }}>
      {role?.replace('_', ' ') || 'USER'}
    </span>
  );
}

function StatusChip({ active }: { active: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border"
      style={{ 
        background: active ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)', 
        color: active ? '#4ade80' : '#f87171',
        borderColor: active ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.2)',
      }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: active ? '#4ade80' : '#f87171' }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

const DEPTS = ['Engineering', 'Marketing', 'HR', 'Finance', 'Operations', 'Sales', 'Product'];
const ROLES = ['ADMIN', 'HR', 'MANAGER', 'USER'];

interface AddForm {
  first_name: string; last_name: string; employee_id: string;
  role: string; department: string; email: string;
  username: string; password: string; phone: string;
}

const EMPTY_FORM: AddForm = {
  first_name: '', last_name: '', employee_id: '',
  role: 'USER', department: 'Engineering', email: '',
  username: '', password: '', phone: '',
};

export function AdminEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewTarget, setViewTarget] = useState<Employee | null>(null);
  const [addForm, setAddForm] = useState<AddForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const active = employees.filter(e => e.is_active).length;
  const inactive = employees.filter(e => !e.is_active).length;

  const fetchEmployees = useCallback(async (q: string, p: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('search', q);
      params.set('page', String(p));
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await employeesApi.list(queryStr);
      // Handle both paginated { count, results } and flat array responses
      if (Array.isArray(res)) {
        setTotal(res.length);
        setEmployees(res);
      } else {
        setTotal(res.count ?? res.results?.length ?? 0);
        setEmployees(res.results ?? []);
      }
    } catch {
      setEmployees([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchEmployees(search, page), 300);
    return () => clearTimeout(t);
  }, [search, page, fetchEmployees]);

  const toggleActive = async (emp: Employee) => {
    try {
      await employeesApi.update(emp.id, { is_active: !emp.is_active });
      setEmployees(prev => prev.map(e => e.id === emp.id ? { ...e, is_active: !emp.is_active } : e));
    } catch { alert('Failed to update employee.'); }
  };

  const handleAddEmployee = async () => {
    if (!addForm.first_name || !addForm.email || !addForm.username || !addForm.password) {
      alert('First name, email, username, and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await employeesApi.create(addForm);
      setEmployees(prev => [created, ...prev]);
      setTotal(t => t + 1);
      setShowAddModal(false);
      setAddForm(EMPTY_FORM);
    } catch {
      alert('Failed to create employee. Check all fields and backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatJoinDate = (dateStr: string | null) => {
    return safeFormatDate(dateStr, { month: 'short', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col">
          <div className="text-[28px] font-bold" style={{ color: C.textH }}>Employee Management</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>Manage your organization's workforce records</p>
        </div>
        <button
          onClick={() => { setAddForm(EMPTY_FORM); setShowAddModal(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
          style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: C.cyan }}>
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="TOTAL EMPLOYEES" value={total} accent="cyan" icon={Users} />
        <StatCard title="ACTIVE" value={active} accent="emerald" icon={UserCheck} />
        <StatCard title="INACTIVE" value={inactive} accent="red" icon={UserX} />
      </div>

      {/* Table box */}
      <div className="rounded-2xl overflow-hidden" style={{ background: C.card, border: `1px solid ${C.border}` }}>
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5" style={{ borderBottom: `1px solid ${C.border}` }}>
          <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>All Employees</h3>
          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors group-focus-within:text-[#2dd4bf]" style={{ color: C.textM }} />
              <input type="text" placeholder="Search employees..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-10 pr-4 py-2.5 rounded-xl text-[13px] focus:outline-none w-64 transition-all"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: C.textH }}
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all hover:bg-white/5 active:scale-95" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: C.textB }}>
              <Filter className="w-4 h-4" /> Filter
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.01)' }}>
                {['Employee', 'Employee ID', 'Department', 'Role', 'Contact', 'Status', 'Joined', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-[12px] font-medium" style={{ color: C.textM }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse" style={{ borderBottom: `1px solid ${C.border}` }}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-6 py-4"><div className="h-4 rounded" style={{ background: '#1a2236', width: j === 0 ? 140 : 80 }} /></td>
                      ))}
                    </tr>
                  ))
                : employees.length === 0
                  ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-[14px]" style={{ color: C.textM }}>
                        No employees found.
                      </td>
                    </tr>
                  )
                  : employees.map((emp, idx) => {
                      const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                      return (
                        <tr key={emp.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 text-white" style={{ background: color }}>
                                {emp.avatar_initials || emp.full_name?.[0]?.toUpperCase() || '?'}
                              </div>
                              <div>
                                <div className="text-[14px] font-semibold" style={{ color: C.textH }}>{emp.full_name || emp.user?.username || '—'}</div>
                                <div className="text-[11px]" style={{ color: C.textM }}>{emp.user?.email || '—'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textB }}>{emp.employee_id || `EMP-${String(emp.id).padStart(3,'0')}`}</td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textB }}>{emp.department || '—'}</td>
                          <td className="px-6 py-4"><RoleBadge role={emp.role || 'USER'} /></td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 text-[12px]" style={{ color: C.textB }}>
                                <Mail className="w-3 h-3 shrink-0" />{emp.user?.email || '—'}
                              </div>
                              <div className="flex items-center gap-1.5 text-[12px]" style={{ color: C.textB }}>
                                <Phone className="w-3 h-3 shrink-0" />—
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4"><StatusChip active={emp.is_active} /></td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textB }}>{formatJoinDate(emp.join_date)}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setViewTarget(emp)}
                                className="px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition-all hover:brightness-110 active:scale-95"
                                style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.2)', color: '#60a5fa' }}>
                                View
                              </button>
                              <button
                                onClick={() => toggleActive(emp)}
                                className="px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition-all hover:brightness-110 active:scale-95"
                                style={{ background: emp.is_active ? 'rgba(248,113,113,0.08)' : 'rgba(74,222,128,0.08)', border: emp.is_active ? '1px solid rgba(248,113,113,0.2)' : '1px solid rgba(74,222,128,0.2)', color: emp.is_active ? '#f87171' : '#4ade80' }}>
                                {emp.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderTop: `1px solid ${C.border}` }}>
          <span className="text-[13px]" style={{ color: C.textM }}>Page {page} of {totalPages} ({total} total)</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-2 rounded-lg disabled:opacity-30 transition-all hover:bg-white/5 active:scale-90" style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}`, color: C.textB }}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="p-2 rounded-lg disabled:opacity-30 transition-all hover:bg-white/5 active:scale-90" style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}`, color: C.textB }}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add Employee Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="w-full max-w-lg rounded-2xl shadow-2xl" style={{ background: '#0a101f', border: '1px solid #1e293b' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #1e293b' }}>
              <h3 className="text-white font-semibold">Add New Employee</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-4 max-h-[65vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                {[['first_name','First Name *','text'],['last_name','Last Name','text']].map(([k,l,t]) => (
                  <div key={k}>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">{l}</label>
                    <input type={t} value={(addForm as any)[k]} onChange={e => setAddForm(f => ({...f,[k]:e.target.value}))}
                      className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                      style={{ background: '#071424', border: '1px solid #1e293b' }} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[['email','Email *','email'],['username','Username *','text']].map(([k,l,t]) => (
                  <div key={k}>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">{l}</label>
                    <input type={t} value={(addForm as any)[k]} onChange={e => setAddForm(f => ({...f,[k]:e.target.value}))}
                      className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                      style={{ background: '#071424', border: '1px solid #1e293b' }} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Password *</label>
                  <input type="password" value={addForm.password} onChange={e => setAddForm(f => ({...f,password:e.target.value}))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                    style={{ background: '#071424', border: '1px solid #1e293b' }} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Employee ID</label>
                  <input value={addForm.employee_id} onChange={e => setAddForm(f => ({...f,employee_id:e.target.value}))}
                    placeholder="EMP001" className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                    style={{ background: '#071424', border: '1px solid #1e293b' }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Role</label>
                  <select value={addForm.role} onChange={e => setAddForm(f => ({...f,role:e.target.value}))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                    style={{ background: '#071424', border: '1px solid #1e293b' }}>
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Department</label>
                  <select value={addForm.department} onChange={e => setAddForm(f => ({...f,department:e.target.value}))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                    style={{ background: '#071424', border: '1px solid #1e293b' }}>
                    {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Phone</label>
                <input value={addForm.phone} onChange={e => setAddForm(f => ({...f,phone:e.target.value}))}
                  placeholder="+1 234 567 890" className="w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none text-slate-200"
                  style={{ background: '#071424', border: '1px solid #1e293b' }} />
              </div>
            </div>
            <div className="flex gap-3 px-6 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <button onClick={() => setShowAddModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm text-slate-400" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.06)' }}>
                Cancel
              </button>
              <button onClick={handleAddEmployee} disabled={submitting}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all hover:brightness-110 disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ background: C.cyan, color: '#0c0e1a' }}>
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Adding…' : 'Add Employee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Employee Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="w-full max-w-md rounded-2xl shadow-2xl" style={{ background: '#0a101f', border: '1px solid #1e293b' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #1e293b' }}>
              <h3 className="text-white font-semibold">Employee Details</h3>
              <button onClick={() => setViewTarget(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-3">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold text-white" style={{ background: 'rgba(45,212,191,0.15)' }}>
                  {viewTarget.avatar_initials || viewTarget.full_name?.[0] || '?'}
                </div>
                <div>
                  <p className="text-lg font-bold text-white">{viewTarget.full_name}</p>
                  <p className="text-sm text-slate-400">{viewTarget.user?.email}</p>
                </div>
              </div>
              {[
                ['Employee ID', viewTarget.employee_id],
                ['Department',  viewTarget.department],
                ['Role',        viewTarget.role],
                ['Status',      viewTarget.is_active ? 'Active' : 'Inactive'],
                ['Joined',      viewTarget.join_date],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span className="text-[13px] text-slate-500">{label}</span>
                  <span className="text-[13px] text-slate-300 font-medium">{value || '—'}</span>
                </div>
              ))}
            </div>
            <div className="px-6 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <button onClick={() => setViewTarget(null)}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white transition-colors"
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.06)' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
