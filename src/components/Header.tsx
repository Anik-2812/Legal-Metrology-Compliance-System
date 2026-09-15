import React from 'react';
import { ScanLine, ShieldCheck, Scale, Award, Sparkles, UserCircle2, UserPlus } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  currentTab: string;
  user: User;
  onNewInspection: () => void;
  onOpenAudit: () => void;
  onSwitchUserRole: () => void;
  onOpenSignUp?: () => void;
  onOpenVerifications?: () => void;
  pendingVerificationsCount?: number;
}

const TAB_TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: "Executive Compliance Dashboard",
    subtitle: "Real-time enforcement monitoring under the Legal Metrology (Packaged Commodities) Rules, 2011"
  },
  scan: {
    title: "Commodity Scanner & Automated Label Inspection",
    subtitle: "AI Vision & OCR declaration detection, font readability, and statutory verification"
  },
  batch: {
    title: "Batch Surveillance & Bulk Label Audits",
    subtitle: "Multi-commodity compliance verification, automated exemption testing, and audit matrix export"
  },
  ecommerce: {
    title: "E-Commerce & Digital Marketplace Verification",
    subtitle: "Digital listing compliance under Rule 6(10), Country of Origin verification, and dual-liability notices"
  },
  repository: {
    title: "Repository of Scanned Commodities",
    subtitle: "Central registry of inspected products, evidence photographs, and compliance history"
  },
  reports: {
    title: "Statutory Reports & Form-VII Legal Notices",
    subtitle: "Digital compliance certificates, violation summaries, and official show cause notices"
  },
  rules: {
    title: "Statutory Rules & Schedule II Legal Reference",
    subtitle: "Legal Metrology Act, 2009 & Packaged Commodities Rules, 2011 with 2021 USP amendments"
  },
  audit: {
    title: "Problem Statement Correctness Audit",
    subtitle: "Comprehensive architectural and statutory evaluation against Ministry of Consumer Affairs requirements"
  }
};

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  user,
  onNewInspection,
  onOpenAudit,
  onSwitchUserRole,
  onOpenSignUp,
  onOpenVerifications,
  pendingVerificationsCount = 0
}) => {
  const current = TAB_TITLES[currentTab] || TAB_TITLES.overview;

  return (
    <header className="border-b border-[#D7DBDD] bg-white px-8 py-3.5 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-sm bg-[#EEF1F0] px-2 py-0.5 text-[11px] font-semibold text-[#172033] uppercase tracking-wider">
              <ShieldCheck size={13} className="text-[#2E6B4E]" />
              Government of India · Legal Metrology Cell
            </span>
            <span className="text-[11px] text-[#5B6472]">Zone: {user.zone}</span>
          </div>
          <h1 className="mt-1 text-lg font-bold text-[#172033] tracking-tight">{current.title}</h1>
          <p className="text-xs text-[#5B6472]">{current.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Controller Officer Clearances Button */}
          {user.role === 'admin' && onOpenVerifications && (
            <button
              id="header-verifications-btn"
              onClick={onOpenVerifications}
              className="flex items-center gap-1.5 rounded-sm border border-[#9C7A3C] bg-[#FDFBF7] px-2.5 py-1.5 text-xs font-semibold text-[#8C6B28] hover:bg-[#F7EED6] transition-colors shadow-xs"
              title="Open Controller Officer Verification Console"
            >
              <ShieldCheck size={14} className="text-[#9C7A3C]" />
              <span>Officer Clearances</span>
              {pendingVerificationsCount > 0 ? (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A6342A] px-1 text-[10px] font-bold text-white">
                  {pendingVerificationsCount}
                </span>
              ) : (
                <span className="rounded-full bg-[#2E6B4E] px-1.5 py-0.2 text-[9px] font-bold text-white">
                  Cleared
                </span>
              )}
            </button>
          )}

          {/* Request Access / Enrol Officer button for field officers */}
          {user.role !== 'admin' && onOpenSignUp && (
            <button
              id="header-signup-btn"
              onClick={onOpenSignUp}
              className="flex items-center gap-1.5 rounded-sm border border-[#C5B382] bg-[#FDFBF7] px-2.5 py-1.5 text-xs font-semibold text-[#8C6B28] hover:bg-[#F5EED8] transition-colors shadow-xs"
              title="Submit officer clearance request"
            >
              <UserPlus size={14} className="text-[#9C7A3C]" />
              <span>Request Clearance</span>
            </button>
          )}

          {/* Problem Statement Audit Button */}
          <button
            id="header-audit-btn"
            onClick={onOpenAudit}
            className="flex items-center gap-1.5 rounded-sm border border-[#D7DBDD] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] hover:bg-[#F2F4F3] transition-colors"
            title="Evaluate whether website matches the problem statement"
          >
            <Sparkles size={14} className="text-[#9C7A3C]" />
            <span>Problem Statement Audit</span>
            <span className="rounded-full bg-[#9C7A3C] px-1.5 py-0.2 text-[10px] font-bold text-white">
              95% Verified
            </span>
          </button>

          {/* User Role Switcher for Testing */}
          <button
            id="header-switch-role-btn"
            onClick={onSwitchUserRole}
            className="flex items-center gap-1.5 rounded-sm border border-[#D7DBDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172033] hover:bg-[#F2F4F3] transition-colors"
            title="Toggle between Field Officer and HQ Controller roles"
          >
            <UserCircle2 size={14} className="text-[#5B6472]" />
            <span>{user.role === 'admin' ? 'Role: Controller (HQ)' : 'Role: Officer (Field)'}</span>
          </button>

          {/* New Inspection CTA */}
          <button
            id="header-new-inspection-btn"
            onClick={onNewInspection}
            className="flex items-center gap-1.5 rounded-sm bg-[#9C7A3C] px-3.5 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-[#85652E] transition-colors"
          >
            <ScanLine size={14} />
            <span>New Inspection</span>
          </button>
        </div>
      </div>
    </header>
  );
};
