import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { QrCode, Zap, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';
import { C, EmployeeSidebar, EmployeeBottomNav, EmployeePageHeader } from './index';
import { Html5Qrcode } from 'html5-qrcode';
import { employeeScanApi } from '@/app/api/apiClient';

export function EmployeeScan() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const userName = user?.first_name
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : user?.username || 'Alex';
  const userTitle = user?.role || 'Employee';

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanStatus, setScanStatus] = useState<{ type: 'success' | 'error', message: string, work_hours?: string, session_type?: string } | null>(null);
  const isProcessing = useRef(false);

  const getLocation = (): Promise<{lat: number, lng: number}> => {
    const GPS_ERR_MSG: Record<number, string> = {
      1: 'GPS access denied. Please enable location permissions in browser settings.',
      2: 'GPS status: No signal. Move outdoors or to a window.',
      3: 'GPS request timed out. Please try again.',
      99: 'Browser blocked location because the connection is not secure (HTTPS).'
    };

    return new Promise((resolve, reject) => {
      if (!window.isSecureContext) {
        return reject(new Error(GPS_ERR_MSG[99]));
      }
      if (!navigator.geolocation) {
        return reject(new Error('Geolocation not supported by this browser'));
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => reject(new Error(GPS_ERR_MSG[err.code] || 'Please enable GPS location services to check in')),
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  };

  const useMockLocation = () => {
    // Standard NYC/Off-site location to use as fallback in dev
    return { lat: 40.7128, lng: -74.0060 };
  };

  const handleScanResult = async (data: any) => {
    if (isProcessing.current) return;
    
    let text = '';
    if (typeof data === 'string') text = data;
    else if (data && data[0] && data[0].rawValue) text = data[0].rawValue;
    else if (data && data.text) text = data.text;
    
    if (!text) return;
    
    isProcessing.current = true;
    
      // Initial haptic read confirmation
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]); 
      
      // Attempt parse
      setScanning(false);
      setLoading(true);
      setScanStatus(null);
      
      try {
        const payload = JSON.parse(text);
        if (!payload.session_id || !payload.token) throw new Error('Invalid format');
        
        // Fetch precise location before accepting the check-in
        let coords;
        try {
          coords = await getLocation();
        } catch (gpsErr: any) {
          // Automatic mock fallback in development mode if GPS fails
          // Check for dev mode via hostname or Vite meta
          const isDev = window.location.hostname === 'localhost' || 
                        window.location.hostname === '127.0.0.1' || 
                        window.location.hostname.startsWith('192.168.') ||
                        window.location.hostname.startsWith('168.43.');
          
          if (isDev) {
            console.warn("Dev: GPS failed, using mock location.", gpsErr.message);
            coords = useMockLocation();
          } else {
            throw gpsErr;
          }
        }
      
      const res = await employeeScanApi.scan({
        ...payload,
        lat: coords.lat,
        lng: coords.lng
      });
      setScanStatus({ type: 'success', message: res.message || 'Attendance Recorded', work_hours: res.work_hours, session_type: res.type });
      if (navigator.vibrate) navigator.vibrate(300); // Success long pulse
    } catch (err: any) {
      const serverMessage = err.response?.data?.detail || err.response?.data?.error;
      setScanStatus({ type: 'error', message: serverMessage || err.message || 'Invalid QR Code' });
      if (navigator.vibrate) navigator.vibrate([50, 50, 50, 50, 50]); // Error harsh pulses
    } finally {
      setLoading(false);
      setTimeout(() => {
        setScanStatus(null);
        isProcessing.current = false;
      }, 4000);
    }
  };

  const handleStartScan = () => {
    setScanStatus(null);
    setScanning(true);
  };

  // Pre-fetch location to trigger the browser permission prompt immediately on page load
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(() => {}, () => {});
    }
  }, []);

  useEffect(() => {
    let html5QrCode: Html5Qrcode | null = null;
    
    if (scanning) {
      html5QrCode = new Html5Qrcode("qr-reader");
      
      html5QrCode.start(
        { facingMode: "environment" },
        { fps: 20, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
        (decodedText) => {
          handleScanResult(decodedText);
          html5QrCode?.stop().catch(console.error);
        },
        (errorMessage) => {
          // ignore parsing errors as they fire continuously until valid scan
        }
      ).catch((err) => {
        console.error("Camera start error:", err);
        let errorMsg = 'Camera access denied or unavailable';
        if (err?.name === 'NotAllowedError') errorMsg = 'Camera permission denied. Please allow it.';
        else if (err?.name === 'NotFoundError') errorMsg = 'No rear camera found on device.';
        setScanStatus({ type: 'error', message: errorMsg });
        setScanning(false);
      });
    }

    return () => {
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(console.error);
      }
    };
  }, [scanning]);

  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen w-full flex justify-center font-sans" style={{ background: '#000D1A' }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col pb-[80px]" style={{ background: C.bg }}>

        <EmployeeSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeRoute="/employee/scan"
          onNavigate={navigate}
          userName={userName}
          userTitle={userTitle}
          onSignOut={() => { logout?.(); navigate('/login'); }}
        />

        <EmployeePageHeader subtitle="Scan to record attendance" onMenuOpen={() => setSidebarOpen(true)} />

        {/* Content */}
        <div className="flex-1 flex flex-col items-center px-5 pt-4">

          {/* Title */}
          <div className="text-center mb-6">
            <h2 className="text-[22px] font-bold" style={{ color: C.textPrimary }}>QR Check-In</h2>
            <p className="text-[13px] mt-1" style={{ color: C.textMuted }}>
              {scanStatus ? scanStatus.message : 'Scan the QR code provided by Admin'}
            </p>
          </div>

          {/* Scan Frame */}
          <div
            className="w-full rounded-3xl flex flex-col items-center justify-center relative overflow-hidden"
            style={{
              background: C.surface,
              border: `1px solid ${C.borderCyan}`,
              aspectRatio: '1',
              maxWidth: 320,
            }}
          >
            {/* Scanning animation overlay (only if scanning) */}
            {scanning && (
              <div
                className="absolute inset-0 z-10 pointer-events-none"
                style={{
                  background: 'linear-gradient(180deg, transparent 45%, rgba(0,209,255,0.15) 50%, transparent 55%)',
                  animation: 'scanLine 1.5s linear infinite',
                }}
              />
            )}

            {/* Corner L-brackets using divs */}
            <div className="absolute top-4 left-4 w-8 h-8 z-20" style={{ borderTop: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderLeft: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderRadius: '4px 0 0 0' }} />
            <div className="absolute top-4 right-4 w-8 h-8 z-20" style={{ borderTop: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderRight: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderRadius: '0 4px 0 0' }} />
            <div className="absolute bottom-4 left-4 w-8 h-8 z-20" style={{ borderBottom: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderLeft: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderRadius: '0 0 0 4px' }} />
            <div className="absolute bottom-4 right-4 w-8 h-8 z-20" style={{ borderBottom: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderRight: `2.5px solid ${scanStatus?.type === 'success' ? C.green : scanStatus?.type === 'error' ? '#EF4444' : C.cyan}`, borderRadius: '0 0 4px 0' }} />

            {/* Content Area */}
            <div className={`absolute inset-0 z-0 transition-opacity duration-300 ${scanning ? 'opacity-100 bg-black' : 'opacity-0 pointer-events-none'}`}>
               <div id="qr-reader" style={{ width: '100%', height: '100%', display: scanning ? 'block' : 'none' }}></div>
            </div>
            
            {loading && (
               <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0B1120]/80 backdrop-blur-sm">
                 <RefreshCw className="w-12 h-12 animate-spin mb-4" style={{ color: C.cyan }} />
                 <p className="text-[14px] font-bold" style={{ color: '#ffffff' }}>Verifying Details & GPS...</p>
                 <p className="text-[12px] font-medium mt-1" style={{ color: C.textMuted }}>Please wait</p>
               </div>
            )}

            {!scanning && !loading && scanStatus?.type === 'success' ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4 relative z-10" style={{ background: 'rgba(34,197,94,0.05)' }}>
                <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(34,197,94,0.15)', border: `1px solid ${C.green}` }}>
                  <CheckCircle className="w-12 h-12" style={{ color: C.green }} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold" style={{ color: C.green }}>{scanStatus.message}</h3>
                  {scanStatus.session_type === 'check-out' && scanStatus.work_hours && (
                    <div className="mt-4 px-6 py-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${C.borderCyan}` }}>
                      <p className="text-[12px] font-medium" style={{ color: C.textMuted }}>Total Hours Worked</p>
                      <p className="text-[20px] font-mono font-bold mt-0.5" style={{ color: C.cyan }}>{scanStatus.work_hours}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : !scanning && !loading && scanStatus?.type === 'error' ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4 relative z-10" style={{ background: 'rgba(239,68,68,0.05)' }}>
                <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.15)', border: `1px solid #EF4444` }}>
                  <XCircle className="w-12 h-12" style={{ color: '#EF4444' }} strokeWidth={2} />
                </div>
                <h3 className="text-[16px] font-bold" style={{ color: '#EF4444' }}>{scanStatus.message}</h3>
              </div>
            ) : null}

            {!scanning && !loading && !scanStatus && (
              <div
                className="w-28 h-28 rounded-3xl flex items-center justify-center relative z-10"
                style={{
                  background: C.surfaceAlt,
                  border: `1px solid ${C.borderCyan}`,
                }}
              >
                <QrCode className="w-16 h-16" style={{ color: C.textMuted }} strokeWidth={1.5} />
              </div>
            )}

            {/* Instruction layer */}
            {!scanning && !scanStatus && (
              <p className="mt-5 text-[13px] text-center px-6" style={{ color: C.textMuted }}>
                Position the QR code within the frame
              </p>
            )}
          </div>

          {/* Time + Location */}
          <div className="flex items-center gap-6 mt-6">
            <div className="text-center">
              <p className="text-[11px]" style={{ color: C.textMuted }}>Current Time</p>
              <p className="text-[16px] font-bold mt-0.5" style={{ color: C.textPrimary }}>{timeStr}</p>
            </div>
            <div className="w-px h-8" style={{ background: C.border }} />
            <div className="text-center">
              <p className="text-[11px]" style={{ color: C.textMuted }}>Location</p>
              <p className="text-[16px] font-bold mt-0.5" style={{ color: C.textPrimary }}>Main Office</p>
            </div>
          </div>

          {/* Development Mock location button */}
          {window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' && (
             <div className="mt-4 px-3 py-1.5 rounded-lg border border-dashed border-cyan-500/30 bg-cyan-500/5">
                <p className="text-[10px] text-cyan-500/70 font-mono text-center">Development Mode Detected</p>
             </div>
          )}

          <div className="flex-1" />

          {/* Start Scanning Button */}
          <button
            onClick={handleStartScan}
            className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 mb-4 text-[16px] font-bold active:scale-[0.98] transition-transform"
            style={{
              background: scanning || loading
                ? `linear-gradient(135deg, #00A8CC, ${C.cyan})`
                : `linear-gradient(135deg, #007A99, #009BB8)`,
              color: '#001520',
              boxShadow: scanning || loading ? `0 0 24px rgba(0,209,255,0.5)` : 'none',
              opacity: loading ? 0.7 : 1,
            }}
            disabled={scanning || loading}
          >
            {loading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Zap className="w-5 h-5" fill={scanning ? 'currentColor' : 'none'} />
            )}
            {loading ? 'Verifying...' : scanning ? 'Scanning...' : scanStatus ? 'Scan Again' : 'Start Scanning'}
          </button>
        </div>

        <EmployeeBottomNav
          activeTab="scan"
          onTabChange={(_, path) => navigate(path)}
        />
      </div>

      <style>{`
        @keyframes scanLine {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
      `}</style>
    </div>
  );
}
