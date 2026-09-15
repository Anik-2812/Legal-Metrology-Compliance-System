import React, { useState } from 'react';
import {
  Download,
  FileText,
  Printer,
  ShieldAlert,
  CheckCircle2,
  FileDown,
  Scale,
  Send,
  ExternalLink
} from 'lucide-react';
import { Ticks, StatusPill } from './common/CommonUI';
import { Inspection } from '../types';

interface ReportsTabProps {
  inspections: Inspection[];
  onOpenReportModal: (inspection: Inspection) => void;
  onToggleNotice: (rawId: number) => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  inspections,
  onOpenReportModal,
  onToggleNotice
}) => {
  const [filter, setFilter] = useState<'all' | 'violation' | 'compliant'>('all');

  const filtered = inspections.filter(r => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  const exportAllCSV = () => {
    const headers = ["Inspection_ID", "Product_Name", "Category", "Manufacturer", "Net_Quantity", "MRP", "Inspection_Date", "Officer", "Zone", "Status", "Violations_Count"];
    const rows = inspections.map(i => [
      i.id,
      `"${i.product.name.replace(/"/g, '""')}"`,
      `"${i.product.category}"`,
      `"${(i.product.manufacturer || '').replace(/"/g, '""')}"`,
      `"${i.product.declared_net_quantity || ''}"`,
      `"${(i.product.mrp || '').replace(/"/g, '""')}"`,
      i.date,
      `"${i.officer.name}"`,
      `"${i.officer.zone}"`,
      i.status,
      i.violations.length
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `legal_metrology_inspection_register_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportAllJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(inspections, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `legal_metrology_inspections_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Export Utilities */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border border-[#D7DBDD] bg-white p-5 shadow-xs gap-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
            Official Compliance Reports & Show Cause Notices
          </h3>
          <p className="text-[11px] text-[#5B6472]">
            Digital inspection dossiers generated under Section 18/36 of Legal Metrology Act, 2009
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportAllCSV}
            className="flex items-center gap-1.5 rounded-sm border border-[#D7DBDD] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F2F4F3]"
          >
            <Download size={13} />
            <span>Export CSV Register</span>
          </button>
          <button
            onClick={exportAllJSON}
            className="flex items-center gap-1.5 rounded-sm border border-[#D7DBDD] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F2F4F3]"
          >
            <FileDown size={13} />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#D7DBDD] pb-2 text-xs">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1 font-semibold rounded-sm transition-colors ${
            filter === 'all' ? 'bg-[#172033] text-white' : 'text-[#5B6472] hover:bg-white'
          }`}
        >
          All Reports ({inspections.length})
        </button>
        <button
          onClick={() => setFilter('violation')}
          className={`px-3 py-1 font-semibold rounded-sm transition-colors ${
            filter === 'violation' ? 'bg-[#A6342A] text-white' : 'text-[#5B6472] hover:bg-white'
          }`}
        >
          Violations Only ({inspections.filter(i => i.status === 'violation').length})
        </button>
        <button
          onClick={() => setFilter('compliant')}
          className={`px-3 py-1 font-semibold rounded-sm transition-colors ${
            filter === 'compliant' ? 'bg-[#2E6B4E] text-white' : 'text-[#5B6472] hover:bg-white'
          }`}
        >
          Compliant Only ({inspections.filter(i => i.status === 'compliant').length})
        </button>
      </div>

      {/* Reports Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((report) => {
          const isViolation = report.status === 'violation';

          return (
            <div
              key={report.id}
              className="border border-[#D7DBDD] bg-white p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#5B6472]">{report.id}</span>
                    <h4 className="mt-0.5 text-sm font-bold text-[#172033] leading-snug">
                      {report.product.name}
                    </h4>
                    <p className="text-[11px] text-[#5B6472]">
                      {report.product.category} · {report.product.manufacturer || 'Manufacturer unknown'}
                    </p>
                  </div>
                  <StatusPill status={report.status} />
                </div>

                <Ticks className="my-3" />

                <div className="space-y-1.5 text-xs text-[#5B6472]">
                  <p>
                    <strong>Inspected By:</strong> {report.officer.name} ({report.officer.zone})
                  </p>
                  <p>
                    <strong>Inspection Date:</strong> {report.date}
                  </p>
                  <p>
                    <strong>Statutory Assessment:</strong>{' '}
                    {report.violations.length > 0 ? (
                      <span className="font-semibold text-[#A6342A]">
                        {report.violations.length} non-compliance flag(s) under PCR 2011
                      </span>
                    ) : (
                      <span className="font-semibold text-[#2E6B4E]">
                        Passed all mandatory Rule 6 & Rule 8 checks
                      </span>
                    )}
                  </p>
                </div>

                {/* Violations Preview */}
                {report.violations.length > 0 && (
                  <div className="mt-3 rounded-xs bg-[#FDF3F2] p-2.5 text-[11px] border border-[#F0DAD6]">
                    <span className="font-bold text-[#A6342A] uppercase tracking-wider block mb-1">
                      Flagged Violations:
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#A6342A]">
                      {report.violations.slice(0, 2).map((v, idx) => (
                        <li key={idx}>
                          <strong>{v.rule_clause}:</strong> {v.description}
                        </li>
                      ))}
                      {report.violations.length > 2 && (
                        <li>+{report.violations.length - 2} more violation(s)</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center justify-between border-t border-[#EDEFED] pt-3 gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onOpenReportModal(report)}
                    className="flex items-center gap-1.5 rounded-sm bg-[#172033] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#26334D]"
                  >
                    <Printer size={13} />
                    <span>View / Print PDF</span>
                  </button>

                  {isViolation && (
                    <button
                      onClick={() => onToggleNotice(report.raw_id)}
                      className={`flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                        report.notice_issued
                          ? 'border-[#2E6B4E] bg-[#EAF2ED] text-[#2E6B4E]'
                          : 'border-[#A6342A] text-[#A6342A] hover:bg-[#FDF3F2]'
                      }`}
                    >
                      <Send size={12} />
                      <span>{report.notice_issued ? 'Show Cause Notice Sent' : 'Issue Form-VII Notice'}</span>
                    </button>
                  )}
                </div>

                <span className="text-[10px] font-mono text-[#7A8699]">
                  Conf: {(report.ocr_confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
