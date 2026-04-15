import { useState, useEffect, useCallback } from 'react';
import { FileText, Clock, CheckCircle, XCircle, Search, Filter, RefreshCw, Download, Eye } from 'lucide-react';
import { StatCard } from '@/app/components/StatCard';
import { leavesApi } from '@/app/api/apiClient';
import { ViewLeaveModal } from '@/app/components/ViewLeaveModal';
import { safeFormatDate } from '@/app/utils/dateUtils';


const C = { card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8', textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', red: '#f87171', amber: '#fbbf24', purple: '#c084fc' };

interface LeaveRequest {
  id: number;
  employee: number;
  employee_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  duration: number;
  created_at: string;
}

type StatusFilter = 'All' | 'PENDING' | 'APPROVED' | 'REJECTED';

function StatusPill({ status }: { status: string }) {
  const norm = status?.toUpperCase();
  const map: Record<string, { bg: string; border: string; color: string; label: string }> = {
    PENDING:  { bg: 'rgba(251,191,36,0.08)',  border: 'rgba(251,191,36,0.2)',  color: '#fbbf24', label: 'Pending' },
    APPROVED: { bg: 'rgba(74,222,128,0.08)',  border: 'rgba(74,222,128,0.2)',  color: '#4ade80', label: 'Approved' },
    REJECTED: { bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.2)', color: '#f87171', label: 'Rejected' },
  };
  const s = map[norm] ?? map.PENDING;
  return <span className="text-[11px] font-bold px-3 py-1 rounded-full border" style={{ background: s.bg, borderColor: s.border, color: s.color }}>{s.label}</span>;
}

// Removed local formatDate in favor of centralized utils


export function AdminLeaveRequests() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [viewTarget, setViewTarget] = useState<LeaveRequest | null>(null);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search) params.set('search', search);
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await leavesApi.list(queryStr);
      const items = Array.isArray(res) ? res : res.results ?? [];
      setLeaves(items);
    } catch {
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchLeaves, 300);
    return () => clearTimeout(t);
  }, [fetchLeaves]);

  const handleApprove = async (id: number) => {
    setActionLoading(id);
    try {
      await leavesApi.approve(id);
      setLeaves(prev => prev.map(l => l.id === id ? { ...l, status: 'APPROVED' } : l));
    } catch { alert('Failed to approve leave request.'); }
    finally { setActionLoading(null); }
  };

  const handleReject = async (id: number) => {
    setActionLoading(id);
    try {
      await leavesApi.reject(id);
      setLeaves(prev => prev.map(l => l.id === id ? { ...l, status: 'REJECTED' } : l));
    } catch { alert('Failed to reject leave request.'); }
    finally { setActionLoading(null); }
  };

  const handleExport = async () => {
    try {
      const params = statusFilter !== 'All' ? `?status=${statusFilter}` : '';
      const blob = await leavesApi.export(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'leave_requests.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { alert('Export failed. Please try again.'); }
  };

  const total    = leaves.length;
  const pending  = leaves.filter(l => l.status?.toUpperCase() === 'PENDING').length;
  const approved = leaves.filter(l => l.status?.toUpperCase() === 'APPROVED').length;
  const rejected = leaves.filter(l => l.status?.toUpperCase() === 'REJECTED').length;

  const STATUS_TABS: StatusFilter[] = ['All', 'PENDING', 'APPROVED', 'REJECTED'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col">
          <div className="text-[28px] font-bold text-white tracking-tight">Leave Requests</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>Manage and review employee leave applications</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchLeaves} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
            style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${C.border}`, color: C.textB }}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
            style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: C.cyan }}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="TOTAL REQUESTS" value={total} accent="cyan" icon={FileText} />
        <StatCard title="PENDING" value={pending} accent="amber" icon={Clock} />
        <StatCard title="APPROVED" value={approved} accent="emerald" icon={CheckCircle} />
        <StatCard title="REJECTED" value={rejected} accent="red" icon={XCircle} />
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ background: C.card, border: `1px solid ${C.border}` }}>
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-2">
            {STATUS_TABS.map(s => (
              <button key={s}
                onClick={() => setStatusFilter(s)}
                className="px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all"
                style={{
                  background: statusFilter === s ? 'rgba(45,212,191,0.15)' : 'rgba(255,255,255,0.02)',
                  border: statusFilter === s ? '1px solid rgba(45,212,191,0.4)' : `1px solid ${C.border}`,
                  color: statusFilter === s ? C.cyan : C.textB,
                }}>
                {s === 'All' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors group-focus-within:text-[#2dd4bf]" style={{ color: C.textM }} />
              <input type="text" placeholder="Search by name..." value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2.5 rounded-xl text-[13px] focus:outline-none w-48 transition-all"
                style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}`, color: C.textB }} />
            </div>
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all hover:bg-white/5 active:scale-95" style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}`, color: C.textB }}>
              <Filter className="w-4 h-4" /> Filter
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.01)' }}>
                {['ID', 'Employee', 'Leave Type', 'Duration', 'Days', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-[12px] font-medium" style={{ color: C.textM }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse" style={{ borderBottom: `1px solid ${C.border}` }}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-6 py-4"><div className="h-4 rounded" style={{ background: '#1a2236', width: j === 1 ? 140 : 80 }} /></td>
                      ))}
                    </tr>
                  ))
                : leaves.length === 0
                  ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-[14px]" style={{ color: C.textM }}>
                        No leave requests found.
                      </td>
                    </tr>
                  )
                  : leaves.map(l => {
                      const isPending = l.status?.toUpperCase() === 'PENDING';
                      const isActioning = actionLoading === l.id;
                      return (
                        <tr key={l.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td className="px-6 py-4 text-[12px]" style={{ color: C.textM }}>#{l.id}</td>
                          <td className="px-6 py-4 text-[14px] font-semibold" style={{ color: C.textH }}>{l.employee_name || `Employee #${l.employee}`}</td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textB }}>{l.leave_type}</td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textB }}>
                            {safeFormatDate(l.start_date, { month: 'short', day: 'numeric' })} → {safeFormatDate(l.end_date, { month: 'short', day: 'numeric' })}

                          </td>
                          <td className="px-6 py-4 text-[13px] font-semibold" style={{ color: C.textH }}>{l.duration ?? '—'}d</td>
                          <td className="px-6 py-4"><StatusPill status={l.status} /></td>
                           <td className="px-6 py-4">
                             <div className="flex items-center gap-2">
                               <button
                                 onClick={() => setViewTarget(l)}
                                 className="px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition-all hover:bg-[rgba(6,182,212,0.15)] active:scale-95 cursor-pointer flex items-center gap-1.5"
                                 style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', color: '#00C9A7' }}>
                                 <Eye className="w-3.5 h-3.5" />
                                 View
                               </button>
                               {isPending && (
                                 <>
                                   <button
                                     onClick={() => handleApprove(l.id)}
                                     disabled={isActioning}
                                     className="px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
                                     style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', color: '#4ade80' }}>
                                     {isActioning ? '...' : 'Approve'}
                                   </button>
                                   <button
                                     onClick={() => handleReject(l.id)}
                                     disabled={isActioning}
                                     className="px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
                                     style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', color: '#f87171' }}>
                                     {isActioning ? '...' : 'Reject'}
                                   </button>
                                 </>
                               )}
                             </div>
                           </td>
                        </tr>
                      );
                    })
              }
            </tbody>
          </table>
        </div>
      </div>
      
      {viewTarget && (
        <ViewLeaveModal
          isOpen={true}
          leaveRequest={viewTarget}
          onClose={() => setViewTarget(null)}
        />
      )}
    </div>
  );
}
