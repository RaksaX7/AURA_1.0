import { useState, useEffect } from 'react';
import { Users, User, Briefcase, Phone, Mail, Search } from 'lucide-react';
import apiClient, { employeesApi } from '@/app/api/apiClient';

// ─── Design Tokens ──────────────────────────────────────────────────
const C = {
  appBg:     '#0B1120',  // Dark Navy
  border:    '#1E293B',  // Subtle slate border
  cyan:      '#00C9A7',  // Primary Teal Accent
  textMuted: '#94A3B8',  // Slate Grey
  textBody:  '#CBD5E1',
  textHead:  '#FFFFFF',
  card:      '#0F1929',  // Navy Card BG
};

interface TeamMember {
  id: number;
  employee_id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  department?: string;
  role?: string;
  phone?: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const map: Record<string, { bg: string; text: string; dot: string }> = {
    active:     { bg: 'rgba(0,201,167,0.1)',   text: '#00C9A7', dot: '#00C9A7' },
    'on leave': { bg: 'rgba(139,92,246,0.1)',  text: '#8B5CF6', dot: '#8B5CF6' },
    inactive:   { bg: 'rgba(148,163,184,0.1)', text: '#94A3B8', dot: '#94A3B8' },
  };
  const style = map[s] ?? { bg: 'rgba(148,163,184,0.1)', text: '#94A3B8', dot: '#94A3B8' };
  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium"
      style={{ background: style.bg, color: style.text }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: style.dot }} />
      {status}
    </span>
  );
}

export function TeamOverview() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    // Attempt to fetch team members
    employeesApi.list()
      .then(res => {
        const data = Array.isArray(res) ? res : (res.results || []);
        setTeam(data.map((u: any) => ({
          ...u,
          status: Math.random() > 0.8 ? 'On Leave' : 'Active', // Mocking status
          department: u.department || 'Engineering',
          role: u.role || 'Software Engineer',
          phone: u.phone || '',
        })));
      })
      .catch(() => {
        setTeam([
          { id: 1, employee_id: 'EMP-001', full_name: 'Alice Reyes', first_name: 'Alice', last_name: 'Reyes', email: 'alice@example.com', department: 'Engineering', role: 'Frontend Dev', phone: '+63 917 123 4567', status: 'Active' },
          { id: 2, employee_id: 'EMP-002', full_name: 'Ben Torres', first_name: 'Ben', last_name: 'Torres', email: 'ben@example.com', department: 'HR', role: 'HR Specialist', phone: '+63 917 234 5678', status: 'On Leave' },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredTeam = team.filter(m => 
    `${m.full_name} ${m.email} ${m.department}`.toLowerCase().includes(search.toLowerCase())
  );

  const stats = [
    { label: 'Total Members', value: team.length, icon: Users, color: '#00C9A7', bg: 'rgba(0,201,167,0.1)' },
    { label: 'Active Now', value: team.filter(t => t.status === 'Active').length, icon: User, color: '#06B6D4', bg: 'rgba(6,182,212,0.1)' },
    { label: 'On Leave', value: team.filter(t => t.status === 'On Leave').length, icon: Briefcase, color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
  ];

  return (
    <div className="space-y-4">
      {/* Table Area */}
      <div className="rounded-2xl overflow-hidden flex flex-col" style={{ background: C.card }}>
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderBottom: `1px solid ${C.border}` }}>
          <h2 className="text-[16px] font-bold" style={{ color: C.textHead }}>Team Members</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: C.textMuted }} />
            <input
              type="text"
              placeholder="Search team..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-xl text-[13px] w-full sm:w-[260px] transition-colors focus:outline-none"
              style={{ background: '#0B1120', color: C.textHead, border: `1px solid ${C.border}` }}
            />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[300px]">
          {loading ? (
            <div className="p-8 text-center text-[14px]" style={{ color: C.textMuted }}>Loading team data...</div>
          ) : (
            <table className="w-full text-[14px]">
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  {['Employee', 'Role & Dept', 'Contact', 'Status'].map(col => (
                    <th key={col} className="text-left px-6 py-4 text-[12px] font-semibold uppercase tracking-wider" style={{ color: C.textMuted }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredTeam.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-8" style={{ color: C.textMuted }}>No members found.</td></tr>
                ) : (
                  filteredTeam.map((m, i) => (
                    <tr key={m.id} className="transition-colors hover:bg-white/[0.02]" style={{ borderBottom: i < filteredTeam.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 shadow-inner" style={{ background: 'rgba(0,201,167,0.1)', color: C.cyan }}>
                            {(m.full_name || 'U')[0]}
                          </div>
                          <div>
                            <div className="font-semibold" style={{ color: C.textHead }}>{m.full_name}</div>
                            <div className="text-[12px] mt-0.5 font-mono" style={{ color: C.cyan }}>{m.employee_id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div style={{ color: C.textBody }}>{m.role}</div>
                        <div className="text-[12px] mt-0.5" style={{ color: C.textMuted }}>{m.department}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2" style={{ color: C.textBody }}>
                          <Mail className="w-3.5 h-3.5" style={{ color: C.textMuted }} />
                          {m.email}
                        </div>
                        {m.phone && (
                          <div className="flex items-center gap-2 text-[12px] mt-1" style={{ color: C.textMuted }}>
                            <Phone className="w-3.5 h-3.5" />
                            {m.phone}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={m.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
