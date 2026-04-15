import { useState, useEffect, useCallback } from 'react';
import { Shield, Activity, AlertTriangle, Users, Search, Download, LogIn, Edit, Check, LogOut, QrCode, Filter, RefreshCw } from 'lucide-react';
import { StatCard } from '@/app/components/StatCard';
import { adminApi } from '@/app/api/adminApi';
import apiClient from '@/app/api/apiClient';

const C = { card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8', textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', amber: '#fbbf24', red: '#f87171', purple: '#c084fc', blue: '#60a5fa' };

interface AuditLog {
  id: number;
  user: string;
  action: string;
  target: string;
  details: string;
  ip_address: string | null;
  created_at: string;
}

interface AuditStats {
  total: number;
  by_action: { action: string; count: number }[];
}

function actionIcon(action: string) {
  const a = action?.toUpperCase() || '';
  if (a.includes('LOGIN'))  return { Icon: LogIn,   color: C.cyan };
  if (a.includes('LOGOUT')) return { Icon: LogOut,  color: C.textM };
  if (a.includes('UPDATE') || a.includes('EDIT')) return { Icon: Edit, color: C.amber };
  if (a.includes('APPROVE') || a.includes('SUCCESS')) return { Icon: Check, color: C.green };
  if (a.includes('QR'))     return { Icon: QrCode,  color: C.purple };
  if (a.includes('DELETE')) return { Icon: AlertTriangle, color: C.red };
  return { Icon: Activity, color: C.blue };
}

export function AdminAuditLogs() {
  const [logs, setLogs]       = useState<AuditLog[]>([]);
  const [stats, setStats]     = useState<AuditStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [page, setPage]       = useState(1);
  const [total, setTotal]     = useState(0);
  const PAGE_SIZE = 20;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchLogs = useCallback(async (q: string, p: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('search', q);
      params.set('page', String(p));
      params.set('page_size', String(PAGE_SIZE));
      const res = await adminApi.auditLogManagement.list(`?${params.toString()}`);
      setLogs(res.results ?? (Array.isArray(res) ? res : []));
      setTotal(res.count ?? 0);
    } catch { setLogs([]); }
    finally { setLoading(false); }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const s = await adminApi.auditLogManagement.stats();
      setStats(s);
    } catch {}
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const t = setTimeout(() => fetchLogs(search, page), 300);
    return () => clearTimeout(t);
  }, [search, page, fetchLogs]);

  const handleExport = () => {
    const token = localStorage.getItem('access_token');
    const url = `/admin_api/v1/audit-logs/export/${search ? `?search=${encodeURIComponent(search)}` : ''}`;
    const link = document.createElement('a');
    link.href = url;
    // Attach token via fetch-blob approach for authenticated download
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob);
        link.href = blobUrl;
        link.download = 'admin_audit_logs.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
      });
  };

  const todayLogs = logs.filter(l => l.created_at?.startsWith(new Date().toISOString().slice(0, 10))).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col">
          <div className="text-[28px] font-bold text-white tracking-tight">Audit Logs</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>Complete system activity and security event trail</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { fetchLogs(search, page); fetchStats(); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
            style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${C.border}`, color: C.textB }}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:opacity-80"
            style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: C.cyan }}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="TOTAL EVENTS"     value={stats?.total ?? 0}   accent="cyan"    icon={Activity} />
        <StatCard title="TODAY'S EVENTS"   value={todayLogs}            accent="emerald" icon={Activity} />
        <StatCard title="SECURITY ALERTS"  value={stats?.by_action?.filter(a => a.action.includes('DELETE') || a.action.includes('REJECT')).reduce((s, a) => s + a.count, 0) ?? 0} accent="red" icon={AlertTriangle} />
        <StatCard title="LOGINS"           value={stats?.by_action?.find(a => a.action === 'LOGIN')?.count ?? 0} accent="amber" icon={Users} />
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: C.card, border: `1px solid ${C.border}` }}>
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3">
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Activity Log</h3>
            <span className="text-[12px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(45,212,191,0.1)', color: C.cyan }}>{total} events</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: C.textM }} />
              <input
                type="text" placeholder="Search logs..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-10 pr-4 py-2.5 rounded-xl text-[13px] focus:outline-none w-52"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: C.textB }} />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.01)' }}>
                {['#', 'User', 'Action', 'Target', 'IP Address', 'Timestamp'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-[12px] font-medium" style={{ color: C.textM }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="animate-pulse" style={{ borderBottom: `1px solid ${C.border}` }}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-6 py-4"><div className="h-4 rounded" style={{ background: '#1a2236', width: j === 2 ? 160 : 80 }} /></td>
                      ))}
                    </tr>
                  ))
                : logs.length === 0
                  ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-[14px]" style={{ color: C.textM }}>
                        No audit logs found.
                      </td>
                    </tr>
                  )
                  : logs.map(l => {
                      const { Icon, color } = actionIcon(l.action);
                      return (
                        <tr key={l.id} className="hover:bg-white/[0.02] transition-colors" style={{ borderBottom: `1px solid ${C.border}` }}>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textM }}>{l.id}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center border" style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }}>
                                <Users className="w-3.5 h-3.5" style={{ color: C.textB }} />
                              </div>
                              <span className="text-[13px] font-medium" style={{ color: C.textH }}>{l.user}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg flex items-center justify-center border" style={{ background: `${color}10`, borderColor: `${color}25` }}>
                                <Icon className="w-3.5 h-3.5" style={{ color }} strokeWidth={1.8} />
                              </div>
                              <span className="text-[13px] font-semibold" style={{ color: C.textH }}>{l.action}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textB }}>{l.target || '—'}</td>
                          <td className="px-6 py-4 text-[13px] font-mono" style={{ color: C.textB }}>{l.ip_address || '—'}</td>
                          <td className="px-6 py-4 text-[13px]" style={{ color: C.textM }}>{l.created_at?.replace('T', ' ').slice(0, 19) || '—'}</td>
                        </tr>
                      );
                    })
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4" style={{ borderTop: `1px solid ${C.border}` }}>
            <span className="text-[13px]" style={{ color: C.textM }}>Page {page} of {totalPages} ({total} total)</span>
            <div className="flex gap-2">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className="w-8 h-8 rounded-lg text-[13px] font-semibold transition-all"
                  style={{
                    background: page === p ? 'rgba(45,212,191,0.15)' : 'rgba(255,255,255,0.02)',
                    border: page === p ? '1px solid rgba(45,212,191,0.4)' : `1px solid ${C.border}`,
                    color: page === p ? C.cyan : C.textB,
                  }}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
