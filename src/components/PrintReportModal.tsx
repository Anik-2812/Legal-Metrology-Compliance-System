import React from 'react';
import { X, Printer, Download, Building2, ShieldCheck, Scale } from 'lucide-react';
import { Inspection } from '../types';

interface PrintReportModalProps {
  inspection: Inspection | null;
  onClose: () => void;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({ inspection, onClose }) => {
  if (!inspection) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(inspection, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${inspection.id}_compliance_dossier.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xs border border-[#D7DBDD] bg-white shadow-2xl"
      >
        {/* Top Control Bar (Hidden when printed) */}
        <div className="print:hidden flex items-center justify-between border-b border-[#D7DBDD] bg-[#172033] px-6 py-3 text-white">
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-[#C5B382]" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Legal Metrology Compliance Report Dossier
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadJSON}
              className="flex items-center gap-1 rounded-sm border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Download size={13} />
              <span>Export JSON</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 rounded-sm bg-[#9C7A3C] px-3 py-1 text-xs font-semibold text-white hover:bg-[#85652E]"
            >
              <Printer size={13} />
              <span>Print / Save as PDF</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-[#A6ADBB] hover:bg-white/10 hover:text-white ml-2"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Report Document Body */}
        <div id="printable-area" className="overflow-y-auto p-8 font-sans text-xs text-[#172033] space-y-6 bg-white">
          {/* Official Government Header */}
          <div className="text-center border-b-2 border-[#172033] pb-4">
            <div className="flex justify-center mb-1">
              <div className="h-10 w-10 flex items-center justify-center rounded-full border border-[#172033] text-[#172033] font-bold text-xs">
                सत्यमेव जयते
              </div>
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-[#172033]">
              GOVERNMENT OF INDIA
            </h2>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6472]">
              MINISTRY OF CONSUMER AFFAIRS, FOOD & PUBLIC DISTRIBUTION
            </h3>
            <p className="text-[11px] font-semibold text-[#172033]">
              DEPARTMENT OF CONSUMER AFFAIRS · LEGAL METROLOGY DIVISION
            </p>
            <div className="mt-2 inline-block rounded-xs bg-[#172033] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              STATUTORY COMMODITY INSPECTION & COMPLIANCE REPORT
            </div>
            <p className="mt-1 text-[10px] text-[#5B6472] font-mono">
              Issued under the Legal Metrology Act, 2009 & Legal Metrology (Packaged Commodities) Rules, 2011
            </p>
          </div>

          {/* Inspection Metadata Table */}
          <div className="border border-[#D7DBDD] rounded-xs overflow-hidden">
            <div className="bg-[#F7F8F6] px-4 py-2 border-b border-[#D7DBDD] font-bold uppercase text-[11px] text-[#172033]">
              Inspection Reference: {inspection.id}/2026/INSP
            </div>
            <div className="grid grid-cols-2 gap-4 p-4 text-xs">
              <div className="space-y-1.5">
                <p><strong>Packaged Commodity:</strong> {inspection.product.name}</p>
                <p><strong>Generic Commodity Category:</strong> {inspection.product.category}</p>
                <p><strong>Manufacturer / Packer / Importer:</strong> {inspection.product.manufacturer || 'Not Declared'}</p>
                <p><strong>Declared Net Quantity:</strong> {inspection.product.declared_net_quantity || 'Not Declared'}</p>
                <p><strong>Declared Maximum Retail Price (MRP):</strong> {inspection.product.mrp || 'Not Declared'}</p>
              </div>
              <div className="space-y-1.5 border-l border-[#EDEFED] pl-4">
                <p><strong>Inspecting Officer:</strong> {inspection.officer.name}</p>
                <p><strong>Officer Zone & Jurisdiction:</strong> {inspection.officer.zone}</p>
                <p><strong>Inspection Date:</strong> {inspection.date}</p>
                <p><strong>Principal Display Panel (PDP) Area:</strong> {inspection.pdp_area_cm2 || 300} cm²</p>
                <p>
                  <strong>Overall Statutory Status:</strong>{' '}
                  <span className={`font-bold font-mono uppercase ${
                    inspection.status === 'compliant' ? 'text-[#2E6B4E]' : 'text-[#A6342A]'
                  }`}>
                    {inspection.status === 'compliant' ? 'COMPLIANT' : 'STATUTORY VIOLATION IDENTIFIED'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Declaration Inspection Checklist Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033] mb-2">
              Mandatory Rule 6 & Rule 8 Declarations Verification Table
            </h4>
            <table className="w-full text-left border border-[#D7DBDD] text-xs">
              <thead>
                <tr className="bg-[#172033] text-white text-[10px] uppercase font-semibold">
                  <th className="px-3 py-2">Declaration Parameter</th>
                  <th className="px-3 py-2">Rule Clause</th>
                  <th className="px-3 py-2">Actual Packaging Text</th>
                  <th className="px-3 py-2">Statutory Finding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7DBDD]">
                {inspection.declarations.map((d, index) => (
                  <tr key={index} className={d.is_compliant ? '' : 'bg-[#FDF9F8]'}>
                    <td className="px-3 py-2 font-medium">{d.field_name}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[#5B6472]">{d.rule_clause}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{d.detected_value || '—'}</td>
                    <td className="px-3 py-2 font-bold font-mono">
                      {d.is_compliant ? (
                        <span className="text-[#2E6B4E]">COMPLIANT</span>
                      ) : (
                        <span className="text-[#A6342A]">VIOLATION</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Violations and Legal Sections (if any) */}
          {inspection.violations.length > 0 ? (
            <div className="border border-[#F0DAD6] bg-[#FDF9F8] p-4 rounded-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#A6342A] mb-1">
                Violations Flagged under Legal Metrology Act, 2009
              </h4>
              <p className="text-[11px] text-[#5B6472] mb-3">
                The manufacturer, packer or seller is liable for action under Section 36(1) for non-compliance with the following statutory provisions:
              </p>
              <div className="space-y-2 text-xs">
                {inspection.violations.map((v, i) => (
                  <div key={i} className="border-l-2 border-[#A6342A] pl-3 py-0.5">
                    <p className="font-bold text-[#A6342A] font-mono">{v.rule_clause}: {v.description}</p>
                    {v.legalSection && (
                      <p className="text-[10px] text-[#7A8699]">{v.legalSection}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="border border-[#CDE3D5] bg-[#EAF2ED] p-3 rounded-xs text-xs text-[#2E6B4E]">
              <strong>Certificate of Compliance:</strong> All declarations inspected on the packaging conform to the Legal Metrology (Packaged Commodities) Rules, 2011 and Amendments thereof.
            </div>
          )}

          {/* Statutory Enforcement Warning */}
          <div className="text-[10px] text-[#5B6472] border-t border-[#EDEFED] pt-3 leading-relaxed">
            <strong>NOTICE & LEGAL DISCLAIMER:</strong> This report is digitally generated by the automated Legal Metrology Label Inspection System.
            Under Section 18 of the Legal Metrology Act, 2009, no person shall manufacture, pack, sell, distribute, deliver, offer, expose or possess for sale
            any pre-packaged commodity unless such package bears thereon all mandatory declarations.
          </div>

          {/* Signatures & Seal Block */}
          <div className="flex items-end justify-between pt-8 border-t border-[#D7DBDD]">
            <div className="text-center">
              <div className="h-12 w-28 border border-dashed border-[#B9BEBB] flex items-center justify-center text-[10px] text-[#7A8699] rounded-xs">
                OFFICIAL SEAL
              </div>
              <p className="mt-1 text-[10px] text-[#5B6472]">Enforcement Cell, Zone 3</p>
            </div>
            <div className="text-center">
              <p className="font-mono text-xs font-bold text-[#172033] underline">R. Devan</p>
              <p className="text-[11px] font-semibold text-[#172033]">{inspection.officer.name}</p>
              <p className="text-[10px] text-[#5B6472]">Senior Inspector of Legal Metrology</p>
              <p className="text-[9px] text-[#7A8699]">Badge: LM-MH-8841 · Govt of India</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
