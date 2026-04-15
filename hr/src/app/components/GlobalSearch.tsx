import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { 
  Search, Users, CalendarCheck, FileText, 
  QrCode, Loader2, X, ChevronRight, ExternalLink, Clock,
  Briefcase, Palmtree, PlusCircle, FilePlus, ShieldAlert, Activity
} from 'lucide-react';
import { searchApi, getAuthUser } from '@/app/api/apiClient';
import { safeFormatDate } from '@/app/utils/dateUtils';


// ─── Design Tokens (Matches AdminLayout) ──────────────────────────────
const C = {
  border:    '#0f2a45',
  cyan:      '#0dc4e0',
  textMuted: '#4a7aa0',
  textBody:  '#94a3b8',
  textHead:  '#f1f5f9',
  card:      '#081229',
  dropdown:  '#060f20',
};

interface SearchResults {
  employees: any[];
  attendance: any[];
  leaves: any[];
  holidays: any[];
  departments: any[];
}

export function GlobalSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load recent searches
  useEffect(() => {
    const saved = localStorage.getItem('recent_searches');
    if (saved) setRecentSearches(JSON.parse(saved));
  }, []);

  const saveRecentSearch = (term: string) => {
    const updated = [term, ...recentSearches.filter(t => t !== term)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recent_searches', JSON.stringify(updated));
  };

  // Close when clicking outside and Keyboard shortcuts
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Debounced search
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults(null);
      setIsLoading(false);
      setSelectedIndex(-1);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const data = await searchApi.globalSearch(query);
        setResults(data);
        setIsOpen(true);
        setSelectedIndex(-1);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  const hasResults = (results && (
    (results.employees?.length || 0) > 0 || 
    (results.attendance?.length || 0) > 0 || 
    (results.leaves?.length || 0) > 0 || 
    (results.holidays?.length || 0) > 0 || 
    (results.departments?.length || 0) > 0
  )) || (query.startsWith('+') || query.startsWith('@') || query.startsWith('!') || query.startsWith('#'));

  const getRolePrefix = () => {
    const user = getAuthUser();
    if (user?.role === 'ADMIN') return '/admin';
    if (user?.role === 'MANAGER') return '/manager';
    if (user?.role === 'HR') return '/hr';
    return '';
  };

  const ACTIONS = [
    { prefix: '+', label: 'Add Employee', sub: 'Create a new staff record', path: '/admin/employees', icon: <PlusCircle className="w-4 h-4" /> },
    { prefix: '@', label: 'Request Leave', sub: 'Submit a new leave application', path: '/hr/leave-requests', icon: <FilePlus className="w-4 h-4" /> },
    { prefix: '!', label: 'System Settings', sub: 'Configure global parameters', path: '/admin/settings', icon: <Activity className="w-4 h-4" /> },
];

  const filteredActions = ACTIONS.filter(a => 
    query.startsWith(a.prefix) || 
    a.label.toLowerCase().includes(query.toLowerCase().replace(/[+@!]/, ''))
);

  const handleNavigate = (path: string, id?: number) => {
    const prefix = getRolePrefix();
    saveRecentSearch(query);
    setIsOpen(false);
    setQuery('');
    
    // Role-specific route mapping
    let targetPath = path;
    const userRole = getAuthUser()?.role || 'USER';
    
    // Always map /admin routes to the user's role prefix if they aren't an admin
    if (path.startsWith('/admin') && userRole !== 'ADMIN') {
        const prefix = userRole.toLowerCase();
        targetPath = `/${prefix}${path.substring(6)}`;
    }
    
    navigate(id ? `${targetPath}?search_id=${id}` : targetPath);
  };

  return (
    <div className="relative group" ref={containerRef}>
      {/* Search Bar Input */}
      <div className="relative">
        <Search 
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors group-focus-within:text-cyan-400" 
          style={{ color: query ? C.cyan : C.textBody }} 
          strokeWidth={1.8} 
        />
        <input 
          ref={inputRef}
          type="text" 
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search dashboard... (Ctrl+K)" 
          className="pl-9 pr-10 py-2 rounded-xl text-[13px] w-[240px] focus:w-[320px] focus:outline-none transition-all duration-300 placeholder:text-slate-500"
          style={{ 
            background: C.card, 
            border: `1px solid ${isOpen ? 'rgba(13,196,224,0.3)' : C.border}`, 
            color: C.textHead,
            boxShadow: isOpen ? '0 0 20px rgba(13,196,224,0.1)' : 'inset 0 2px 4px rgba(0,0,0,0.2)'
          }} 
        />
        
        {/* Loading / Clear Actions */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
          ) : query && (
            <button 
              onClick={() => setQuery('')}
              className="p-1 rounded-md hover:bg-white/10 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Results Dropdown */}
      {isOpen && (
        <div 
          ref={dropdownRef}
          className="absolute right-0 mt-3 w-[420px] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden origin-top-right animate-in fade-in slide-in-from-top-4 z-[100]" 
          style={{ background: C.dropdown, border: `1px solid ${C.border}`, backdropFilter: 'blur(12px)' }}
        >
          <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
            {/* Recent Searches */}
            {recentSearches.length > 0 && !query && (
              <div className="p-2 border-b" style={{ borderColor: C.border }}>
                <p className="px-3 py-2 text-[10px] text-slate-500 uppercase font-bold tracking-widest">Recent Searches</p>
                {recentSearches.map((s, i) => (
                  <button 
                    key={i} 
                    onClick={() => setQuery(s)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all hover:bg-white/5 text-left group"
                  >
                    <Clock className="w-4 h-4 text-slate-600 group-hover:text-cyan-400" />
                    <span className="text-[13px] text-slate-300 group-hover:text-white">{s}</span>
                  </button>
                ))}
              </div>
            )}

            {!isLoading && query.length >= 2 && !hasResults ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Search className="w-6 h-6 text-slate-600" />
                </div>
                <p className="text-white text-sm font-medium">No results found for "{query}"</p>
                <p className="text-slate-500 text-xs mt-1">Try searching for names, IDs, departments, or use prefixes (+, @, !).</p>
              </div>
            ) : (
              <>
                {/* Actions (Commands) */}
                {filteredActions.length > 0 && query.length >= 1 && (
                    <ResultCategory 
                        title="Actions & Commands" 
                        icon={<Activity className="w-4 h-4" />} 
                        count={filteredActions.length}
                        items={filteredActions.map(a => ({
                            label: a.label,
                            sub: a.sub,
                            path: a.path,
                            customIcon: a.icon
                        }))}
                        onSelect={(path) => handleNavigate(path)}
                    />
                )}

                {/* Employees */}
                {results?.employees && results.employees.length > 0 && (
                  <ResultCategory 
                    title="Employees" 
                    icon={<Users className="w-4 h-4" />} 
                    count={results.employees.length}
                    items={results.employees.map(emp => ({
                        id: emp.id,
                        label: emp.name || 'Unknown',
                        sub: `${emp.employee_id} • ${emp.department || 'No Dept'}`,
                        path: '/admin/employees'
                    }))}
                    onSelect={handleNavigate}
                  />
                )}

                {/* Attendance */}
                {results?.attendance && results.attendance.length > 0 && (
                  <ResultCategory 
                    title="Attendance" 
                    icon={<CalendarCheck className="w-4 h-4" />} 
                    count={results.attendance.length}
                    items={results.attendance.map(att => ({
                        id: att.id,
                        label: att.name || 'Unknown',
                        sub: `${att.date} • ${att.status}`,
                        path: '/admin/attendance'
                    }))}
                    onSelect={handleNavigate}
                  />
                )}

                {/* Leave Requests */}
                {results?.leaves && results.leaves.length > 0 && (
                  <ResultCategory 
                    title="Leave Requests" 
                    icon={<FileText className="w-4 h-4" />} 
                    count={results.leaves.length}
                    items={results.leaves.map(lv => ({
                        id: lv.id,
                        label: lv.name || 'Unknown',
                        sub: `${lv.leave_type} • ${lv.status}`,
                        path: '/admin/leave-requests'
                    }))}
                    onSelect={handleNavigate}
                  />
                )}

                {/* Holidays */}
                {results?.holidays && results.holidays.length > 0 && (
                  <ResultCategory 
                    title="Holidays & Events" 
                    icon={<Palmtree className="w-4 h-4" />} 
                    count={results.holidays.length}
                    items={results.holidays.map(h => ({
                      id: h.id,
                      label: h.name,
                      sub: `${h.date} • ${h.holiday_type}`,
                      path: '/admin/holidays'
                    }))}
                    onSelect={handleNavigate}
                  />
                )}

                {/* Departments */}
                {results?.departments && results.departments.length > 0 && (
                  <ResultCategory 
                    title="Departments" 
                    icon={<Briefcase className="w-4 h-4" />} 
                    count={results.departments.length}
                    items={results.departments.map(d => ({
                      label: d.name,
                      sub: 'Department / Organization Unit',
                      path: '/admin/employees', // Filter by department on the employees page
                      id: undefined, // Or pass the name if the page supports filtering by name
                      queryParams: `?department=${encodeURIComponent(d.name)}`
                    }))}
                    onSelect={(path, id, queryParams) => {
                        const prefix = getRolePrefix();
                        navigate(`${prefix}/employees${queryParams}`);
                        setIsOpen(false);
                        setQuery('');
                    }}
                  />
                )}
              </>
            )}
          </div>
          
          {/* Footer */}
          <div className="p-3 bg-white/5 flex items-center justify-between" style={{ borderTop: `1px solid ${C.border}` }}>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              {query ? `Search results for: ${query}` : 'Enter search query...'}
            </p>
            <div className="flex gap-2">
               <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400 border border-white/5">ESC to close</span>
               <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400 border border-white/5">Ctrl+K</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultCategory({ title, icon, items, onSelect, count }: { 
  title: string; 
  icon: React.ReactNode; 
  items: any[]; 
  onSelect: (path: string, id?: number, queryParams?: string) => void;
  count: number;
}) {
  return (
    <div className="p-2 border-b last:border-0" style={{ borderColor: 'rgba(255,255,255,0.03)' }}>
      <div className="px-3 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-500 uppercase text-[10px] font-bold tracking-widest">
           {icon}
           <span>{title}</span>
        </div>
        <span className="text-[10px] text-cyan-400 font-medium opacity-60 tracking-wider">
            {count} MATCHES
        </span>
      </div>
      <div className="space-y-0.5">
        {items.map((item, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(item.path, item.id, item.queryParams)}
            className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all hover:bg-white/5 text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0 border border-white/5 group-hover:border-cyan-500/30 transition-colors shadow-sm">
              {item.customIcon || <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-white font-semibold truncate group-hover:text-cyan-300 transition-colors tracking-tight">{item.label}</div>
              <div className="text-[11px] text-slate-500 truncate font-medium">{item.sub}</div>
            </div>
            <ExternalLink className="w-3 h-3 text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>
    </div>
  );
}
