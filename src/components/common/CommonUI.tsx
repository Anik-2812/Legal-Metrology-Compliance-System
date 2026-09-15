import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { ComplianceStatus } from '../../types';

export const STATUS_STYLE: Record<ComplianceStatus, { text: string; cls: string; dot: string }> = {
  compliant: { text: "Compliant", cls: "bg-[#EAF2ED] text-[#2E6B4E] border-[#CDE3D5]", dot: "#2E6B4E" },
  violation: { text: "Violation", cls: "bg-[#F5E9E7] text-[#A6342A] border-[#F0DAD6]", dot: "#A6342A" },
  pending: { text: "Pending Review", cls: "bg-[#FBF0DF] text-[#B8791C] border-[#F3E1C3]", dot: "#B8791C" },
};

export const Ticks: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <div
      className={`h-2 w-full ${className}`}
      style={{
        backgroundImage: "repeating-linear-gradient(90deg, #C9CFCB 0px, #C9CFCB 1px, transparent 1px, transparent 10px)",
        backgroundPosition: "bottom",
        backgroundSize: "100% 8px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
};

export const StatusPill: React.FC<{ status: ComplianceStatus }> = ({ status }) => {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-semibold ${s.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
      {s.text}
    </span>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  sub: string;
  trend?: string;
  highlight?: boolean;
}> = ({ label, value, sub, trend, highlight }) => {
  return (
    <div className={`border bg-white p-4.5 rounded-xs transition-shadow hover:shadow-xs ${
      highlight ? 'border-[#9C7A3C] ring-1 ring-[#9C7A3C]/20' : 'border-[#D7DBDD]'
    }`}>
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[#5B6472]">
        <span>{label}</span>
        {trend && (
          <span className="text-[10px] font-semibold text-[#2E6B4E] bg-[#EAF2ED] px-1.5 py-0.2 rounded-xs">
            {trend}
          </span>
        )}
      </div>
      <div className="mt-2.5 font-mono text-3xl font-semibold text-[#172033]" style={{ fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
      <div className="mt-1 text-xs text-[#5B6472]">{sub}</div>
    </div>
  );
};

export const ErrorBanner: React.FC<{ message?: string | null; onRetry?: () => void }> = ({ message, onRetry }) => {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between border border-[#F0DAD6] bg-[#FBF3F2] px-4 py-2.5 text-xs text-[#A6342A] rounded-xs">
      <span className="flex items-center gap-2 font-medium">
        <AlertTriangle size={14} className="shrink-0" /> {message}
      </span>
      {onRetry && (
        <button onClick={onRetry} className="ml-3 font-semibold underline hover:opacity-80">
          Retry
        </button>
      )}
    </div>
  );
};

export const Loading: React.FC<{ label?: string }> = ({ label = "Loading data…" }) => {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-xs font-medium text-[#5B6472]">
      <Loader2 size={16} className="animate-spin text-[#9C7A3C]" /> {label}
    </div>
  );
};
