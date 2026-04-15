import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { AlertCircle, ShieldAlert, ArrowRight } from 'lucide-react';
import { getAuthUser } from '@/app/api/apiClient';
import { useAuth } from '@/app/context/AuthContext';
import { useConfig } from '@/app/context/ConfigContext';

/* ═══════════════════════════════════════════════════════════════════════
   TYPES
═══════════════════════════════════════════════════════════════════════ */
interface Star {
  x: number; y: number;
  vx: number; vy: number;
  baseX: number; baseY: number;
  size: number;
  alpha: number;
  baseAlpha: number;
  layer: number;       // 0=far, 1=mid, 2=close
  pulse: number;
  pulseSpeed: number;
  driftX: number; driftY: number;
  driftPhase: number; driftSpeed: number;
}

/* ═══════════════════════════════════════════════════════════════════════
   PARTICLE CANVAS
═══════════════════════════════════════════════════════════════════════ */
const mouse = { x: -9999, y: -9999, active: false };

function ParticleCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    let raf: number;

    // We increase float speed and drift amplitude, and reduce return force so they feel "floaty"
    // Also increased repelRadius and force so they react easily to mouse movement.
    const layers = [
      { count: 80,  sizeMin: 0.15, sizeMax: 0.7,  alphaMin: 0.12, alphaMax: 0.35, drift: 0.8, repelR: 100, repelF: 0.3,  returnF: 0.008 },
      { count: 70,  sizeMin: 0.7,  sizeMax: 1.4,  alphaMin: 0.25, alphaMax: 0.60, drift: 1.4, repelR: 140, repelF: 0.5,  returnF: 0.012 },
      { count: 40,  sizeMin: 1.4,  sizeMax: 2.2,  alphaMin: 0.45, alphaMax: 0.85, drift: 2.2, repelR: 180, repelF: 0.8,  returnF: 0.018 },
    ];

    const stars: Star[] = [];

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const onMouse = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };
    window.addEventListener('mousemove', onMouse);

    // Spawn stars
    layers.forEach((l, li) => {
      for (let i = 0; i < l.count; i++) {
        const x = Math.random() * window.innerWidth;
        const y = Math.random() * window.innerHeight;
        const baseAlpha = l.alphaMin + Math.random() * (l.alphaMax - l.alphaMin);
        stars.push({
          x, y, baseX: x, baseY: y,
          vx: 0, vy: 0,
          size: l.sizeMin + Math.random() * (l.sizeMax - l.sizeMin),
          alpha: baseAlpha,
          baseAlpha,
          layer: li,
          pulse: Math.random() * Math.PI * 2,
          pulseSpeed: 0.004 + Math.random() * 0.012,
          driftX: 0, driftY: 0,
          driftPhase: Math.random() * Math.PI * 2,
          driftSpeed: l.drift * (0.0006 + Math.random() * 0.0008), 
        });
      }
    });

    const FRICTION = 0.92; // Less friction = more glide when pushed

    const draw = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (mouse.active) {
        const cg = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 220);
        cg.addColorStop(0, 'rgba(56,189,248,0.055)');
        cg.addColorStop(0.5, 'rgba(56,189,248,0.018)');
        cg.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const cfg = layers[s.layer];

        // Smoother, larger amplitude drift
        s.driftPhase += s.driftSpeed;
        const newDriftX = Math.sin(s.driftPhase) * 40 * cfg.drift;
        const newDriftY = Math.cos(s.driftPhase * 0.7 + 1.3) * 30 * cfg.drift;
        
        // Base coordinate itself drifts slowly
        s.baseX += (newDriftX - s.driftX) * 0.05;
        s.baseY += (newDriftY - s.driftY) * 0.05;
        // Continuous slow panning
        s.baseX += cfg.drift * 0.15;
        s.baseY -= cfg.drift * 0.08;

        s.driftX = newDriftX;
        s.driftY = newDriftY;

        // Wrap edges: we must wrap BOTH base coordinates AND actual coordinates
        // to prevent the spring physics from violently pulling particles across the screen
        if (s.baseX < -50) {
          s.baseX += canvas.width + 100;
          s.x += canvas.width + 100;
        } else if (s.baseX > canvas.width + 50) {
          s.baseX -= canvas.width + 100;
          s.x -= canvas.width + 100;
        }
        
        if (s.baseY < -50) {
          s.baseY += canvas.height + 100;
          s.y += canvas.height + 100;
        } else if (s.baseY > canvas.height + 50) {
          s.baseY -= canvas.height + 100;
          s.y -= canvas.height + 100;
        }

        // Mouse repulsion
        const dx = s.x - mouse.x;
        const dy = s.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const proximity = Math.max(0, 1 - dist / 200);

        if (dist < cfg.repelR) {
          // Stronger force curve as it gets closer
          const force = ((cfg.repelR - dist) / cfg.repelR) ** 1.2;
          s.vx += (dx / dist) * force * cfg.repelF;
          s.vy += (dy / dist) * force * cfg.repelF;
        }

        // Gentle spring back to base drift coordinates
        s.vx += (s.baseX - s.x) * cfg.returnF;
        s.vy += (s.baseY - s.y) * cfg.returnF;
        
        s.vx *= FRICTION;
        s.vy *= FRICTION;
        
        s.x += s.vx;
        s.y += s.vy;

        s.pulse += s.pulseSpeed;
        const twinkle = 0.65 + 0.35 * Math.sin(s.pulse);
        s.alpha = s.baseAlpha * twinkle + proximity * 0.6;
        s.alpha = Math.min(1, s.alpha);

        const R = s.size * (3 + proximity * 5 + s.layer * 0.8);
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
        const isClose = proximity > 0.1;
        g.addColorStop(0,   isClose ? `rgba(120,240,255,${s.alpha})` : `rgba(190,235,255,${s.alpha})`);
        g.addColorStop(0.35, `rgba(80,180,255,${s.alpha * 0.40})`);
        g.addColorStop(1,   'rgba(0,0,0,0)');
        
        ctx.beginPath();
        ctx.arc(s.x, s.y, R, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240,250,255,${s.alpha})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   CSS
