import { useEffect, useState, useCallback } from 'react';
import {
  Users, Search, ChevronLeft, ChevronRight,
  Pencil, UserX, UserCheck, X, Check, Loader2,
} from 'lucide-react';
import { adminApi, AdminUser } from '@/app/api/adminApi';

// ─── Role Badge ─────────────────────────────────────────────────────
function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    ADMIN:       { bg: 'rgba(45,212,191,0.1)',   color: '#2dd4bf' },
    HR:          { bg: 'rgba(192,132,252,0.1)',  color: '#c084fc' },
    USER:        { bg: 'rgba(148,163,184,0.1)',  color: '#94a3b8' },
    MANAGER:     { bg: 'rgba(74,222,128,0.1)',   color: '#4ade80' },
    TEAM_LEAD:   { bg: 'rgba(251,191,36,0.1)',   color: '#fbbf24' },
    DIRECTOR:    { bg: 'rgba(248,113,113,0.1)',  color: '#f87171' },
  };
  const s = map[role] ?? map.USER;
  return (
    <span
      className="text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide"
      style={{ background: s.bg, color: s.color }}
    >
      {role.replace('_', ' ')}
    </span>
  );
}

// ─── Status Badge ───────────────────────────────────────────────────
function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border"
      style={{
        background: active ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
        color: active ? '#4ade80' : '#f87171',
        borderColor: active ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.2)',
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: active ? '#4ade80' : '#f87171' }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

// ─── Edit Modal ─────────────────────────────────────────────────────
interface EditModalProps {
  user: AdminUser;
  onSave: (id: number, data: Partial<AdminUser>) => Promise<void>;
  onClose: () => void;
}

const ROLE_OPTIONS = [
  'ADMIN', 'HR', 'MANAGER', 'TEAM_LEAD', 'DIRECTOR', 'CEO', 'USER',
  'DEVELOPER', 'SENIOR_DEVELOPER', 'LEAD_DEVELOPER', 'QA_ENGINEER', 'RECRUITER',
];
const DEPT_OPTIONS = [
  'Engineering', 'HR', 'Finance', 'Marketing', 'Operations', 'Sales', 'Product',
];

