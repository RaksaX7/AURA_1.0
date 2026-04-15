import { User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { authApi } from '@/app/api/apiClient';
import { useNavigate } from 'react-router';

interface ProfileDropdownProps {
  user: any;
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
}

export function ProfileDropdown({ user, isOpen, onClose, onToggle }: ProfileDropdownProps) {
  const navigate = useNavigate();

  const displayName = user
    ? (user.first_name
        ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
        : user.username)
    : 'User';

  const initials = displayName.split(' ').map((p: string) => p[0]).join('').toUpperCase().slice(0, 2);

  const handleLogout = () => {
    authApi.logout();
    navigate('/login');
    onClose();
  };

  return (
    <div className="relative ml-1">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 lg:gap-2.5 rounded-[12px] px-2 lg:px-3 text-slate-200 transition-all font-medium"
        style={{ background: '#0a1628', border: '1px solid rgba(15, 42, 69, 0.8)', height: 36 }}
      >
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-[#0dc4e0] shrink-0"
          style={{ background: 'rgba(13,196,224,0.1)', border: '1px solid rgba(13,196,224,0.2)' }}
        >
          {initials || <User className="w-[13px] h-[13px]" strokeWidth={2} />}
        </div>
        <span className="text-[13px] hidden sm:inline">{displayName}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 outline-none" onClick={onClose} />
          <div
            className="absolute right-0 top-full mt-2 w-64 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2"
            style={{ background: '#0a1628', border: '1px solid #0f2a45' }}
          >
            <div className="px-5 py-4" style={{ background: 'linear-gradient(180deg, rgba(13,196,224,0.05) 0%, transparent 100%)', borderBottom: '1px solid #0f2a45' }}>
              <p className="text-white text-[15px] font-semibold tracking-tight">{displayName}</p>
              <p className="text-[12px] mt-0.5 text-[#0dc4e0] font-medium tracking-wide uppercase">{user?.employee_role?.replace('_', ' ') || user?.role?.replace('_', ' ') || 'Staff Administrator'}</p>
              
              <div className="mt-4 space-y-2.5 text-[13px]">
                <div className="flex justify-between items-center">
                  <span style={{ color: '#4a7aa0' }}>Department</span>
                  <span className="text-slate-200 font-medium">{user?.department || 'Management'}</span>
                </div>
                {/* Shift display removed as per user request */}
                <div className="flex justify-between items-center">
                  <span style={{ color: '#4a7aa0' }}>Phone</span>
                  <span className="text-slate-200 font-medium">{user?.phone || 'N/A'}</span>
                </div>
              </div>
            </div>

            {[
              { icon: User, label: 'My Profile', onClick: () => { 
                  const role = user?.role?.toUpperCase();
                  if (role === 'ADMIN') navigate('/admin/settings');
                  else if (role === 'MANAGER') navigate('/manager/settings');
                  else if (role === 'HR') navigate('/hr/settings');
                  else navigate('/employee/profile');
                  onClose(); 
              } },
              { icon: Settings, label: 'Preferences', onClick: () => { 
                  const role = user?.role?.toUpperCase();
                  if (role === 'ADMIN') navigate('/admin/settings');
                  else if (role === 'MANAGER') navigate('/manager/settings');
                  else if (role === 'HR') navigate('/hr/settings');
                  else navigate('/employee/profile'); // Or wherever employee preferences are
                  onClose(); 
              } },
            ].map(({ icon: Ico, label, onClick }) => (
              <button
                key={label}
                onClick={onClick}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-300 hover:text-white transition-colors text-left"
                style={{ background: 'transparent' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#0d1f3a')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <Ico className="w-4 h-4" />
                {label}
              </button>
            ))}

            <div style={{ borderTop: '1px solid #0f2a45' }} />
            <button
              className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-400 hover:text-red-300 transition-colors text-left"
              style={{ background: 'transparent' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#0d1f3a')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
