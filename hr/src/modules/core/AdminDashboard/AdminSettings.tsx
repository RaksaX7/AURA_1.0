import { useState, useEffect, useCallback } from 'react';
import { Settings, Clock, Bell, Shield, Save, RefreshCw, CheckCircle } from 'lucide-react';
import apiClient from '@/app/api/apiClient';

const C = { card: '#111827', border: 'rgba(255,255,255,0.06)', textM: '#64748b', textB: '#94a3b8', textH: '#f1f5f9', cyan: '#2dd4bf', green: '#4ade80', amber: '#fbbf24', red: '#f87171', purple: '#c084fc' };

// ─── Toggle ───────────────────────────────────────────────────────────
function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className="relative w-11 h-6 rounded-full transition-colors shrink-0"
      style={{ background: on ? C.cyan : '#1a2236' }}>
      <span className="absolute top-1 w-4 h-4 rounded-full transition-all"
        style={{ background: on ? '#0c0e1a' : '#64748b', left: on ? '1.25rem' : '0.25rem' }} />
    </button>
  );
}

// ─── Input Field ─────────────────────────────────────────────────────
function InputField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-4">
      <span className="text-[14px] w-40 shrink-0" style={{ color: C.textB }}>{label}</span>
      <input
        type="text" value={value}
        onChange={e => onChange(e.target.value)}
        className="flex-1 px-4 py-2.5 rounded-xl text-[14px] focus:outline-none transition-all"
        style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${C.border}`, color: C.textH }}
      />
    </div>
  );
}

// ─── Default Settings ─────────────────────────────────────────────────
const DEFAULTS = {
  company_name:         'HR ADMS Corp.',
  admin_email:          'admin@hradms.com',
  timezone:             'UTC+7',
  date_format:          'DD/MM/YYYY',
  work_start_time:      '09:00',
  work_end_time:        '17:00',
  late_threshold:       '15',
  grace_period:         '5',
  notif_late:           true,
  notif_report:         true,
  notif_leave:          true,
  notif_alerts:         false,
  sec_2fa:              true,
  sec_timeout:          true,
  sec_audit:            true,
  sec_ip:               false,
};

type SettingsState = typeof DEFAULTS;

// ─── Save status type ─────────────────────────────────────────────────
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function AdminSettings() {
  const [settings, setSettings] = useState<SettingsState>(DEFAULTS);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [loading, setLoading] = useState(true);

  // Load settings from backend on mount
  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/admin/settings/');
      const data: { key: string; value: string }[] = Array.isArray(res.data) ? res.data : [];
      const merged = { ...DEFAULTS };
      data.forEach(({ key, value }) => {
        if (key in merged) {
          if (typeof (merged as any)[key] === 'boolean') {
            (merged as any)[key] = value === 'true';
          } else {
            (merged as any)[key] = value;
          }
        }
      });
      setSettings(merged);
    } catch {
      // Fall through to defaults silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  // Save all settings to backend
  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      const promises = Object.entries(settings).map(([key, value]) =>
        apiClient.post('/admin/settings/', {
          key,
          value: String(value),
          category: key.startsWith('notif_') ? 'notification'
                  : key.startsWith('sec_')   ? 'security'
                  : key.startsWith('work_') || key === 'late_threshold' || key === 'grace_period' ? 'attendance'
                  : 'general',
        }).catch(() => null)
      );
      await Promise.all(promises);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }
  };

  // Reset to defaults
  const handleReset = async () => {
    setSaveStatus('saving');
    try {
      await Promise.all([
        apiClient.post('/admin/settings/reset/', { category: 'general' }),
        apiClient.post('/admin/settings/reset/', { category: 'attendance' }),
        apiClient.post('/admin/settings/reset/', { category: 'notification' }),
        apiClient.post('/admin/settings/reset/', { category: 'security' }),
      ]);
      setSettings(DEFAULTS);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }
  };

  const set = (key: keyof SettingsState) => (val: string | boolean) =>
    setSettings(prev => ({ ...prev, [key]: val }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: C.cyan, borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[28px] font-bold text-white tracking-tight">Admin Settings</div>
          <p className="text-[14px] mt-1" style={{ color: C.textM }}>Configure system preferences and administration options</p>
        </div>
        {saveStatus === 'saved' && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold"
            style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.25)', color: C.green }}>
            <CheckCircle className="w-4 h-4" /> Settings saved
          </div>
        )}
        {saveStatus === 'error' && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold"
            style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)', color: C.red }}>
            Save failed — check connection
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* General Settings */}
        <div className="rounded-2xl p-6 space-y-4" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(45,212,191,0.1)' }}>
              <Settings className="w-4 h-4" style={{ color: C.cyan }} strokeWidth={1.8} />
            </div>
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>General Settings</h3>
          </div>
          <InputField label="Company Name"  value={settings.company_name}  onChange={set('company_name')} />
          <InputField label="Admin Email"   value={settings.admin_email}   onChange={set('admin_email')} />
          <InputField label="Time Zone"     value={settings.timezone}      onChange={set('timezone')} />
          <InputField label="Date Format"   value={settings.date_format}   onChange={set('date_format')} />
        </div>

        {/* Attendance Settings */}
        <div className="rounded-2xl p-6 space-y-4" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(251,191,36,0.1)' }}>
              <Clock className="w-4 h-4" style={{ color: C.amber }} strokeWidth={1.8} />
            </div>
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Attendance Settings</h3>
          </div>
          <InputField label="Work Start Time"  value={settings.work_start_time}  onChange={set('work_start_time')} />
          <InputField label="Work End Time"    value={settings.work_end_time}    onChange={set('work_end_time')} />
          <InputField label="Late Threshold"   value={settings.late_threshold + ' minutes'} onChange={v => set('late_threshold')(v.replace(' minutes', '').trim())} />
          <InputField label="Grace Period"     value={settings.grace_period + ' minutes'}   onChange={v => set('grace_period')(v.replace(' minutes', '').trim())} />
        </div>

        {/* Notification Settings */}
        <div className="rounded-2xl p-6 space-y-4" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(192,132,252,0.1)' }}>
              <Bell className="w-4 h-4" style={{ color: C.purple }} strokeWidth={1.8} />
            </div>
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Notification Settings</h3>
          </div>
          {[
            { label: 'Email notifications for late arrivals', key: 'notif_late'   as const },
            { label: 'Daily attendance report email',         key: 'notif_report' as const },
            { label: 'Leave request notifications',           key: 'notif_leave'  as const },
            { label: 'System alerts and updates',             key: 'notif_alerts' as const },
          ].map(t => (
            <div key={t.key} className="flex items-center justify-between gap-4 py-1">
              <span className="text-[14px]" style={{ color: C.textB }}>{t.label}</span>
              <Toggle on={!!settings[t.key]} onChange={() => set(t.key)(!settings[t.key])} />
            </div>
          ))}
        </div>

        {/* Security Settings */}
        <div className="rounded-2xl p-6 space-y-4" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(248,113,113,0.1)' }}>
              <Shield className="w-4 h-4" style={{ color: C.red }} strokeWidth={1.8} />
            </div>
            <h3 className="text-[16px] font-bold" style={{ color: C.textH }}>Security Settings</h3>
          </div>
          {[
            { label: 'Two-factor authentication',        key: 'sec_2fa'     as const },
            { label: 'Session timeout after 30 minutes', key: 'sec_timeout' as const },
            { label: 'Audit all admin actions',          key: 'sec_audit'   as const },
            { label: 'IP whitelist enforcement',         key: 'sec_ip'      as const },
          ].map(t => (
            <div key={t.key} className="flex items-center justify-between gap-4 py-1">
              <span className="text-[14px]" style={{ color: C.textB }}>{t.label}</span>
              <Toggle on={!!settings[t.key]} onChange={() => set(t.key)(!settings[t.key])} />
            </div>
          ))}
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-end gap-3 pt-6" style={{ borderTop: `1px solid ${C.border}` }}>
        <button
          onClick={handleReset}
          disabled={saveStatus === 'saving'}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all hover:bg-white/5 active:scale-95 disabled:opacity-50"
          style={{ background: 'transparent', border: `1px solid ${C.border}`, color: C.textB }}>
          <RefreshCw className="w-4 h-4" /> Reset to Defaults
        </button>
        <button
          onClick={handleSave}
          disabled={saveStatus === 'saving'}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13px] font-bold transition-all hover:brightness-110 active:scale-95 disabled:opacity-60"
          style={{ background: C.cyan, color: '#0c0e1a' }}>
          {saveStatus === 'saving'
            ? <><RefreshCw className="w-4 h-4 animate-spin" /> Saving…</>
            : <><Save className="w-4 h-4" /> Save Changes</>
          }
        </button>
      </div>
    </div>
  );
}