function EditModal({ user, onSave, onClose }: EditModalProps) {
  const [role, setRole]   = useState(user.role);
  const [dept, setDept]   = useState(user.department);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(user.id, { role, department: dept });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="w-full max-w-md rounded-2xl shadow-2xl" style={{ background: '#0a0f1c', border: '1px solid #1e293b' }}>
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #1e293b' }}>
          <h3 className="text-white font-semibold">Edit User</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* User info */}
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)' }}>
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
              style={{ background: 'rgba(13,196,224,0.15)', color: '#0dc4e0' }}
            >
              {`${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase() || user.username[0].toUpperCase()}
            </div>
            <div>
              <div className="text-white text-sm font-medium">
                {user.first_name || user.last_name ? `${user.first_name} ${user.last_name}`.trim() : user.username}
              </div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>
          </div>

          {/* Role select */}
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">
              Role
            </label>
            <select
              value={role}
              onChange={e => setRole(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg text-slate-200 text-sm focus:outline-none"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b' }}
            >
              {ROLE_OPTIONS.map(r => (
                <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          {/* Department select */}
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">
              Department
            </label>
            <select
              value={dept}
              onChange={e => setDept(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg text-slate-200 text-sm focus:outline-none"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b' }}
            >
              <option value="">No Department</option>
              {DEPT_OPTIONS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-3 px-6 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white transition-colors"
            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[#0a0f1c] flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.98]"
            style={{ background: '#2dd4bf' }}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" />Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────
export function AdminUsers() {
  const [users,      setUsers]      = useState<AdminUser[]>([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [search,     setSearch]     = useState('');
  const [page,       setPage]       = useState(1);
  const [editTarget, setEditTarget] = useState<AdminUser | null>(null);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchUsers = useCallback(async (q: string, p: number) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getUsers(q || undefined, p); // passing page if adminApi supports it
      setTotal(res.count);
      setUsers(res.results);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchUsers(search, page), 300);
    return () => clearTimeout(t);
  }, [search, page, fetchUsers]);

  const handleToggleActive = async (u: AdminUser) => {
    try {
      await adminApi.updateUser(u.id, { is_active: !u.is_active });
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_active: !u.is_active } : x));
    } catch {
      alert('Failed to update user status.');
    }
  };

  const handleSaveEdit = async (id: number, data: Partial<AdminUser>) => {
    await adminApi.updateUser(id, data);
    setUsers(prev => prev.map(x => x.id === id ? { ...x, ...data } : x));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-white text-[28px] font-bold tracking-tight">User Management</div>
          <p className="text-[14px] mt-1 text-slate-400">
            {total} total users system-wide
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative group max-w-sm">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[16px] h-[16px] text-slate-500 transition-colors group-focus-within:text-[#2dd4bf]" />
        <input
          type="text"
          placeholder="Search name, email, role..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="w-full text-[13px] rounded-xl pl-[38px] pr-4 py-2.5 focus:outline-none transition-all placeholder-slate-500"
          style={{ 
            background: 'rgba(255,255,255,0.03)', 
            border: '1px solid rgba(255,255,255,0.06)', 
            color: '#cbd5e1' 
          }}
        />
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 rounded-xl text-sm text-red-400" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
          {error}
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.01)' }}>
                {['User', 'Employee ID', 'Department', 'Role', 'Status', 'Actions'].map(h => (
                  <th
                    key={h}
                    className="text-left px-6 py-4 text-[12px] font-semibold text-slate-500 font-normal"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse" style={{ borderBottom: '1px solid #1e293b' }}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-6 py-4">
                        <div className="h-4 rounded" style={{ background: 'rgba(255,255,255,0.05)', width: j === 0 ? 160 : 80 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-600 opacity-50" />
                    <p className="text-slate-500 text-sm">No users found</p>
                  </td>
                </tr>
              ) : (
                users.map(u => (
                  <tr
                    key={u.id}
                    className="hover:bg-white/[0.02] transition-colors"
                    style={{ borderBottom: '1px solid #1e293b' }}
                  >
                    {/* User */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 text-[#0dc4e0]"
                          style={{ background: 'rgba(13,196,224,0.1)', border: '1px solid rgba(13,196,224,0.2)' }}
                        >
                          {`${u.first_name?.[0] ?? ''}${u.last_name?.[0] ?? ''}`.toUpperCase() || u.username[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="text-[14px] font-semibold text-white">
                            {u.first_name || u.last_name ? `${u.first_name} ${u.last_name}`.trim() : u.username}
                          </div>
                          <div className="text-[12px] text-slate-400">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    {/* Employee ID */}
                    <td className="px-6 py-4 text-[13px] text-slate-400">{u.employee_id || '—'}</td>
                    {/* Department */}
                    <td className="px-6 py-4 text-[13px] text-slate-400">{u.department || '—'}</td>
                    {/* Role */}
                    <td className="px-6 py-4"><RoleBadge role={u.role || 'USER'} /></td>
                    {/* Status */}
                    <td className="px-6 py-4"><StatusBadge active={u.is_active} /></td>
                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditTarget(u)}
                          className="px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all hover:brightness-110 active:scale-95"
                          style={{ background: 'rgba(45,212,191,0.08)', border: '1px solid rgba(45,212,191,0.2)', color: '#2dd4bf' }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleActive(u)}
                          className="p-1.5 rounded-lg transition-all border active:scale-90"
                          title={u.is_active ? 'Deactivate user' : 'Activate user'}
                          style={{
                            color: u.is_active ? '#f87171' : '#4ade80',
                            borderColor: u.is_active ? 'rgba(248,113,113,0.2)' : 'rgba(74,222,128,0.2)',
                            background: u.is_active ? 'rgba(248,113,113,0.05)' : 'rgba(74,222,128,0.05)'
                          }}
                        >
                          {u.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div
          className="flex items-center justify-between px-6 py-4 border-t border-[#1e293b]"
        >
          <span className="text-[13px] text-slate-500">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg transition-colors disabled:opacity-30 text-slate-400 hover:text-white border border-transparent hover:border-[#1e293b] hover:bg-white/[0.03]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg transition-colors disabled:opacity-30 text-slate-400 hover:text-white border border-transparent hover:border-[#1e293b] hover:bg-white/[0.03]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editTarget && (
        <EditModal
          user={editTarget}
          onSave={handleSaveEdit}
          onClose={() => setEditTarget(null)}
        />
      )}
    </div>
  );
}