═══════════════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

*, *::before, *::after { font-family: 'Inter', system-ui, sans-serif; box-sizing: border-box; }

/* ── Animations ── */
@keyframes cardFloat {
  0%,100% { transform: translateY(0px); }
  50%      { transform: translateY(-8px); }
}
@keyframes cardIn {
  from { opacity: 0; transform: translateY(36px) scale(.95); }
  to   { opacity: 1; transform: translateY(0)    scale(1); }
}
@keyframes logoBreath {
  0%,100% { box-shadow: 0 0 0 0   rgba(56,189,248,0),   0 0 28px 6px rgba(56,189,248,0.28); }
  50%      { box-shadow: 0 0 0 10px rgba(56,189,248,0.10), 0 0 48px 10px rgba(56,189,248,0.48); }
}
@keyframes errIn    { from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)} }
@keyframes shimmer  { 0%{transform:translateX(-110%)} 100%{transform:translateX(220%)} }
@keyframes spin     { to{transform:rotate(360deg)} }
@keyframes progress { from{width:0%} to{width:100%} }
@keyframes glowPulse{ 0%,100%{opacity:.55}50%{opacity:1} }
/* ── Premium Soft Aurora Glassmorphism ── */
@keyframes orbSlow1 {
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  33%  { transform: translate3d(8%, 15%, 0) scale(1.1); }
  66%  { transform: translate3d(-5%, 8%, 0) scale(0.9); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes orbSlow2 {
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  33%  { transform: translate3d(-10%, -10%, 0) scale(1.05); }
  66%  { transform: translate3d(12%, -5%, 0) scale(0.95); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes orbSlow3 {
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  33%  { transform: translate3d(10%, -8%, 0) scale(0.9); }
  66%  { transform: translate3d(-8%, 12%, 0) scale(1.05); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
}

.lc-aurora-wrap {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.lc-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(150px);
  mix-blend-mode: soft-light;
  will-change: transform;
}

/* Cyan / Vibrant Blue */
.lc-orb-1 {
  top: -10%; left: -10%;
  width: 60vw; height: 60vh;
  background: radial-gradient(circle, rgba(14, 165, 233, 0.35) 0%, transparent 70%);
  animation: orbSlow1 22s infinite ease-in-out;
}

/* Indigo */
.lc-orb-2 {
  bottom: -20%; right: -10%;
  width: 70vw; height: 75vh;
  background: radial-gradient(circle, rgba(79, 70, 229, 0.30) 0%, transparent 70%);
  animation: orbSlow2 26s infinite ease-in-out;
}

/* Soft Navy / Cyan highlight */
.lc-orb-3 {
  top: 25%; left: 30%;
  width: 50vw; height: 60vh;
  background: radial-gradient(circle, rgba(6, 182, 212, 0.28) 0%, transparent 70%);
  animation: orbSlow3 20s infinite ease-in-out;
}

/* ── Card ── */
.lc-wrap {
  animation: cardIn .6s cubic-bezier(.22,1.2,.5,1) both;
}
.lc-card {
  position: relative;
  background: linear-gradient(158deg,
    rgba(13,24,52,0.95) 0%,
    rgba(7,14,36,0.97)  60%,
    rgba(5,10,28,0.98)  100%
  );
  border: 1px solid rgba(56,189,248,0.16);
  border-radius: 26px;
  padding: 48px 42px 44px;
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
  box-shadow:
    0 0 0 1px rgba(255,255,255,0.04) inset,
    0 0 120px rgba(56,189,248,0.07),
    0 40px 80px rgba(0,0,0,0.65);
  /* floating */
  animation: cardFloat 5s ease-in-out infinite;
  transition: box-shadow .3s ease;
  will-change: transform;
  overflow: hidden;
}
.lc-card:hover {
  box-shadow:
    0 0 0 1px rgba(56,189,248,0.22) inset,
    0 0 160px rgba(56,189,248,0.14),
    0 40px 100px rgba(0,0,0,0.70);
}

/* top gradient accent */
.lc-top-light {
  position: absolute;
  top: 0; left: 50%;
  transform: translateX(-50%);
  width: 70%;
  height: 2px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(56,189,248,0.5) 35%,
    rgba(147,197,253,0.8) 50%,
    rgba(56,189,248,0.5) 65%,
    transparent 100%
  );
  animation: topLight .9s .3s ease both;
}
.lc-top-glow {
  position: absolute;
  top: -60px; left: 50%;
  transform: translateX(-50%);
  width: 260px; height: 120px;
  background: radial-gradient(ellipse, rgba(56,189,248,0.18) 0%, transparent 70%);
  border-radius: 50%;
  pointer-events: none;
  animation: glowPulse 3s ease-in-out infinite;
}

/* spotlight layer (cursor) */
.lc-spotlight {
  position: absolute; inset: 0; border-radius: 26px;
  pointer-events: none; opacity: 0;
  transition: opacity .3s ease;
  z-index: 0;
}
.lc-inner { position: relative; z-index: 1; }

/* soft glow blob behind card */
.lc-blob {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 480px; height: 280px;
  background: radial-gradient(ellipse, rgba(56,189,248,0.14) 0%, transparent 70%);
  border-radius: 50%;
  pointer-events: none;
  filter: blur(24px);
  animation: glowPulse 3.5s 1s ease-in-out infinite;
  z-index: 0;
}

/* ── Logo ── */
.lc-logo {
  width: 74px; height: 74px;
  border-radius: 22px;
  background: linear-gradient(145deg, #38bdf8 0%, #2563eb 100%);
  display: flex; align-items: center; justify-content: center;
  animation: logoBreath 3.2s ease-in-out infinite;
  box-shadow: 0 0 28px 6px rgba(56,189,248,0.28);
}

/* ── Inputs ── */
.lc-input {
  width: 100%;
  background: rgba(255,255,255,0.042);
  border: 1px solid rgba(255,255,255,0.09);
  border-radius: 13px;
  color: #e2e8f0;
  font-size: 14px;
  font-weight: 400;
  padding: 14px 46px;
  outline: none;
  caret-color: #38bdf8;
  transition:
    border-color .2s ease,
    box-shadow .2s ease,
    background .2s ease;
}
.lc-input::placeholder { color: rgba(148,163,184,0.48); }
.lc-input.focus {
  background: rgba(56,189,248,0.06);
  border-color: rgba(56,189,248,0.50);
  box-shadow:
    0 0 0 3px  rgba(56,189,248,0.13),
    0 0 20px   rgba(56,189,248,0.16),
    0 0 40px   rgba(56,189,248,0.06),
    inset 0 1px 0 rgba(255,255,255,0.05);
}

/* ── Button ── */
.lc-btn {
  position: relative; overflow: hidden;
  width: 100%;
  background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%);
  border: none; border-radius: 14px;
  color: #fff; font-size: 15px; font-weight: 700; letter-spacing: .3px;
  padding: 15px 20px;
  cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  box-shadow:
    0 4px 24px rgba(14,165,233,0.40),
    0 0 0 1px rgba(255,255,255,0.08) inset;
  transition:
    transform .20s cubic-bezier(.34,1.56,.64,1),
    box-shadow .22s ease;
}
.lc-btn:not(:disabled):hover {
  transform: scale(1.028) translateY(-1px);
  box-shadow:
    0 8px 36px rgba(14,165,233,0.58),
    0 0 0 1px rgba(255,255,255,0.12) inset;
}
.lc-btn:not(:disabled):active {
  transform: scale(.975) translateY(1px);
  box-shadow: 0 2px 12px rgba(14,165,233,0.30);
}
.lc-btn:disabled { opacity: .72; cursor: not-allowed; }

/* shimmer on hover */
.lc-btn::before {
  content: '';
  position: absolute; top: 0; left: 0;
  width: 40%; height: 100%;
  background: linear-gradient(90deg,
    transparent,
    rgba(255,255,255,0.32),
    transparent
  );
  transform: translateX(-120%);
  transition: none;
}
.lc-btn:not(:disabled):hover::before {
  animation: shimmer .7s ease;
}

/* border glow on hover */
.lc-btn::after {
  content: '';
  position: absolute; inset: 0; border-radius: 14px;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0);
  transition: box-shadow .2s ease;
}
.lc-btn:not(:disabled):hover::after {
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.18);
}

/* ── Spinner ── */
.lc-spinner {
  width: 17px; height: 17px;
  border: 2.5px solid rgba(255,255,255,0.22);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin .75s linear infinite;
  flex-shrink: 0;
}
.lc-progress {
  position: absolute; bottom: 0; left: 0; height: 3px;
  background: linear-gradient(90deg, rgba(255,255,255,0.3), rgba(255,255,255,0.65));
  border-radius: 0 0 14px 14px;
  animation: progress 1.6s ease-in-out infinite;
}

/* ── Error ── */
.lc-err { animation: errIn .28s ease both; }

/* ── Icon transition ── */
.lc-icon { transition: color .2s ease; }
`;

/* ═══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════ */
export function Login() {
  const [username,  setUsername]  = useState('');
  const [password,  setPassword]  = useState('');
  const [showPass,  setShowPass]  = useState(false);
  const [error,     setError]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [userFocus, setUserFocus] = useState(false);
  const [passFocus, setPassFocus] = useState(false);

  const navigate   = useNavigate();
  const location   = useLocation();
  const { login }  = useAuth();
  const { config } = useConfig();
  const routeError = (location.state as any)?.error || '';

  /* ── refs ── */
  const wrapRef     = useRef<HTMLDivElement>(null);
  const cardRef     = useRef<HTMLDivElement>(null);
  const spotRef     = useRef<HTMLDivElement>(null);

  /* ── Card: spotlight + 3D tilt + parallax ── */
  useEffect(() => {
    const card = cardRef.current;
    const spot = spotRef.current;
    const wrap = wrapRef.current;
    if (!card || !spot || !wrap) return;

    let isOver = false;
    let targetRX = 0, targetRY = 0, currentRX = 0, currentRY = 0;
    let raf: number;

    // Lerp loop for smooth tilt
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const tick = () => {
      currentRX = lerp(currentRX, targetRX, 0.09);
      currentRY = lerp(currentRY, targetRY, 0.09);
      card.style.transform = isOver
        ? `perspective(900px) rotateX(${currentRX}deg) rotateY(${currentRY}deg) translateY(-8px)`
        : `perspective(900px) rotateX(${currentRX}deg) rotateY(${currentRY}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Spotlight
      spot.style.background = `radial-gradient(400px circle at ${x}px ${y}px,
        rgba(56,189,248,0.12) 0%,
        rgba(56,189,248,0.04) 45%,
        transparent 70%)`;
      spot.style.opacity = '1';

      // Tilt
      const cx = rect.width  / 2;
      const cy = rect.height / 2;
      targetRX = -((y - cy) / cy) * 5;
      targetRY =  ((x - cx) / cx) * 5;
    };

    const onEnter = () => { isOver = true; };
    const onLeave = () => {
      isOver = false;
      targetRX = 0;
      targetRY = 0;
      spot.style.opacity = '0';
    };

    // Parallax on full window
    const onWindowMove = (e: MouseEvent) => {
      const px = (e.clientX / window.innerWidth  - 0.5) * 22;
      const py = (e.clientY / window.innerHeight - 0.5) * 14;
      wrap.style.transform = `translate(${px}px, ${py}px)`;
    };

    card.addEventListener('mousemove',  onMove);
    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    window.addEventListener('mousemove', onWindowMove);

    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener('mousemove',  onMove);
      card.removeEventListener('mouseenter', onEnter);
      card.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('mousemove', onWindowMove);
    };
  }, []);

  /* ── Login handler ── */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(username, password);
      const user = getAuthUser();
      const role = user?.role?.toUpperCase() || 'USER';
      switch (role) {
        case 'ADMIN':   navigate('/admin/dashboard');    break;
        case 'HR':      navigate('/hr/dashboard');       break;
        case 'MANAGER': navigate('/manager/dashboard');  break;
        default:        navigate('/employee/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  /* ── Render ── */
  return (
    <>
      <style>{CSS}</style>

      {/* ── Full-screen dark navy space ── */}
      <div style={{
        minHeight: '100vh',
        background: '#040914',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px', position: 'relative', overflow: 'hidden',
      }}>

        {/* animated soft blue aurora (Placed behind particles) */}
        <div className="lc-aurora-wrap">
          <div className="lc-orb lc-orb-1" />
          <div className="lc-orb lc-orb-2" />
          <div className="lc-orb lc-orb-3" />
        </div>

        {/* particles */}
        <ParticleCanvas />

        {/* ── Card wrapper (parallax target) ── */}
        <div
          ref={wrapRef}
          className="lc-wrap"
          style={{ position:'relative', zIndex:1, width:'100%', maxWidth:440, transition:'transform .1s linear', willChange:'transform' }}
        >
          {/* soft glow blob behind card */}
          <div className="lc-blob" />

          {/* ── THE CARD ── */}
          <div ref={cardRef} className="lc-card">

            {/* top gradient line */}
            <div className="lc-top-light" />
            {/* top glow emanation */}
            <div className="lc-top-glow" />
            {/* cursor spotlight */}
            <div ref={spotRef} className="lc-spotlight" />

            {/* ── Content ── */}
            <div className="lc-inner">
              {/* Logo + Title */}
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', marginBottom:30 }}>
                <div style={{ 
                  width: 110, height: 110, 
                  marginBottom: 24, 
                  borderRadius: 24,
                  background: 'rgba(56,189,248,0.02)', 
                  border: '1px solid rgba(56,189,248,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  overflow: 'hidden'
                }}>
                  <img
                    src="/aura_login_logo_new.png"
                    alt="AURA"
                    style={{ width: '100%', height: '100%', objectFit: 'contain', transform: 'scale(1.7)' }}
                  />
                </div>

                <h1 style={{ margin:0, fontSize:26, fontWeight:900, color:'#f1f5f9', letterSpacing:'-0.5px', textAlign:'center', lineHeight:1.2 }}>
                  AURA
                </h1>
                <p style={{ margin:'7px 0 0', fontSize:13, color:'rgba(148,163,184,0.80)', textAlign:'center', letterSpacing:'0.1px' }}>
                  AURA Corp
                </p>

                {/* SECURE ACCESS divider */}
                <div style={{ display:'flex', alignItems:'center', gap:10, width:'100%', marginTop:26 }}>
                  <div style={{ flex:1, height:1, background:'linear-gradient(90deg,transparent,rgba(255,255,255,0.09))' }}/>
                  <span style={{ fontSize:10, fontWeight:700, color:'rgba(148,163,184,0.50)', letterSpacing:'2.5px', whiteSpace:'nowrap' }}>SECURE ACCESS</span>
                  <div style={{ flex:1, height:1, background:'linear-gradient(90deg,rgba(255,255,255,0.09),transparent)' }}/>
                </div>
              </div>

              {/* ── Form ── */}
              <form onSubmit={handleLogin} style={{ display:'flex', flexDirection:'column', gap:22 }}>

                {/* Errors */}
                {routeError && (
                  <div className="lc-err" style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'12px 15px', borderRadius:12, background:'rgba(245,158,11,0.10)', border:'1px solid rgba(245,158,11,0.26)', color:'#fbbf24', fontSize:13 }}>
                    <ShieldAlert size={15} style={{ marginTop:1, flexShrink:0 }}/>{routeError}
                  </div>
                )}
                {error && (
                  <div className="lc-err" style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 15px', borderRadius:12, background:'rgba(239,68,68,0.10)', border:'1px solid rgba(239,68,68,0.24)', color:'#f87171', fontSize:13 }}>
                    <AlertCircle size={15} style={{ flexShrink:0 }}/>{error}
                  </div>
                )}

                {/* USERNAME */}
                <div>
                  <label style={{ display:'block', fontSize:10, fontWeight:800, letterSpacing:'2px', color:'rgba(148,163,184,0.60)', marginBottom:9, textTransform:'uppercase' }}>
                    Username
                  </label>
                  <div style={{ position:'relative' }}>
                    <svg className="lc-icon" width="16" height="16" viewBox="0 0 24 24" fill="none"
                      style={{ position:'absolute', left:15, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', color: userFocus ? 'rgba(56,189,248,0.85)' : 'rgba(148,163,184,0.42)' }}>
                      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.75"/>
                      <path d="M4 20c0-4 3.582-7 8-7s8 3 8 7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
                    </svg>
                    <input
                      type="text" required
                      className={`lc-input${userFocus ? ' focus' : ''}`}
                      value={username}
                      onChange={e => setUsername(e.target.value)}
                      onFocus={() => setUserFocus(true)}
                      onBlur={()  => setUserFocus(false)}
                      placeholder="admin@company.com"
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div>
                  <label style={{ display:'block', fontSize:10, fontWeight:800, letterSpacing:'2px', color:'rgba(148,163,184,0.60)', marginBottom:9, textTransform:'uppercase' }}>
                    Password
                  </label>
                  <div style={{ position:'relative' }}>
                    <svg className="lc-icon" width="16" height="16" viewBox="0 0 24 24" fill="none"
                      style={{ position:'absolute', left:15, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', color: passFocus ? 'rgba(56,189,248,0.85)' : 'rgba(148,163,184,0.42)' }}>
                      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.75"/>
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
                    </svg>
                    <input
                      type={showPass ? 'text' : 'password'} required
                      className={`lc-input${passFocus ? ' focus' : ''}`}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      onFocus={() => setPassFocus(true)}
                      onBlur={()  => setPassFocus(false)}
                      placeholder="Enter your password"
                      style={{ paddingRight: 48 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(v => !v)}
                      aria-label="Toggle password visibility"
                      style={{ position:'absolute', right:15, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', padding:4, color:'rgba(148,163,184,0.50)', display:'flex', transition:'color .2s' }}
                    >
                      {showPass ? (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                          <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                        </svg>
                      ) : (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8"/>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* SIGN IN */}
                <button type="submit" disabled={loading} className="lc-btn" style={{ marginTop:6 }}>
                  {loading ? (
                    <>
                      <div className="lc-spinner" />
                      Signing In…
                      <div className="lc-progress" />
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

              </form>
            </div>{/* /lc-inner */}
          </div>{/* /lc-card */}

          <div style={{ textAlign:'center', fontSize:11, color:'rgba(100,116,139,0.52)', marginTop:22, letterSpacing:'.6px', lineHeight: 1.6 }}>
            <div>AURA Corp Secure login</div>
            <div>AURA &copy; 2026 &bull; Built by Vong Sokraksa</div>
          </div>
        </div>{/* /lc-wrap */}
      </div>
    </>
  );
}
