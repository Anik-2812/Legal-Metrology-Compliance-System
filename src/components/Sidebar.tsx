import React from 'react';
import {
  LayoutGrid,
  ScanLine,
  Boxes,
  FileText,
  Scale,
  Sparkles,
  LogOut,
  Building2,
  BadgeCheck,
  Layers,
  Globe,
  UserPlus,
  ShieldCheck,
  Clock
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tabId: string) => void;
  user: User;
  onSignOut: () => void;
  onOpenSignUp?: () => void;
  onOpenVerifications?: () => void;
  pendingVerificationsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  user,
  onSignOut,
  onOpenSignUp,
  onOpenVerifications,
  pendingVerificationsCount = 0
}) => {
  const navItems = [
    { id: 'overview', label: 'Overview Dashboard', icon: LayoutGrid },
    { id: 'scan', label: 'Scan & Inspect', icon: ScanLine },
    { id: 'batch', label: 'Batch Label Audit', icon: Layers, badge: 'New' },
    { id: 'ecommerce', label: 'E-Commerce Verification', icon: Globe, badge: 'Rule 6(10)' },
    { id: 'repository', label: 'Product Repository', icon: Boxes },
    { id: 'reports', label: 'Reports & Notices', icon: FileText },
    { id: 'rules', label: 'Statutory Rules & Slabs', icon: Scale },
    { id: 'audit', label: 'Problem Statement Audit', icon: Sparkles, badge: 'Review' },
  ];

  return (
    <aside className="flex w-64 shrink-0 flex-col bg-[#172033] px-4 py-5 text-[#D7DBDD] border-r border-[#26334D]">
      {/* Gov Emblem & Department Header */}
      <div className="mb-6 px-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-[#9C7A3C] text-white shadow-xs">
            <Building2 size={20} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white">Legal Metrology</p>
            <p className="text-[11px] text-[#93A1B5]">Compliance & Enforcement Cell</p>
          </div>
        </div>
        <div className="mt-3 border-t border-white/10 pt-2 text-[10px] text-[#7A8699]">
          Dept. of Consumer Affairs · Govt of India
        </div>
      </div>

      {/* Navigation */}
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-xs font-medium transition-all ${
                active
                  ? 'bg-white/12 text-white font-semibold shadow-xs'
                  : 'text-[#A6ADBB] hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon size={16} className={active ? 'text-[#C5B382]' : 'text-[#8B93A3]'} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="rounded-sm bg-[#9C7A3C]/40 px-1.5 py-0.5 text-[9px] font-semibold text-[#E5D7B7] uppercase">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Controller Access Verifications Navigation Item */}
        {user.role === 'admin' && onOpenVerifications && (
          <button
            id="sidebar-verifications-item-btn"
            onClick={onOpenVerifications}
            className="flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-xs font-medium text-[#E5D7B7] bg-[#9C7A3C]/20 hover:bg-[#9C7A3C]/30 hover:text-white transition-all border border-[#9C7A3C]/30 mt-2"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={16} className="text-[#C5B382]" />
              <span className="font-semibold">Officer Clearances</span>
            </div>
            {pendingVerificationsCount > 0 ? (
              <span className="rounded-full bg-[#A6342A] px-1.5 py-0.2 text-[9px] font-bold text-white animate-pulse">
                {pendingVerificationsCount} Pending
              </span>
            ) : (
              <span className="rounded-full bg-[#2E6B4E]/50 px-1.5 py-0.2 text-[9px] font-bold text-[#A7F3D0]">
                Clean
              </span>
            )}
          </button>
        )}
      </nav>

      {/* Officer / User Profile & Sign Out Footer */}
      <div className="mt-auto border-t border-white/10 pt-4 text-xs">
        <div className="rounded-sm bg-white/5 p-3 mb-2">
          <div className="flex items-center gap-2">
            <BadgeCheck size={14} className="text-[#2E6B4E]" />
            <p className="font-semibold text-white truncate">{user.name}</p>
          </div>
          <p className="text-[11px] text-[#93A1B5] mt-0.5">
            {user.role === 'admin' ? 'Controller of Metrology' : 'Enforcement Officer'}
          </p>
          <div className="mt-1 flex items-center justify-between text-[10px] text-[#7A8699]">
            <span className="font-mono">{user.badge_number}</span>
            <span className="truncate max-w-[120px]">{user.zone}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          {user.role === 'admin' && onOpenVerifications ? (
            <button
              id="sidebar-open-verifications-btn"
              onClick={onOpenVerifications}
              className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-[#9C7A3C]/50 bg-[#9C7A3C]/20 px-3 py-1.5 text-xs font-semibold text-[#E5D7B7] hover:bg-[#9C7A3C]/35 hover:text-white transition-colors"
              title="Open statutory verification console"
            >
              <ShieldCheck size={13} className="text-[#C5B382]" />
              <span>Verify Officer Clearances</span>
            </button>
          ) : onOpenSignUp ? (
            <button
              id="sidebar-signup-btn"
              onClick={onOpenSignUp}
              className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-[#9C7A3C]/40 bg-[#9C7A3C]/15 px-3 py-1.5 text-xs font-semibold text-[#E5D7B7] hover:bg-[#9C7A3C]/25 hover:text-white transition-colors"
              title="Submit officer access request"
            >
              <UserPlus size={13} className="text-[#C5B382]" />
              <span>Request Clearance</span>
            </button>
          ) : null}

          <button
            id="sidebar-signout-btn"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-white/10 px-3 py-1.5 text-xs text-[#A6ADBB] hover:bg-white/5 hover:text-white transition-colors"
          >
            <LogOut size={13} />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
