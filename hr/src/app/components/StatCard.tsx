import React from 'react';
import { type LucideIcon, TrendingUp } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  sub?: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  accent?: 'cyan' | 'emerald' | 'amber' | 'red' | 'purple';
}

const accentMap: Record<string, { color: string; border: string }> = {
  cyan:    { color: '#0dc4e0', border: 'rgba(13,196,224,0.2)'   },
  emerald: { color: '#22d3ee', border: 'rgba(34,211,238,0.2)'   },
  purple:  { color: '#c084fc', border: 'rgba(192,132,252,0.2)' },
  amber:   { color: '#fbbf24', border: 'rgba(251,191,36,0.2)'  },
  red:     { color: '#f87171', border: 'rgba(248,113,113,0.2)' },
};

export function StatCard({ title, value, icon: Icon, sub, trend, trendUp, accent = 'cyan' }: StatCardProps) {
  const a = accentMap[accent] || accentMap.cyan;

  return (
    <div
      className="group relative overflow-hidden rounded-xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer flex justify-between items-start"
      style={{
        background: '#0a101f', // Match the very dark blue of Figma exactly
        border: `1px solid ${a.border}`,
      }}
    >
      {/* Left Column: Text */}
      <div className="flex flex-col z-10">
        <p
          className="text-[12px] uppercase mb-4"
          style={{ color: a.color, fontWeight: 800, letterSpacing: '0.05em' }}
        >
          {title}
        </p>

        <p className="text-white mb-2 transition-transform duration-300 group-hover:scale-[1.02] origin-left" style={{ fontSize: 40, fontWeight: 900, lineHeight: 1, letterSpacing: '-0.02em' }}>
          {value}
        </p>

        {sub && (
          <p className="text-[13px] font-medium" style={{ color: '#64748b' }}>{sub}</p>
        )}

        {trend && (
          <p className="text-[13px] mt-2 flex items-center gap-1.5" style={{ color: '#4ade80', fontWeight: 600 }}>
            <TrendingUp style={{ width: 14, height: 14 }} strokeWidth={2.5} />
            {trend}
          </p>
        )}
      </div>

      {/* Right Column: Big Icon */}
      <div className="flex-shrink-0 mt-1 z-0 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3">
        <Icon style={{ width: 52, height: 52, color: a.color, opacity: 0.15 }} strokeWidth={1} />
      </div>
      
      {/* Hover illumination effect behind the icon */}
      <div className="absolute -right-4 -bottom-4 w-32 h-32 rounded-full opacity-0 group-hover:opacity-[0.04] transition-opacity duration-500 blur-2xl pointer-events-none" style={{ background: a.color }} />
    </div>
  );
}
