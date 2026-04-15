import { useState } from 'react';
import {
  FileDown, ArrowLeft, Printer, MonitorCheck,
  LayoutDashboard, Users, Clock, FileText,
  Calendar, CalendarDays, BarChart3, ShieldCheck, Settings,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useConfig } from '@/app/context/ConfigContext';
import { Dashboard }       from './Dashboard';
import { Employees }       from './Employees';
import { Attendance }      from './Attendance';
import { LeaveRequests }   from './LeaveRequests';
import { ShiftManagement } from './ShiftManagement';
import { HolidayCalendar } from './HolidayCalendar';
import { Reports }         from '@/modules/analytics/Reports';
import { AuditLogs }       from './AuditLogs';
import { Settings as SettingsPage } from './Settings';

const PAGES = [
  { title: 'Dashboard',        route: '/',               icon: LayoutDashboard, color: '#22d3ee', Component: Dashboard },
  { title: 'Employees',        route: '/employees',      icon: Users,           color: '#10b981', Component: Employees },
  { title: 'Attendance',       route: '/attendance',     icon: Clock,           color: '#f59e0b', Component: Attendance },
  { title: 'Leave Requests',   route: '/leave-requests', icon: FileText,        color: '#8b5cf6', Component: LeaveRequests },
  { title: 'Shift Management', route: '/shifts',         icon: Calendar,        color: '#06b6d4', Component: ShiftManagement },
  { title: 'Holiday Calendar', route: '/holidays',       icon: CalendarDays,    color: '#ec4899', Component: HolidayCalendar },
  { title: 'Reports',          route: '/reports',        icon: BarChart3,       color: '#22d3ee', Component: Reports },
  { title: 'Audit Logs',       route: '/audit-logs',     icon: ShieldCheck,     color: '#10b981', Component: AuditLogs },
  { title: 'Settings',         route: '/settings',       icon: Settings,        color: '#94a3b8', Component: SettingsPage },
] as const;

const PAGE_BG   = '#050c1e';
const CARD_BG   = '#0a1628';
const SIDEBAR   = '#060f20';
const BORDER    = '#0f2a45';
const CYAN      = '#22d3ee';

// Preview scale: show 1440px content inside ~900px container
const PREVIEW_SCALE   = 0.625;
const CONTENT_W       = 1440;
const CONTENT_H       = 1080;
const PREVIEW_W       = Math.round(CONTENT_W * PREVIEW_SCALE);   // ~900
const PREVIEW_H       = Math.round(CONTENT_H * PREVIEW_SCALE);   // ~675

