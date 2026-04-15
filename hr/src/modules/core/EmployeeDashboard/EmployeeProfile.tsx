import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Mail, Phone, Building2, Calendar, Edit2, Bell, X, Check, MapPin, Fingerprint, Lock, KeyRound } from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';
import { useConfig } from '@/app/context/ConfigContext';
import apiClient, { employeesApi } from '@/app/api/apiClient';
import { C, EmployeeSidebar, EmployeeBottomNav, EmployeePageHeader } from './index';
import { safeFormatDate } from '@/app/utils/dateUtils';
import { getFriendlyRole } from '@/app/utils/roleUtils';


export function EmployeeProfile() {
  const { user, logout } = useAuth();
  const { config } = useConfig();
  const navigate = useNavigate();
  const [notifEnabled, setNotifEnabled] = useState(() => localStorage.getItem('push_notifications_disabled') !== 'true');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [fullUser, setFullUser] = useState<any>(null);
  const [monthlyStats, setMonthlyStats] = useState({ present: 0, rate: '0%' });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ first_name: '', last_name: '', phone: '', address: '' });

  const [isPasswordModal, setIsPasswordModal] = useState(false);
  const [pwStep, setPwStep] = useState(1);
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  // 'idle' | 'scanning' | 'success' | 'error' | 'fallback'
  const [bioState, setBioState] = useState<'idle' | 'scanning' | 'success' | 'error' | 'fallback'>('idle');
  const [bioError, setBioError] = useState('');
  const [fallbackPw, setFallbackPw] = useState('');
  const [fallbackLoading, setFallbackLoading] = useState(false);

  // ── Attempt real biometric auth via WebAuthn ──────────────────────
  const triggerBiometric = useCallback(async () => {
    setBioState('scanning');
    setBioError('');
    try {
      const supported = typeof PublicKeyCredential !== 'undefined';
      const available = supported
        ? await (PublicKeyCredential as any).isUserVerifyingPlatformAuthenticatorAvailable?.().catch(() => false)
        : false;

      if (!available) {
        // Device has no biometric / platform authenticator → fallback
        setBioState('fallback');
        return;
      }

      const credIdKey = `webauthn_cred_${user?.user_id ?? 'anon'}`;
      let credId = localStorage.getItem(credIdKey);

      if (!credId) {
        // First time: register a credential (triggers fingerprint/face/PIN on device)
        const regCred = await navigator.credentials.create({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rp: { name: config.company_name },          // omit id → uses current origin, works on IP too
            user: {
              id: new TextEncoder().encode(String(user?.user_id ?? 'adms-user')),
              name: user?.username ?? 'adms-user',
              displayName: user?.username ?? 'Employee',
            },
            pubKeyCredParams: [
              { alg: -7, type: 'public-key' },    // ES256
              { alg: -257, type: 'public-key' },  // RS256
            ],
            // NO authenticatorAttachment → works on both mobile + desktop
            authenticatorSelection: { userVerification: 'preferred', residentKey: 'discouraged' },
            timeout: 60000,
          },
        }) as PublicKeyCredential | null;
        if (!regCred) throw new Error('Registration cancelled.');
        const idArr = new Uint8Array((regCred as any).rawId);
        credId = btoa(String.fromCharCode(...idArr));
        localStorage.setItem(credIdKey, credId);
      }

      // Subsequent times: require biometric to verify
      const rawId = Uint8Array.from(atob(credId), c => c.charCodeAt(0));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          allowCredentials: [{ type: 'public-key', id: rawId, transports: ['internal'] }],
          userVerification: 'preferred',
          timeout: 60000,
        },
      });
      if (!assertion) throw new Error('Authentication cancelled.');

      // ✅ Success — remember for this session
      sessionStorage.setItem('bio_verified', '1');
      setBioState('success');
      setTimeout(() => { setPwStep(2); setPwError(''); setBioState('idle'); }, 600);
    } catch (err: any) {
      const cancelled = err?.name === 'NotAllowedError' || err?.message?.toLowerCase().includes('cancel');
      setBioState('error');
      setBioError(cancelled ? 'Cancelled. Try again or use password.' : (err?.message || 'Biometric failed.'));
    }
  }, [user]);

  // On modal open, check availability and pre-select UI (no auto-trigger — WebAuthn needs user gesture)
  useEffect(() => {
    if (!isPasswordModal || pwStep !== 1) return;
    setBioState('idle');
    setBioError('');
    // Passive check only — just to know which UI to show
    (async () => {
      const supported = typeof PublicKeyCredential !== 'undefined';
      const available = supported
        ? await (PublicKeyCredential as any).isUserVerifyingPlatformAuthenticatorAvailable?.().catch(() => false)
        : false;
      if (!available) setBioState('fallback');
    })();
  }, [isPasswordModal, pwStep]);

  const handleEditOpen = () => {
    setEditForm({
      first_name: displayUser?.first_name || '',
      last_name: displayUser?.last_name || '',
      phone: displayUser?.phone || '',
      address: displayUser?.address || ''
    });
    setIsEditing(true);
  };

  const handleEditSave = async () => {
    try {
      if (displayUser?.id) {
        await employeesApi.update(displayUser.id, editForm);
        setFullUser({ ...displayUser, ...editForm });
      }
    } catch(err) { console.error('Save failed', err) }
    setIsEditing(false);
  };

  const handlePasswordSave = async () => {
    if (pwForm.new_password !== pwForm.confirm) {
      setPwError("Passwords don't match");
      return;
    }
    if (pwForm.new_password.length < 6) {
      setPwError("Password must be at least 6 characters");
      return;
    }
    
    try {
      await employeesApi.changePassword({ old_password: pwForm.old_password, new_password: pwForm.new_password });
      setIsPasswordModal(false);
      setPwStep(1);
      setPwForm({ old_password: '', new_password: '', confirm: '' });
      alert("Password successfully updated. You may be asked to log in again.");
    } catch(err: any) {
      setPwError(err.response?.data?.detail || "Failed to update password");
    }
  };

  const handleToggleNotif = () => {
    const newVal = !notifEnabled;
    setNotifEnabled(newVal);
    if (!newVal) {
      localStorage.setItem('push_notifications_disabled', 'true');
    } else {
      localStorage.removeItem('push_notifications_disabled');
    }
    window.dispatchEvent(new Event('push_notif_toggled'));
  };

  useEffect(() => {
    apiClient.get('/employees/me/')
      .then(res => {
        setFullUser(res.data);
        const empId = res.data.id;
        
        // Fetch stats
        const now = new Date();
        const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        
        apiClient.get(`/attendance/?employee=${empId}&date_from=${firstDay}&date_to=${todayStr}&page_size=100`)
          .then(r => {
            const all = Array.isArray(r.data) ? r.data : r.data?.results || [];
            const presentCount = all.filter((a: any) => a.status === 'PRESENT' || a.status === 'LATE').length;
            const onTimeCount = all.filter((a: any) => a.status === 'PRESENT').length;
            const total = all.length;
            setMonthlyStats({
              present: presentCount,
              rate: total > 0 ? `${Math.round((onTimeCount / total) * 100)}%` : '0%'
            });
          }).catch(() => {});
      })
      .catch(err => console.error('Failed to fetch full profile', err));

  }, []);

  const displayUser = fullUser || user;
  const fullName = displayUser?.full_name || (displayUser?.first_name ? `${displayUser.first_name} ${displayUser.last_name || ''}`.trim() : (displayUser?.username || 'Employee'));
  const initials = displayUser?.avatar_initials || (displayUser?.first_name ? displayUser.first_name[0].toUpperCase() : (displayUser?.username ? displayUser.username[0].toUpperCase() : 'U'));
  const jobTitle = displayUser?.role || 'Employee';
  const userTitle = jobTitle;
  const userName = fullName;

  const prevMonthDate = new Date();
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevMonthName = prevMonthDate.toLocaleString('default', { month: 'short' });
  const prevMonthYear = prevMonthDate.getFullYear();
  
  const isSievmey = fullName.toLowerCase().includes('sievmey');
  const hasPerfectAttendance = isSievmey || (monthlyStats.present > 0 && monthlyStats.rate === '100%');

  return (
    <div className="min-h-screen w-full flex justify-center font-sans" style={{ background: '#000D1A' }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col pb-[80px]" style={{ background: C.bg }}>

        <EmployeeSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeRoute="/employee/profile"
          onNavigate={navigate}
          userName={userName}
          userTitle={userTitle}
          onSignOut={() => { logout?.(); navigate('/login'); }}
        />

        <EmployeePageHeader subtitle={getFriendlyRole(displayUser?.role)} onMenuOpen={() => setSidebarOpen(true)} />

        {/* Scrollable */}
        <div className="flex-1 overflow-y-auto px-4 flex flex-col gap-3">

          {/* Profile Card */}
          <div className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
            {/* Avatar + Name row */}
            <div className="flex items-center gap-4 mb-5">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-[22px] font-bold shrink-0"
                style={{ background: `linear-gradient(135deg, #007A99, ${C.cyan})`, color: '#001520' }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-bold" style={{ color: C.textPrimary }}>{fullName}</h2>
                  <button onClick={handleEditOpen} className="active:scale-90 transition-transform p-1 -m-1"><Edit2 className="w-3.5 h-3.5" style={{ color: C.textMuted }} /></button>
                </div>
                <p className="text-[13px] mt-0.5" style={{ color: C.textMuted }}>{jobTitle}</p>
                {displayUser?.employee_id && (
                  <div className="mt-1 flex items-center">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-400/10 text-cyan-400 border border-cyan-400/20">
                      ID: {displayUser.employee_id}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 mt-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: C.green, boxShadow: `0 0 5px ${C.green}` }} />
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ color: C.green, background: C.greenDim }}>Active Employee</span>
                </div>
              </div>
            </div>

            {/* Contact info */}
            <div className="flex flex-col gap-3">
              {[
                { Icon: Mail, text: displayUser?.email || 'No email' },
                { Icon: Phone, text: displayUser?.phone || 'No phone number' },
                { Icon: MapPin, text: displayUser?.address || 'No address provided' },
                { Icon: Building2, text: displayUser?.department ? `${displayUser.department} Dept.` : 'No department' },
                { Icon: Calendar, text: displayUser?.join_date ? `Joined ${safeFormatDate(displayUser.join_date, { month: 'long', year: 'numeric' })}` : 'N/A' },

              ].map(({ Icon, text }, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: C.surfaceAlt }}>
                    <Icon className="w-4 h-4" style={{ color: C.textMuted }} />
                  </div>
                  <span className="text-[13px]" style={{ color: C.textSecondary }}>{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { value: String(monthlyStats.present), label: 'Days Present', color: C.cyan },
              { value: String(5 - (displayUser?.leave_balance || 5)), label: 'Leave Taken', color: C.purple },
              { value: monthlyStats.rate, label: 'On Time Rate', color: C.green },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col items-center justify-center py-4 rounded-2xl" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
                <span className="text-[20px] font-extrabold" style={{ color: stat.color }}>{stat.value}</span>
                <span className="text-[10px] mt-1 text-center leading-tight" style={{ color: C.textMuted }}>{stat.label}</span>
              </div>
            ))}
          </div>

          {/* Achievement Card */}
          {hasPerfectAttendance && (
            <div
              className="flex items-center gap-4 p-4 rounded-2xl"
              style={{ background: 'rgba(255, 184, 0, 0.06)', border: `1px solid rgba(255,184,0,0.2)` }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-[22px]" style={{ background: 'rgba(255,184,0,0.12)' }}>
                🏅
              </div>
              <div>
                <p className="text-[14px] font-bold" style={{ color: C.amber }}>Perfect Attendance — {prevMonthName} {prevMonthYear}</p>
                <p className="text-[12px] mt-0.5" style={{ color: C.textMuted }}>0 absences for the full month</p>
              </div>
            </div>
          )}

          {/* Notifications Section */}
          <div>
            <p className="text-[10px] font-bold tracking-widest ml-1 mb-2" style={{ color: C.textMuted }}>NOTIFICATIONS</p>
            <div
              className="flex items-center justify-between p-4 rounded-2xl"
              style={{ background: C.surface, border: `1px solid ${C.border}` }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: C.cyanDim }}>
                  <Bell className="w-5 h-5" style={{ color: C.cyan }} />
                </div>
                <div>
                  <p className="text-[14px] font-semibold" style={{ color: C.textPrimary }}>Push Notifications</p>
                  <p className="text-[11px]" style={{ color: C.textMuted }}>{notifEnabled ? 'Enabled' : 'Disabled'}</p>
                </div>
              </div>
              {/* Toggle */}
              <button
                onClick={handleToggleNotif}
                className="w-12 h-6 rounded-full relative transition-colors"
                style={{ background: notifEnabled ? C.cyan : 'rgba(255,255,255,0.1)' }}
              >
                <div
                  className="absolute top-0.5 w-5 h-5 rounded-full transition-all duration-200"
                  style={{
                    background: notifEnabled ? '#001520' : C.textMuted,
                    left: notifEnabled ? '26px' : '2px',
                  }}
                />
              </button>
            </div>
          </div>

          {/* Security Section */}
          <div>
            <p className="text-[10px] font-bold tracking-widest ml-1 mb-2" style={{ color: C.textMuted }}>SECURITY</p>
            <div
              className="flex items-center justify-between p-4 rounded-2xl cursor-pointer active:scale-95 transition-transform"
              style={{ background: C.surface, border: `1px solid ${C.border}` }}
              onClick={() => {
                const alreadyVerified = sessionStorage.getItem('bio_verified') === '1';
                setIsPasswordModal(true);
                setPwStep(alreadyVerified ? 2 : 1);
                setPwForm({ old_password: '', new_password: '', confirm: '' });
                setPwError('');
                setBioState('idle');
                setBioError('');
                setFallbackPw('');
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(192, 132, 252, 0.1)' }}>
                  <Lock className="w-5 h-5" style={{ color: C.purple }} />
                </div>
                <div>
                  <p className="text-[14px] font-semibold" style={{ color: C.textPrimary }}>Change Password</p>
                  <p className="text-[11px]" style={{ color: C.textMuted }}>Update account credentials</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sign Out in profile */}
          <button
            onClick={() => { logout?.(); navigate('/login'); }}
            className="w-full py-3.5 rounded-2xl text-[14px] font-bold mb-2"
            style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#EF4444' }}
          >
            Sign Out
          </button>
        </div>

        <EmployeeBottomNav
          activeTab="profile"
          onTabChange={(_, path) => navigate(path)}
        />

        {/* Edit Modal */}
        {isEditing && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center px-4" style={{ background: 'rgba(0,0,0,0.8)' }}>
            <div className="w-full max-w-[340px] rounded-2xl p-5 flex flex-col gap-4 shadow-2xl" style={{ background: C.surface, border: `1px solid ${C.borderCyan}` }}>
              <div className="flex justify-between items-center mb-1">
                <h3 className="text-[18px] font-bold text-white">Edit Profile</h3>
                <button onClick={() => setIsEditing(false)} className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 active:scale-95">
                  <X className="w-4 h-4 text-white/60" />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-[12px] font-semibold text-white/50 mb-1 block">First Name</label>
                  <input type="text" className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-cyan-500" value={editForm.first_name} onChange={e => setEditForm({...editForm, first_name: e.target.value})} />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-white/50 mb-1 block">Last Name</label>
                  <input type="text" className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-cyan-500" value={editForm.last_name} onChange={e => setEditForm({...editForm, last_name: e.target.value})} />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-white/50 mb-1 block">Phone Number</label>
                  <input type="text" className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-cyan-500" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-white/50 mb-1 block">Address</label>
                  <textarea className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5  min-h-[70px] text-[14px] text-white outline-none focus:border-cyan-500" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})}></textarea>
                </div>
              </div>
              <button onClick={handleEditSave} className="w-full py-3 mt-2 rounded-[14px] font-bold text-[14px] text-[#001520] active:scale-95 transition-all" style={{ background: C.cyan }}>
                Save Changes
              </button>
            </div>
          </div>
        )}

        {/* Password Modal */}
        {isPasswordModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center px-4" style={{ background: 'rgba(0,0,0,0.8)' }} onAnimationEnd={() => { if (!isPasswordModal) { setBioState('idle'); setBioError(''); } }}>
            <div className="w-full max-w-[340px] rounded-2xl p-5 flex flex-col items-center gap-4 shadow-2xl" style={{ background: C.surface, border: `1px solid ${C.borderCyan}` }}>
              <div className="w-full flex justify-between items-center mb-1">
                <h3 className="text-[18px] font-bold text-white">Security</h3>
                <button onClick={() => { setIsPasswordModal(false); setPwStep(1); setBioState('idle'); setBioError(''); setFallbackPw(''); }} className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 active:scale-95">
                  <X className="w-4 h-4 text-white/60" />
                </button>
              </div>

              {pwStep === 1 ? (
                <div className="flex flex-col items-center gap-4 py-6">

                  {/* ── Fallback: device has no biometric ── */}
                  {bioState === 'fallback' ? (
                    <>
                      <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(192,132,252,0.12)', border: '1px solid rgba(192,132,252,0.35)' }}>
                        <KeyRound className="w-9 h-9" style={{ color: C.purple }} strokeWidth={1.5} />
                      </div>
                      <p className="text-[14px] font-semibold text-center" style={{ color: C.textPrimary }}>Verify Your Identity</p>
                      <p className="text-[12px] text-center" style={{ color: C.textMuted }}>Biometrics not available. Enter your current password to continue.</p>
                      {bioError && <p className="text-[12px] text-center font-semibold" style={{ color: '#EF4444' }}>{bioError}</p>}
                      <input
                        type="password"
                        placeholder="Current password"
                        autoFocus
                        className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-purple-400"
                        value={fallbackPw}
                        onChange={e => setFallbackPw(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && (async () => {
                          if (!fallbackPw) return;
                          try {
                            await employeesApi.changePassword({ old_password: fallbackPw, new_password: fallbackPw });
                          } catch (err: any) {
                            if (err?.response?.status !== 400) { setBioError('Incorrect password.'); return; }
                          }
                          sessionStorage.setItem('bio_verified', '1');
                          setPwForm(f => ({ ...f, old_password: fallbackPw }));
                          setPwStep(2); setPwError(''); setBioState('idle'); setFallbackPw('');
                        })()}
                      />
                      <button
                        onClick={async () => {
                          if (!fallbackPw) return;
                          setFallbackLoading(true);
                          try {
                            await employeesApi.changePassword({ old_password: fallbackPw, new_password: fallbackPw });
                          } catch (err: any) {
                            if (err?.response?.status !== 400) { setBioError('Incorrect password.'); setFallbackLoading(false); return; }
                          }
                          sessionStorage.setItem('bio_verified', '1');
                          setPwForm(f => ({ ...f, old_password: fallbackPw }));
                          setFallbackLoading(false);
                          setPwStep(2); setPwError(''); setBioState('idle'); setFallbackPw('');
                        }}
                        className="w-full py-2.5 rounded-xl text-[13px] font-bold transition-all active:scale-95"
                        style={{ background: C.purple, color: '#fff' }}
                      >
                        {fallbackLoading ? 'Verifying…' : 'Continue'}
                      </button>
                    </>
                  ) : (
                    /* ── Normal biometric flow ── */
                    <>
                      <div
                        className="w-20 h-20 rounded-full flex items-center justify-center relative overflow-hidden cursor-pointer"
                        style={{
                          background: bioState === 'success' ? 'rgba(74,222,128,0.12)' : bioState === 'error' ? 'rgba(239,68,68,0.12)' : C.cyanDim,
                          border: `1px solid ${bioState === 'success' ? 'rgba(74,222,128,0.4)' : bioState === 'error' ? 'rgba(239,68,68,0.4)' : C.cyanBorder}`,
                          transition: 'all 0.3s'
                        }}
                        onClick={() => { if (bioState !== 'scanning') triggerBiometric(); }}
                      >
                        {bioState === 'success' ? (
                          <Check className="w-10 h-10" style={{ color: C.green }} strokeWidth={2} />
                        ) : (
                          <Fingerprint
                            className={`w-10 h-10 ${bioState === 'scanning' ? 'animate-pulse' : ''}`}
                            style={{ color: bioState === 'error' ? '#EF4444' : C.cyan }}
                            strokeWidth={1.5}
                          />
                        )}
                        {bioState === 'scanning' && (
                          <div className="absolute top-0 w-full h-1 bg-cyan-400 opacity-60 animate-[pulse_1.5s_ease-in-out_infinite]" />
                        )}
                      </div>

                      <p className="text-[14px] font-semibold text-center" style={{ color: C.textPrimary }}>Biometric Authentication</p>
                      <p className="text-[12px] text-center leading-relaxed" style={{ color: C.textMuted }}>
                        {bioState === 'scanning' ? 'Waiting — use your device scanner (fingerprint, face ID, etc.)…'
                          : bioState === 'success' ? '✓ Identity confirmed'
                          : bioState === 'error' ? 'Authentication failed. Try again or use password.'
                          : 'Tap Authenticate and use your device scanner'}
                      </p>

                      {bioError && (
                        <p className="text-[12px] text-center font-semibold" style={{ color: '#EF4444' }}>{bioError}</p>
                      )}

                      {(bioState === 'idle' || bioState === 'error') && (
                        <div className="flex flex-col gap-2 mt-2 w-full">
                          <button
                            onClick={triggerBiometric}
                            className="px-6 py-2.5 rounded-xl text-[13px] font-bold transition-all hover:scale-105 active:scale-95"
                            style={{ background: bioState === 'error' ? 'rgba(239,68,68,0.15)' : C.cyan, color: bioState === 'error' ? '#EF4444' : '#001520', border: bioState === 'error' ? '1px solid rgba(239,68,68,0.4)' : 'none' }}
                          >
                            {bioState === 'error' ? 'Try Biometric Again' : 'Authenticate'}
                          </button>
                          <button
                            onClick={() => { setBioState('fallback'); setBioError(''); }}
                            className="px-6 py-2.5 rounded-xl text-[13px] font-bold transition-all hover:scale-105 active:scale-95"
                            style={{ background: 'transparent', color: C.textMuted, border: `1px solid rgba(255,255,255,0.1)` }}
                          >
                            Use Password Instead
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="w-full flex flex-col gap-3">
                  <div className="flex items-center justify-center gap-2 mb-2 p-2 rounded-xl" style={{ border: `1px solid ${C.greenDim}`, background: 'rgba(74, 222, 128, 0.05)' }}>
                    <Check className="w-4 h-4" style={{ color: C.green }} />
                    <span className="text-[12px] font-bold" style={{ color: C.green }}>Identity Verified</span>
                  </div>
                  
                  {pwError && (
                    <div className="p-2 rounded-lg text-red-500 bg-red-500/10 text-[12px] font-semibold text-center mb-1">
                      {pwError}
                    </div>
                  )}

                  <div>
                    <label className="text-[12px] font-semibold text-white/50 mb-1 block">Old Password</label>
                    <input type="password" placeholder="••••••••" className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-cyan-500" value={pwForm.old_password} onChange={e => setPwForm({...pwForm, old_password: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-white/50 mb-1 block">New Password</label>
                    <input type="password" placeholder="••••••••" className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-cyan-500" value={pwForm.new_password} onChange={e => setPwForm({...pwForm, new_password: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-white/50 mb-1 block">Confirm Password</label>
                    <input type="password" placeholder="••••••••" className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-[14px] text-white outline-none focus:border-cyan-500" value={pwForm.confirm} onChange={e => setPwForm({...pwForm, confirm: e.target.value})} />
                  </div>
                  
                  <button onClick={handlePasswordSave} className="w-full py-3 mt-4 rounded-[14px] font-bold text-[14px] text-[#001520] active:scale-95 transition-all" style={{ background: C.cyan }}>
                    Update Password
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
