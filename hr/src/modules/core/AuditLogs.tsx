import { useState, useEffect } from 'react';
import { Search, Filter, ShieldCheck, User, Clock, FileText, Calendar, Download, Settings, CheckCircle, XCircle, Loader2, Activity, AlertTriangle } from 'lucide-react';
import { adminApi } from '@/app/api/adminApi';
import { StatCard } from '@/app/components/StatCard';

const CARD_BG = '#0a1628';
const BORDER  = '#0f2a45';

const TYPES = ['All', 'Leave', 'Attendance', 'Employee', 'System'];

const typeConfig: Record<string, { color: string; bg: string; border: string; Icon: any }> = {
  Leave:      { color: '#22d3ee', bg: 'rgba(6,182,212,0.1)',    border: 'rgba(6,182,212,0.2)',    Icon: FileText },
  Attendance: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',   border: 'rgba(245,158,11,0.2)',   Icon: Clock },
  Employee:   { color: '#10b981', bg: 'rgba(16,185,129,0.1)',   border: 'rgba(16,185,129,0.2)',   Icon: User },
  System:     { color: '#64748b', bg: 'rgba(100,116,139,0.1)',  border: 'rgba(100,116,139,0.2)',  Icon: Settings },
};

export function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const queryParams: any = { search };
      if (typeFilter !== 'All') queryParams.type = typeFilter;
      
      const [data, statsData] = await Promise.all([
        adminApi.auditLogManagement.list(queryParams),
        adminApi.auditLogManagement.stats()
      ]);
      
      setLogs(Array.isArray(data) ? data : data.results || []);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchLogs(), 300);
    return () => clearTimeout(timer);
  }, [search, typeFilter]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white text-xl font-semibold">Audit Logs</h2>
          <p className="text-sm mt-0.5" style={{ color: '#4a7aa0' }}>
            Complete history of all administrative actions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span className="text-cyan-400 text-sm font-medium">{logs.length} events logged</span>
          </div>
          <button
            onClick={async () => {
              try {
                const blob = await adminApi.auditLogManagement.export();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              } catch (err) { alert('Export failed'); }
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all hover:brightness-110"
            style={{ background: 'rgba(13,196,196,0.1)', border: '1px solid rgba(13,196,196,0.3)', color: '#0dc4c4' }}
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="Total Logs" value={stats.total || 0} icon={FileText} accent="cyan" />
          <StatCard title="System Actions" value={stats.total || 0} icon={Activity} accent="purple" />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#3a6080' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search logs…"
            className="pl-9 pr-4 py-2 text-sm rounded-lg focus:outline-none"
            style={{ background: CARD_BG, border: `1px solid ${BORDER}`, color: '#cbd5e1', width: 260 }}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 shrink-0" style={{ color: '#3a6080' }} />
          {TYPES.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className="px-3 py-1.5 text-xs rounded-lg font-medium transition-all"
              style={typeFilter === t
                ? { background: 'rgba(6,182,212,0.15)', color: '#22d3ee', border: '1px solid rgba(6,182,212,0.3)' }
                : { background: CARD_BG, color: '#4a7aa0', border: `1px solid ${BORDER}` }
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Log Timeline */}
      <div className="rounded-xl overflow-hidden relative min-h-[400px]" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        {loading && (
          <div className="absolute inset-0 bg-[#050c1e]/40 backdrop-blur-sm flex items-center justify-center z-20">
            <Loader2 className="w-10 h-10 text-cyan-500 animate-spin" />
          </div>
        )}

        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${BORDER}`, background: '#071424' }}>
          <div className="grid grid-cols-12 text-xs font-semibold uppercase tracking-wider" style={{ color: '#3a6080' }}>
            <div className="col-span-1">Type</div>
            <div className="col-span-6">Action</div>
            <div className="col-span-2">Performed By</div>
            <div className="col-span-3">Timestamp</div>
          </div>
        </div>

        <div className="divide-y divide-[#0f2a45]">
          {logs.length === 0 && !loading ? (
            <div className="text-center py-16" style={{ color: '#3a6080' }}>
              No logs match your filters.
            </div>
          ) : logs.map((log) => {
            const cfg = typeConfig[log.type] || typeConfig['System'];
            const Icon = cfg.Icon;
            const isApprove = log.action?.toLowerCase().includes('approved');
            const isReject  = log.action?.toLowerCase().includes('rejected');
            
            return (
              <div
                key={log.id}
                className="grid grid-cols-12 items-center px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
              >
                {/* Type badge */}
                <div className="col-span-1">
                  <div
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg"
                    style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
                  >
                    <Icon className="w-3 h-3" style={{ color: cfg.color }} />
                    <span className="text-[10px] font-bold uppercase" style={{ color: cfg.color }}>{log.type}</span>
                  </div>
                </div>

                {/* Action */}
                <div className="col-span-6 pr-4">
                  <div className="flex items-start gap-2">
                    {isApprove && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />}
                    {isReject  && <XCircle    className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />}
                    <p className="text-sm text-slate-300 leading-snug">{log.action}</p>
                  </div>
                </div>

                {/* User */}
                <div className="col-span-2 flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                    style={{ background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.2)', color: '#22d3ee' }}
                  >
                    {log.user?.charAt(0) || 'U'}
                  </div>
                  <span className="text-sm text-slate-400 truncate">{log.user || 'System'}</span>
                </div>

                {/* Time */}
                <div className="col-span-3">
                  <p className="text-sm" style={{ color: '#4a7aa0' }}>{log.time || 'Recently'}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