export function PDFExport() {
  const navigate = useNavigate();
  const { config } = useConfig();
  const [activePreview, setActivePreview] = useState<number | null>(null);

  const handlePrint = () => window.print();

  return (
    <>
      {/* ─── Print CSS injected globally ─── */}
      <style>{`
        /* ═══ SCREEN: scrollable preview ═══ */
        .pdf-shell {
          font-family: 'Inter', sans-serif;
          background: ${PAGE_BG};
          min-height: 100vh;
        }

        /* ═══ PRINT: each .print-sheet = one PDF page ═══ */
        @media print {
          @page { size: A4 landscape; margin: 0; }

          /* Hide everything that is NOT a print sheet */
          body > * { display: none !important; }
          #pdf-print-root { display: block !important; }

          .print-sheet {
            display: block !important;
            width: 297mm;
            height: 210mm;
            overflow: hidden;
            break-after: page;
            page-break-after: always;
            background: ${PAGE_BG} !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            position: relative;
          }

          .print-sheet:last-child {
            break-after: avoid;
            page-break-after: avoid;
          }

          /* Scale 1440px content to fit A4 landscape width (297mm ≈ 1123px at 96dpi)
             Scale factor = 1123/1440 ≈ 0.78                                        */
          .print-sheet-inner {
            transform: scale(0.78);
            transform-origin: top left;
            width: ${CONTENT_W}px;
            height: ${CONTENT_H}px;
            overflow: hidden;
            background: ${PAGE_BG} !important;
            padding: 16px 20px;
            box-sizing: border-box;
          }

          /* Ensure all backgrounds and colors print */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }

        /* Screen: hide the print root container (it's only for printing) */
        @media screen {
          #pdf-print-root { display: none; }
        }
      `}</style>

      {/* ═══ Hidden print container — rendered off-screen for print only ═══ */}
      <div id="pdf-print-root">
        {PAGES.map(({ title, color, Component }, i) => (
          <div key={`print-${i}`} className="print-sheet">
            {/* Thin header strip */}
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0,
              height: 28, zIndex: 10,
              background: SIDEBAR,
              borderBottom: `1px solid ${BORDER}`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '0 16px',
            }}>
              <span style={{ color: CYAN, fontSize: 11, fontWeight: 700, letterSpacing: '0.04em' }}>
                {config.company_name} · {title}
              </span>
              <span style={{ color: '#3a6080', fontSize: 10 }}>
                Page {i + 1} / {PAGES.length} · {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
            </div>

            {/* Actual page content */}
            <div className="print-sheet-inner" style={{ marginTop: 28 }}>
              <Component />
            </div>
          </div>
        ))}
      </div>

      {/* ═══ Screen preview UI ═══ */}
      <div className="pdf-shell">

        {/* Sticky top bar */}
        <div style={{
          position: 'sticky', top: 0, zIndex: 200,
          background: SIDEBAR,
          borderBottom: `1px solid ${BORDER}`,
          padding: '12px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          {/* Back + title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 8, cursor: 'pointer',
                background: CARD_BG, border: `1px solid ${BORDER}`,
                color: '#94a3b8', fontSize: 13, fontFamily: 'inherit',
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'white')}
              onMouseLeave={e => (e.currentTarget.style.color = '#94a3b8')}
            >
              <ArrowLeft size={13} />
              Back
            </button>
            <div style={{ borderLeft: `1px solid ${BORDER}`, height: 28, margin: '0 2px' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileDown size={15} color={CYAN} />
                <span style={{ color: 'white', fontSize: 16, fontWeight: 600 }}>
                  Export Dashboard as PDF
                </span>
              </div>
              <p style={{ color: '#4a7aa0', fontSize: 12, margin: 0 }}>
                All 9 pages · A4 Landscape · Click "Download PDF" then choose "Save as PDF" in your browser
              </p>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Page thumbnails */}
            <div style={{ display: 'flex', gap: 4, marginRight: 8 }}>
              {PAGES.map((p, i) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.title}
                    onClick={() => {
                      setActivePreview(i);
                      document.getElementById(`page-section-${i}`)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    title={p.title}
                    style={{
                      width: 28, height: 28, borderRadius: 6, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: activePreview === i ? `${p.color}20` : CARD_BG,
                      border: `1px solid ${activePreview === i ? `${p.color}50` : BORDER}`,
                      transition: 'all 0.2s',
                    }}
                  >
                    <Icon size={12} color={activePreview === i ? p.color : '#4a7aa0'} />
                  </button>
                );
              })}
            </div>

            <button
              onClick={handlePrint}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 22px', borderRadius: 9, cursor: 'pointer',
                background: 'linear-gradient(135deg,#06b6d4,#0891b2)',
                border: 'none', color: 'white', fontSize: 13, fontWeight: 600,
                fontFamily: 'inherit', transition: 'opacity 0.2s',
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.88')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
            >
              <Printer size={15} />
              Download PDF
            </button>
          </div>
        </div>

        {/* How-to banner */}
        <div style={{
          margin: '20px 24px 0',
          padding: '12px 18px',
          borderRadius: 10,
          background: 'rgba(34,211,238,0.04)',
          border: `1px solid rgba(34,211,238,0.15)`,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <MonitorCheck size={16} color={CYAN} style={{ flexShrink: 0 }} />
          <div>
            <span style={{ color: CYAN, fontSize: 12, fontWeight: 600 }}>How to save as PDF: </span>
            <span style={{ color: '#94a3b8', fontSize: 12 }}>
              Click <strong style={{ color: 'white' }}>"Download PDF"</strong> above →
              In the print dialog, set <strong style={{ color: 'white' }}>Destination</strong> to
              <strong style={{ color: 'white' }}> "Save as PDF"</strong> →
              Set <strong style={{ color: 'white' }}>Layout</strong> to <strong style={{ color: 'white' }}>Landscape</strong> →
              Disable headers & footers → Click <strong style={{ color: 'white' }}>Save</strong>.
            </span>
          </div>
        </div>

        {/* Page index grid */}
        <div style={{ padding: '20px 24px 8px' }}>
          <p style={{ color: '#3a6080', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 12px' }}>
            All Pages ({PAGES.length})
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {PAGES.map((p, i) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.title}
                  onClick={() => {
                    setActivePreview(i);
                    document.getElementById(`page-section-${i}`)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '7px 14px', borderRadius: 8, cursor: 'pointer',
                    background: CARD_BG,
                    border: `1px solid ${BORDER}`,
                    color: '#94a3b8', fontSize: 12, fontFamily: 'inherit',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = `${p.color}50`;
                    (e.currentTarget as HTMLButtonElement).style.color = p.color;
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = BORDER;
                    (e.currentTarget as HTMLButtonElement).style.color = '#94a3b8';
                  }}
                >
                  <span style={{
                    width: 18, height: 18, borderRadius: 4,
                    background: `${p.color}18`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <Icon size={10} color={p.color} />
                  </span>
                  <span style={{ color: '#3a6080', fontSize: 10 }}>{i + 1}.</span>
                  {p.title}
                  <ChevronRight size={10} color="#2a5070" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Page previews */}
        <div style={{ padding: '8px 24px 48px', display: 'flex', flexDirection: 'column', gap: 36 }}>
          {PAGES.map(({ title, icon: Icon, color, Component }, i) => (
            <div key={title} id={`page-section-${i}`}>

              {/* Section label */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{
                  width: 24, height: 24, borderRadius: 6,
                  background: `${color}18`, border: `1px solid ${color}35`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Icon size={12} color={color} />
                </div>
                <span style={{ color: 'white', fontSize: 14, fontWeight: 600 }}>{title}</span>
                <span style={{ color: '#2a5070', fontSize: 12 }}>·  Page {i + 1} of {PAGES.length}</span>

                <div style={{
                  marginLeft: 'auto',
                  padding: '2px 10px', borderRadius: 5,
                  background: `${color}10`, border: `1px solid ${color}25`,
                  color: color, fontSize: 11,
                  display: 'flex', alignItems: 'center', gap: 5,
                }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: color, display: 'inline-block',
                  }} />
                  A4 Landscape · Will appear on page {i + 1}
                </div>
              </div>

              {/* Scaled preview frame */}
              <div
                onClick={() => setActivePreview(activePreview === i ? null : i)}
                style={{
                  width: PREVIEW_W,
                  height: PREVIEW_H,
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: `1px solid ${activePreview === i ? `${color}50` : BORDER}`,
                  boxShadow: activePreview === i
                    ? `0 0 0 2px ${color}20, 0 12px 50px rgba(0,0,0,0.5)`
                    : '0 6px 30px rgba(0,0,0,0.4)',
                  cursor: 'pointer',
                  transition: 'all 0.25s',
                  position: 'relative',
                  flexShrink: 0,
                }}
              >
                {/* Page header strip inside preview */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0,
                  height: Math.round(28 * PREVIEW_SCALE),
                  zIndex: 10,
                  background: SIDEBAR,
                  borderBottom: `1px solid ${BORDER}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: `0 ${Math.round(16 * PREVIEW_SCALE)}px`,
                  pointerEvents: 'none',
                }}>
                  <span style={{ color: CYAN, fontSize: Math.round(11 * PREVIEW_SCALE), fontWeight: 700 }}>
                    {config.company_name} · {title}
                  </span>
                  <span style={{ color: '#3a6080', fontSize: Math.round(10 * PREVIEW_SCALE) }}>
                    Page {i + 1} / {PAGES.length}
                  </span>
                </div>

                {/* Content scaled container */}
                <div style={{
                  width: CONTENT_W,
                  height: CONTENT_H,
                  transform: `scale(${PREVIEW_SCALE})`,
                  transformOrigin: 'top left',
                  background: PAGE_BG,
                  padding: `${Math.round(28 / PREVIEW_SCALE)}px 24px 24px`,
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                }}>
                  <Component />
                </div>
              </div>

              {/* Watermark label on top-right corner */}
              <div style={{
                marginTop: 8,
                display: 'flex', alignItems: 'center', gap: 6,
                color: '#2a5070', fontSize: 11,
              }}>
                <span>Preview at {Math.round(PREVIEW_SCALE * 100)}% scale</span>
                <span>·</span>
                <span>Click to {activePreview === i ? 'deselect' : 'highlight'}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom action bar */}
        <div style={{
          position: 'sticky', bottom: 0,
          background: SIDEBAR,
          borderTop: `1px solid ${BORDER}`,
          padding: '14px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ color: '#4a7aa0', fontSize: 13 }}>
            {PAGES.length} pages ready to export · HR Attendance Dashboard
          </span>
          <button
            onClick={handlePrint}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 24px', borderRadius: 9, cursor: 'pointer',
              background: 'linear-gradient(135deg,#06b6d4,#0891b2)',
              border: 'none', color: 'white', fontSize: 13, fontWeight: 600,
              fontFamily: 'inherit',
            }}
          >
            <FileDown size={15} />
            Download All Pages as PDF
          </button>
        </div>
      </div>
    </>
  );
}
