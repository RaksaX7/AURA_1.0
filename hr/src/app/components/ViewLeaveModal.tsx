import React from 'react';
import { X, Calendar, Clock, CheckCircle, XCircle } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

const CARD_BG = '#0a1628';
const BORDER  = '#0f2a45';

interface ViewLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaveRequest: any;
}

function typeBadge(type: string) {
  const map: Record<string, string> = {
    ANNUAL: '#00C9A7', SICK: '#F59E0B', PERSONAL: '#06B6D4',
    MATERNITY: '#EC4899', PATERNITY: '#3B82F6', UNPAID: '#64748B', OTHER: '#94A3B8',
  };
  return map[type?.toUpperCase()] ?? '#94A3B8';
}

export function ViewLeaveModal({ isOpen, onClose, leaveRequest }: ViewLeaveModalProps) {
  if (!isOpen || !leaveRequest) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#050c1e]/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[450px] rounded-2xl shadow-2xl overflow-hidden" style={{ background: CARD_BG, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center justify-between px-6 py-4" style={{ background: 'rgba(255,255,255,0.02)', borderBottom: `1px solid ${BORDER}` }}>
          <h3 className="text-white font-bold text-[16px]">Leave Request Details</h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors hover:bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center text-[16px] font-bold shrink-0" 
                style={{ background: 'rgba(6,182,212,0.1)', color: '#06B6D4' }}
              >
                {leaveRequest.employee_name?.charAt(0) || leaveRequest.employee?.user?.first_name?.charAt(0) || 'U'}
              </div>
              <div>
                <p className="text-white font-bold text-[16px]">
                  {leaveRequest.employee_name || 
                   (leaveRequest.employee?.user ? `${leaveRequest.employee.user.first_name} ${leaveRequest.employee.user.last_name || ''}` : 'Employee')}
                </p>
                <p className="text-[13px] mt-0.5" style={{ color: '#4a7aa0' }}>{leaveRequest.department || leaveRequest.employee?.department || '—'}</p>
              </div>
            </div>
            <StatusBadge status={leaveRequest.status} showDot />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)', border: `1px solid ${BORDER}` }}>
              <p className="text-[11px] uppercase tracking-wider font-bold mb-1.5" style={{ color: '#2a5070' }}>Leave Type</p>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ background: typeBadge(leaveRequest.leave_type) }} />
                <p className="text-[14px] font-bold" style={{ color: typeBadge(leaveRequest.leave_type) }}>
                  {leaveRequest.leave_type?.replace('_', ' ')}
                </p>
              </div>
            </div>
            <div className="p-4 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)', border: `1px solid ${BORDER}` }}>
              <p className="text-[11px] uppercase tracking-wider font-bold mb-1.5" style={{ color: '#2a5070' }}>Duration</p>
              <p className="text-[14px] font-bold text-white mb-0.5">{leaveRequest.duration || 1} Days</p>
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider font-bold mb-2" style={{ color: '#2a5070' }}>Dates</p>
            <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
              <Calendar className="w-4 h-4" style={{ color: '#06B6D4' }} />
              <span className="text-[14px] font-medium text-slate-300">
                {leaveRequest.start_date} <span className="mx-2 text-slate-500">to</span> {leaveRequest.end_date}
              </span>
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider font-bold mb-2" style={{ color: '#2a5070' }}>Reason</p>
            <div className="p-4 rounded-xl text-[14px] leading-relaxed text-slate-300" style={{ background: 'rgba(255,255,255,0.02)' }}>
              {leaveRequest.reason || 'No reason provided.'}
            </div>
          </div>

          {leaveRequest.status !== 'PENDING' && leaveRequest.status !== 'Pending' && (
            <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${BORDER}` }}>
              <p className="text-[11px] uppercase tracking-wider font-bold mb-2" style={{ color: '#2a5070' }}>Manager Review Status</p>
              <div className="flex items-center gap-2 text-[13px]">
                {leaveRequest.status?.toUpperCase() === 'APPROVED' ? (
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400" />
                )}
                <span className={leaveRequest.status?.toUpperCase() === 'APPROVED' ? 'text-emerald-400' : 'text-red-400'}>
                  This request was {leaveRequest.status?.toLowerCase()}.
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
