import React from 'react';
import {
  X,
  Package,
  Calendar,
  MapPin,
  Phone,
  CheckCircle2,
  XCircle,
  Download,
  AlertTriangle,
  Printer,
  Ruler,
  Building2,
  ExternalLink,
  Send
} from 'lucide-react';
import { Ticks, StatusPill } from './common/CommonUI';
import { Inspection } from '../types';

interface InspectionDrawerProps {
  inspection: Inspection | null;
  onClose: () => void;
  onOpenReport: (inspection: Inspection) => void;
  onToggleNotice: (rawId: number) => void;
}

export const InspectionDrawer: React.FC<InspectionDrawerProps> = ({
  inspection,
  onClose,
  onOpenReport,
  onToggleNotice
}) => {
  if (!inspection) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-2xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white p-6 shadow-2xl border-l border-[#D7DBDD]"
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between border-b border-[#EDEFED] pb-4">
          <div>
            <span className="font-mono text-xs font-bold text-[#5B6472]">{inspection.id}</span>
            <h3 className="text-base font-bold text-[#172033] mt-0.5">{inspection.product.name}</h3>
            <p className="text-xs text-[#5B6472]">{inspection.product.category}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-[#5B6472] hover:bg-[#F2F4F3]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Status Pill */}
        <div className="mt-3 flex items-center justify-between">
          <StatusPill status={inspection.status} />
          <span className="font-mono text-xs text-[#5B6472]">
            Confidence: {(inspection.ocr_confidence * 100).toFixed(0)}%
          </span>
        </div>

        <Ticks className="my-4" />

        {/* Evidence Photos */}
        {inspection.image_urls.length > 0 && (
          <div className="mb-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] mb-2">
              Captured Packaging Evidence
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {inspection.image_urls.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={`Evidence photo ${i + 1}`}
                  className="h-24 w-28 shrink-0 object-cover rounded-xs border border-[#D7DBDD]"
                />
              ))}
            </div>
          </div>
        )}

        {/* Commodity & Officer Metadata */}
        <div className="rounded-xs bg-[#F9FAF9] p-3 border border-[#E5E8E5] space-y-2 text-xs">
          <div className="flex items-center gap-2 text-[#172033]">
            <Building2 size={14} className="shrink-0 text-[#5B6472]" />
            <span className="truncate">
              <strong>Manufacturer:</strong> {inspection.product.manufacturer || '—'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[#172033]">
            <Package size={14} className="shrink-0 text-[#5B6472]" />
            <span>
              <strong>Declared Net Qty:</strong> {inspection.product.declared_net_quantity || '—'} · <strong>MRP:</strong> {inspection.product.mrp || '—'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[#172033]">
            <Calendar size={14} className="shrink-0 text-[#5B6472]" />
            <span>
              <strong>Inspected On:</strong> {inspection.date} by {inspection.officer.name} ({inspection.officer.zone})
            </span>
          </div>
          {inspection.font_reading && (
            <div className="flex items-center gap-2 text-[#172033]">
              <Ruler size={14} className="shrink-0 text-[#5B6472]" />
              <span>
                <strong>Font Height:</strong> {inspection.font_reading.measured_mm.toFixed(1)} mm (Min. required: {inspection.font_reading.required_mm.toFixed(1)} mm)
              </span>
            </div>
          )}
        </div>

        {/* Violations Section */}
        {inspection.violations.length > 0 && (
          <div className="mt-4 border border-[#F0DAD6] bg-[#FDF9F8] p-3 rounded-xs text-xs">
            <span className="font-bold text-[#A6342A] uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <AlertTriangle size={14} /> Statutory Non-Compliances ({inspection.violations.length})
            </span>
            <div className="space-y-1.5">
              {inspection.violations.map((v, i) => (
                <div key={i} className="border-l-2 border-[#A6342A] pl-2.5 py-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#A6342A]">{v.rule_clause}</span>
                    <span className="text-[9px] uppercase font-bold text-[#A6342A] bg-[#F5E9E7] px-1 rounded-xs">
                      {v.severity}
                    </span>
                  </div>
                  <p className="text-xs text-[#172033] mt-0.5">{v.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Declarations Checklist */}
        <div className="mt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] mb-2">
            Declarations Checklist (Rule 6 & Rule 8)
          </p>
          <div className="divide-y divide-[#EDEFED] border border-[#D7DBDD] text-xs">
            {inspection.declarations.map((d, index) => (
              <div key={index} className="flex items-start gap-2.5 p-2.5">
                {d.is_compliant ? (
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#2E6B4E]" />
                ) : (
                  <XCircle size={15} className="mt-0.5 shrink-0 text-[#A6342A]" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[#172033]">
                    {d.field_name}{' '}
                    <span className="font-mono text-[10px] text-[#5B6472]">({d.rule_clause})</span>
                  </p>
                  <p className="text-[11px] text-[#5B6472] mt-0.5 truncate">
                    {d.detected_value || 'Not detected'}
                  </p>
                  {d.note && (
                    <p className={`text-[10px] mt-0.5 ${d.is_compliant ? 'text-[#7A8699]' : 'text-[#A6342A]'}`}>
                      {d.note}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-auto border-t border-[#EDEFED] pt-4 flex flex-col gap-2">
          <button
            onClick={() => onOpenReport(inspection)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xs bg-[#172033] py-2 text-xs font-semibold text-white hover:bg-[#26334D] shadow-xs"
          >
            <Printer size={14} />
            <span>Generate Official Printable PDF Report</span>
          </button>

          {inspection.status === 'violation' && (
            <button
              onClick={() => onToggleNotice(inspection.raw_id)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-xs border py-2 text-xs font-semibold transition-colors ${
                inspection.notice_issued
                  ? 'border-[#2E6B4E] bg-[#EAF2ED] text-[#2E6B4E]'
                  : 'border-[#A6342A] text-[#A6342A] hover:bg-[#FDF3F2]'
              }`}
            >
              <Send size={13} />
              <span>{inspection.notice_issued ? 'Form-VII Notice Recorded' : 'Issue Section 18 Show Cause Notice'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
