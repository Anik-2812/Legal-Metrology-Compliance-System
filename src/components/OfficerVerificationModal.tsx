import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  UserCheck,
  UserX,
  AlertCircle,
  Search,
  RefreshCw,
  Clock,
  BadgeCheck,
  MapPin,
  Mail,
  Briefcase,
  FileText,
  X,
  CheckCircle2,
  Lock,
  ExternalLink,
  Filter,
  Eye,
  KeyRound,
  Plus,
  Copy,
  Trash2
} from 'lucide-react';
import { AccessRequest, User, ControllerInvitation } from '../types';

interface OfficerVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onLoginAsOfficer?: (officerUsername: string) => void;
  onRequestCountChanged?: (pendingCount: number) => void;
}

export const OfficerVerificationModal: React.FC<OfficerVerificationModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginAsOfficer,
  onRequestCountChanged
}) => {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending_count: 0,
    approved_count: 0,
    rejected_count: 0
  });
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'rejected' | 'all' | 'warrants'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Controller Warrants / Invitations state
  const [invitations, setInvitations] = useState<ControllerInvitation[]>([]);
  const [masterKeyHint, setMasterKeyHint] = useState<string>('');
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [newInvName, setNewInvName] = useState('');
  const [newInvEmail, setNewInvEmail] = useState('');
  const [newInvDesignation, setNewInvDesignation] = useState('Assistant Controller of Legal Metrology');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Reject dialog state
  const [rejectDialogReq, setRejectDialogReq] = useState<AccessRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('Service badge ID could not be validated against Zonal cadre roll.');

  // Detail inspection state
  const [selectedReq, setSelectedReq] = useState<AccessRequest | null>(null);

  const fetchInvitations = useCallback(async () => {
    setInvitationsLoading(true);
    try {
      const res = await fetch('/api/admin/controller-invitations');
      if (res.ok) {
        const data = await res.json();
        setInvitations(data.invitations || []);
        setMasterKeyHint(data.master_key_hint || '');
      }
    } catch {
      // ignore
    } finally {
      setInvitationsLoading(false);
    }
  }, []);

  const handleGenerateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/admin/controller-invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issued_to_name: newInvName.trim() || undefined,
          issued_to_email: newInvEmail.trim() || undefined,
          designation: newInvDesignation
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate invitation warrant');
      setSuccessBanner(`Statutory Controller Warrant Token ${data.invitation.code} generated successfully! Valid for 30 days.`);
      setNewInvName('');
      setNewInvEmail('');
      await fetchInvitations();
    } catch (err: any) {
      setError(err.message || 'Error generating Controller warrant');
    }
  };

  const handleRevokeInvitation = async (code: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/controller-invitations/${encodeURIComponent(code)}/revoke`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to revoke token');
      setSuccessBanner(`Controller warrant token ${code} revoked.`);
      await fetchInvitations();
    } catch (err: any) {
      setError(err.message || 'Error revoking token');
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/access-requests');
      if (!res.ok) throw new Error('Failed to load access verification requests');
      const data = await res.json();
      setRequests(data.requests || []);
      setStats(data.stats || {
        total: (data.requests || []).length,
        pending_count: (data.requests || []).filter((r: AccessRequest) => r.status === 'pending_verification').length,
        approved_count: (data.requests || []).filter((r: AccessRequest) => r.status === 'active').length,
        rejected_count: (data.requests || []).filter((r: AccessRequest) => r.status === 'rejected').length
      });
      if (onRequestCountChanged && data.stats) {
        onRequestCountChanged(data.stats.pending_count);
      }
    } catch (err: any) {
      setError(err.message || 'Error communicating with clearance server');
    } finally {
      setLoading(false);
    }
  }, [onRequestCountChanged]);

  useEffect(() => {
    if (isOpen) {
      fetchRequests();
      fetchInvitations();
      setSuccessBanner(null);
    }
  }, [isOpen, fetchRequests, fetchInvitations]);

  if (!isOpen) return null;

  // Handle Approve
  const handleApprove = async (req: AccessRequest) => {
    setActionBusyId(req.id);
    setError(null);
    setSuccessBanner(null);
    try {
      const res = await fetch(`/api/admin/access-requests/${req.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewer_name: `${currentUser.name} (${currentUser.badge_number}, Controller)`,
          reviewer_notes: `Statutory clearance granted under Section 15. Zonal deployment in ${req.zone} verified.`
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to approve clearance');

      setSuccessBanner(`Clearance granted for Officer ${req.name} (${req.badge_number}). Account credentials are now ACTIVE.`);
      await fetchRequests();
    } catch (err: any) {
      setError(err.message || 'Failed to approve clearance request.');
    } finally {
      setActionBusyId(null);
    }
  };

  // Handle Reject Submit
  const handleConfirmReject = async () => {
    if (!rejectDialogReq) return;
    setActionBusyId(rejectDialogReq.id);
    setError(null);
    setSuccessBanner(null);
    try {
      const res = await fetch(`/api/admin/access-requests/${rejectDialogReq.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewer_name: `${currentUser.name} (${currentUser.badge_number}, Controller)`,
          reason: rejectReason.trim() || 'Cadre authorization denied by Zonal Controller.'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reject clearance');

      setSuccessBanner(`Access request for ${rejectDialogReq.name} was rejected with official record.`);
      setRejectDialogReq(null);
      await fetchRequests();
    } catch (err: any) {
      setError(err.message || 'Failed to record rejection.');
    } finally {
      setActionBusyId(null);
    }
  };

  // Filtered requests
  const filteredRequests = requests.filter((r) => {
    if (activeTab === 'pending' && r.status !== 'pending_verification') return false;
    if (activeTab === 'active' && r.status !== 'active') return false;
    if (activeTab === 'rejected' && r.status !== 'rejected') return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.username.toLowerCase().includes(q) ||
      r.badge_number.toLowerCase().includes(q) ||
      r.reference_number.toLowerCase().includes(q) ||
      r.zone.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q)
    );
  });

  return (
    <div
      id="officer-verification-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0E1524]/75 p-3 sm:p-6 backdrop-blur-xs font-sans"
    >
      <div
        id="officer-verification-modal-card"
        className="relative my-auto flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xs border border-[#D7DBDD] bg-white shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#D7DBDD] bg-[#172033] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xs bg-[#9C7A3C] text-white shadow-xs">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#E5D7B7]">
                  Controller Administration
                </span>
                <span className="rounded-xs bg-[#2E6B4E]/40 px-1.5 py-0.2 text-[9px] font-semibold text-[#8FD5B4]">
                  Confidential
                </span>
              </div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Officer Clearance & Credential Verification Console
              </h2>
            </div>
          </div>
          <button
            id="close-verification-modal-btn"
            onClick={onClose}
            className="rounded-xs bg-white/10 p-1.5 text-[#D7DBDD] hover:bg-white/20 hover:text-white transition-colors"
            title="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sub-header / Statutory Notice */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E5E8E5] bg-[#F7F8F6] px-6 py-2.5 text-xs text-[#5B6472]">
          <div className="flex items-center gap-2">
            <BadgeCheck size={14} className="text-[#9C7A3C]" />
            <span>
              Mandated review under <strong>Section 15 (Power of Inspection)</strong> of the Legal Metrology Act, 2009.
            </span>
          </div>
          <div className="mt-1 sm:mt-0 text-[11px] text-[#7A8699]">
            Logged Controller: <span className="font-semibold text-[#172033]">{currentUser.name}</span> ({currentUser.badge_number})
          </div>
        </div>

        {/* Feedback Banners */}
        {error && (
          <div className="mx-6 mt-3 flex items-center justify-between rounded-xs border border-[#F0DAD6] bg-[#FDF3F2] p-2.5 text-xs text-[#A6342A]">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-xs font-semibold hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {successBanner && (
          <div className="mx-6 mt-3 flex items-center justify-between rounded-xs border border-[#C5E1D4] bg-[#F0F8F4] p-2.5 text-xs text-[#2E6B4E]">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{successBanner}</span>
            </div>
            <button onClick={() => setSuccessBanner(null)} className="text-xs font-semibold hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 gap-3 px-6 pt-4 sm:grid-cols-4">
          <div
            onClick={() => setActiveTab('pending')}
            className={`cursor-pointer rounded-xs border p-3 transition-all ${
              activeTab === 'pending'
                ? 'border-[#9C7A3C] bg-[#FDFBF7] shadow-xs ring-1 ring-[#9C7A3C]/30'
                : 'border-[#D7DBDD] bg-white hover:border-[#B9BEBB]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6B28]">Pending Clearance</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#9C7A3C] text-[10px] font-bold text-white">
                {stats.pending_count}
              </span>
            </div>
            <p className="mt-1 text-xl font-bold text-[#172033]">{stats.pending_count}</p>
            <p className="text-[10px] text-[#7A8699]">Awaiting Controller review</p>
          </div>

          <div
            onClick={() => setActiveTab('active')}
            className={`cursor-pointer rounded-xs border p-3 transition-all ${
              activeTab === 'active'
                ? 'border-[#2E6B4E] bg-[#F4F9F6] shadow-xs ring-1 ring-[#2E6B4E]/30'
                : 'border-[#D7DBDD] bg-white hover:border-[#B9BEBB]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2E6B4E]">Active Officers</span>
              <UserCheck size={14} className="text-[#2E6B4E]" />
            </div>
            <p className="mt-1 text-xl font-bold text-[#172033]">{stats.approved_count}</p>
            <p className="text-[10px] text-[#7A8699]">Authorized enforcement cadre</p>
          </div>

          <div
            onClick={() => setActiveTab('rejected')}
            className={`cursor-pointer rounded-xs border p-3 transition-all ${
              activeTab === 'rejected'
                ? 'border-[#A6342A] bg-[#FDF5F5] shadow-xs ring-1 ring-[#A6342A]/30'
                : 'border-[#D7DBDD] bg-white hover:border-[#B9BEBB]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A6342A]">Denied Access</span>
              <UserX size={14} className="text-[#A6342A]" />
            </div>
            <p className="mt-1 text-xl font-bold text-[#172033]">{stats.rejected_count}</p>
            <p className="text-[10px] text-[#7A8699]">Rejected statutory submissions</p>
          </div>

          <div
            onClick={() => setActiveTab('all')}
            className={`cursor-pointer rounded-xs border p-3 transition-all ${
              activeTab === 'all'
                ? 'border-[#172033] bg-[#F0F2F5] shadow-xs ring-1 ring-[#172033]/30'
                : 'border-[#D7DBDD] bg-white hover:border-[#B9BEBB]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6472]">Total Applications</span>
              <FileText size={14} className="text-[#5B6472]" />
            </div>
            <p className="mt-1 text-xl font-bold text-[#172033]">{stats.total}</p>
            <p className="text-[10px] text-[#7A8699]">All recorded requests</p>
          </div>
        </div>

        {/* Toolbar: Search, Refresh, and Tab Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-3 border-b border-[#E5E8E5]">
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b sm:border-b-0 border-[#D7DBDD] pb-2 sm:pb-0">
            <button
              onClick={() => setActiveTab('pending')}
              className={`rounded-xs px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'pending'
                  ? 'bg-[#172033] text-white'
                  : 'bg-[#EEF1F0] text-[#5B6472] hover:bg-[#E5E8E5]'
              }`}
            >
              Pending ({stats.pending_count})
            </button>
            <button
              onClick={() => setActiveTab('active')}
              className={`rounded-xs px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'active'
                  ? 'bg-[#172033] text-white'
                  : 'bg-[#EEF1F0] text-[#5B6472] hover:bg-[#E5E8E5]'
              }`}
            >
              Cleared / Active ({stats.approved_count})
            </button>
            <button
              onClick={() => setActiveTab('rejected')}
              className={`rounded-xs px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'rejected'
                  ? 'bg-[#172033] text-white'
                  : 'bg-[#EEF1F0] text-[#5B6472] hover:bg-[#E5E8E5]'
              }`}
            >
              Rejected ({stats.rejected_count})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`rounded-xs px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'bg-[#172033] text-white'
                  : 'bg-[#EEF1F0] text-[#5B6472] hover:bg-[#E5E8E5]'
              }`}
            >
              All ({stats.total})
            </button>
            <button
              id="tab-controller-warrants-btn"
              onClick={() => setActiveTab('warrants')}
              className={`rounded-xs px-2.5 py-1 text-xs font-semibold transition-colors flex items-center gap-1 ${
                activeTab === 'warrants'
                  ? 'bg-[#9C7A3C] text-white'
                  : 'bg-[#FFF6E5] text-[#8C6B28] border border-[#ECD189] hover:bg-[#F5EED8]'
              }`}
            >
              <KeyRound size={12} />
              <span>Controller Warrants ({invitations.length})</span>
            </button>
          </div>

          {/* Search and Refresh */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1 text-xs focus-within:border-[#9C7A3C]">
              <Search size={13} className="text-[#8B98AD] mr-1.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, badge, zone, ref…"
                className="w-40 sm:w-56 outline-none text-[#172033] placeholder:text-[#93A1B5]"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-[#8B98AD] hover:text-[#172033] ml-1">
                  <X size={12} />
                </button>
              )}
            </div>
            <button
              onClick={fetchRequests}
              disabled={loading}
              className="flex items-center gap-1 rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1 text-xs font-medium text-[#5B6472] hover:bg-[#F2F4F3] transition-colors disabled:opacity-50"
              title="Refresh requests"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Requests List or Warrants Management View */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'warrants' ? (
            <div className="space-y-6">
              {/* Statutory Warrant Security Notice */}
              <div className="rounded-xs border border-[#ECD189] bg-[#FFFDF8] p-4 text-xs text-[#8C6B28]">
                <div className="flex items-start gap-2.5">
                  <KeyRound size={18} className="text-[#9C7A3C] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-[#172033] text-sm">Controller Cadre Statutory Provisioning</h4>
                    <p className="mt-1 text-[#6E5523] leading-relaxed">
                      In accordance with Sections 13, 14 & 15 of the Legal Metrology Act, 2009, Controller accounts possess supervisory authority to inspect, verify, and approve enforcement officers.
                      To prevent unauthorized self-registration, Controller credentials can <strong>only</strong> be provisioned using either the server’s secret HQ Master Provisioning Key or an invitation warrant code issued below.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
                      <span className="font-semibold text-[#172033]">Master Server Key (Environment configured):</span>
                      <span className="font-mono bg-[#F5EED8] px-2 py-0.5 rounded text-[#785C20] font-bold">
                        {masterKeyHint || 'LM-HQ-SEC-****-ALPHA'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Generate New Controller Invitation Form */}
              <div className="rounded-xs border border-[#D7DBDD] bg-white p-4 shadow-xs">
                <h4 className="text-xs font-bold text-[#172033] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Plus size={14} className="text-[#9C7A3C]" />
                  <span>Issue Statutory Controller Invitation Warrant Token</span>
                </h4>
                <form onSubmit={handleGenerateInvitation} className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5B6472] mb-1">
                      Designated Controller Officer
                    </label>
                    <input
                      type="text"
                      value={newInvName}
                      onChange={(e) => setNewInvName(e.target.value)}
                      placeholder="e.g. S. Sen, Jt. Controller"
                      className="w-full rounded-xs border border-[#D7DBDD] px-2.5 py-1.5 text-xs outline-none focus:border-[#9C7A3C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5B6472] mb-1">
                      Official NIC Email
                    </label>
                    <input
                      type="email"
                      value={newInvEmail}
                      onChange={(e) => setNewInvEmail(e.target.value)}
                      placeholder="e.g. ssen@nic.in"
                      className="w-full rounded-xs border border-[#D7DBDD] px-2.5 py-1.5 text-xs outline-none focus:border-[#9C7A3C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5B6472] mb-1">
                      Controller Rank / Designation
                    </label>
                    <select
                      value={newInvDesignation}
                      onChange={(e) => setNewInvDesignation(e.target.value)}
                      className="w-full rounded-xs border border-[#D7DBDD] px-2 py-1.5 text-xs outline-none bg-white"
                    >
                      <option value="Controller of Legal Metrology">Controller of Legal Metrology</option>
                      <option value="Joint Controller of Legal Metrology">Joint Controller of Legal Metrology</option>
                      <option value="Deputy Controller of Legal Metrology">Deputy Controller of Legal Metrology</option>
                      <option value="Assistant Controller of Legal Metrology">Assistant Controller of Legal Metrology</option>
                    </select>
                  </div>
                  <div>
                    <button
                      type="submit"
                      className="w-full rounded-xs bg-[#172033] py-2 text-xs font-semibold text-white hover:bg-[#26334D] transition-colors flex items-center justify-center gap-1.5"
                    >
                      <KeyRound size={13} />
                      <span>Issue Warrant Code</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Warrant Registry Table */}
              <div className="rounded-xs border border-[#D7DBDD] bg-white overflow-hidden shadow-xs">
                <div className="border-b border-[#D7DBDD] bg-[#F7F8F6] px-4 py-2.5 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#172033] tracking-tight">
                    Issued Controller Invitation Tokens ({invitations.length})
                  </h4>
                  <button
                    onClick={fetchInvitations}
                    disabled={invitationsLoading}
                    className="flex items-center gap-1 text-[11px] font-medium text-[#5B6472] hover:text-[#172033]"
                  >
                    <RefreshCw size={11} className={invitationsLoading ? 'animate-spin' : ''} />
                    <span>Refresh</span>
                  </button>
                </div>

                {invitations.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#7A8699]">
                    No invitation tokens found.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E8E5]">
                    {invitations.map((inv) => (
                      <div key={inv.code} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm text-[#172033] tracking-wide bg-[#F0F2F5] px-2 py-0.5 rounded-xs border border-[#D7DBDD]">
                              {inv.code}
                            </span>
                            <button
                              onClick={() => handleCopyCode(inv.code)}
                              className="text-[11px] text-[#9C7A3C] hover:text-[#7D6026] flex items-center gap-1 font-semibold"
                            >
                              <Copy size={12} />
                              <span>{copiedCode === inv.code ? 'Copied!' : 'Copy'}</span>
                            </button>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-xs ${
                                inv.status === 'active'
                                  ? 'bg-[#EBF7F0] text-[#2E6B4E] border border-[#BDE5CF]'
                                  : inv.status === 'used'
                                  ? 'bg-[#F0F2F5] text-[#5B6472] border border-[#D7DBDD]'
                                  : 'bg-[#FDF3F2] text-[#A6342A] border border-[#F5CAC7]'
                              }`}
                            >
                              {inv.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5B6472] flex flex-wrap items-center gap-x-3">
                            <span>Designation: <strong>{inv.designation}</strong></span>
                            {inv.issued_to_name && <span>Issued To: <strong>{inv.issued_to_name}</strong></span>}
                            <span>Created: {inv.created_at}</span>
                            <span>Expires: {inv.expires_at}</span>
                          </div>
                          {inv.used_by_user && (
                            <p className="text-[11px] text-[#2E6B4E]">
                              Redeemed by: @{inv.used_by_user}
                            </p>
                          )}
                        </div>

                        {inv.status === 'active' && (
                          <div className="shrink-0 flex items-center gap-2">
                            <button
                              onClick={() => handleRevokeInvitation(inv.code)}
                              className="rounded-xs border border-[#F5CAC7] bg-[#FDF3F2] px-2.5 py-1 text-xs font-semibold text-[#A6342A] hover:bg-[#FBE8E5]"
                            >
                              Revoke Token
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : loading && requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-[#5B6472]">
              <RefreshCw size={24} className="animate-spin text-[#9C7A3C] mb-2" />
              <p className="text-xs font-medium">Querying Zonal Clearance Registry…</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xs border border-dashed border-[#D7DBDD] py-12 text-center text-[#5B6472]">
              <ShieldCheck size={32} className="text-[#93A1B5] mb-2" />
              <p className="text-sm font-semibold text-[#172033]">No Access Requests Found</p>
              <p className="text-xs text-[#7A8699] mt-0.5 max-w-sm">
                {searchQuery
                  ? `No applications matched "${searchQuery}". Try clearing search.`
                  : activeTab === 'pending'
                  ? 'All pending officer applications have been verified. No new clearance requests in queue.'
                  : 'No records in this clearance status category.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredRequests.map((req) => {
                const isPending = req.status === 'pending_verification';
                const isApproved = req.status === 'active';
                const isRejected = req.status === 'rejected';
                const isBusy = actionBusyId === req.id;

                return (
                  <div
                    key={req.id}
                    id={`request-row-${req.id}`}
                    className={`rounded-xs border p-4 transition-all ${
                      isPending
                        ? 'border-[#C5B382] bg-[#FFFDF9] shadow-xs'
                        : isApproved
                        ? 'border-[#D7DBDD] bg-white'
                        : 'border-[#E5D7D5] bg-[#FCFBFB]'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                      {/* Left: Applicant Information */}
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#172033] tracking-tight">{req.name}</h3>

                          {/* Status Badge */}
                          {isPending && (
                            <span className="inline-flex items-center gap-1 rounded-xs bg-[#FFF3D6] px-2 py-0.5 text-[10px] font-bold text-[#8C6B28] border border-[#ECD189]">
                              <Clock size={11} />
                              Pending Verification
                            </span>
                          )}
                          {isApproved && (
                            <span className="inline-flex items-center gap-1 rounded-xs bg-[#EAF7EE] px-2 py-0.5 text-[10px] font-bold text-[#2E6B4E] border border-[#BCE6C8]">
                              <CheckCircle2 size={11} />
                              Active / Cleared
                            </span>
                          )}
                          {isRejected && (
                            <span className="inline-flex items-center gap-1 rounded-xs bg-[#FDF0EE] px-2 py-0.5 text-[10px] font-bold text-[#A6342A] border border-[#F6CBC7]">
                              <UserX size={11} />
                              Access Denied
                            </span>
                          )}

                          <span className="font-mono text-[10px] text-[#7A8699] bg-[#EEF1F0] px-1.5 py-0.5 rounded-xs">
                            {req.reference_number}
                          </span>
                        </div>

                        {/* Metadata Row */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B6472]">
                          <div className="flex items-center gap-1">
                            <Briefcase size={12} className="text-[#8B98AD]" />
                            <span className="font-medium text-[#172033]">{req.designation}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <BadgeCheck size={12} className="text-[#2E6B4E]" />
                            <span className="font-mono font-semibold">{req.badge_number}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin size={12} className="text-[#8B98AD]" />
                            <span>{req.zone}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Mail size={12} className="text-[#8B98AD]" />
                            <span className="font-mono text-[11px]">{req.email}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] font-mono text-[#7A8699]">@{req.username}</span>
                          </div>
                        </div>

                        {/* Official Justification */}
                        <div className="rounded-xs bg-[#F7F8F6] p-2 text-xs text-[#5B6472] border border-[#E5E8E5]">
                          <span className="font-semibold text-[#172033]">Posting / Reason for Access: </span>
                          <span>{req.reason_for_access}</span>
                        </div>

                        {/* Reviewer Audit Trail (if processed) */}
                        {req.reviewed_by && (
                          <div className="text-[11px] text-[#7A8699] flex flex-wrap items-center gap-x-2">
                            <span>
                              Reviewed by: <strong className="text-[#172033]">{req.reviewed_by}</strong> on {req.reviewed_at}
                            </span>
                            {req.rejection_reason && (
                              <span className="text-[#A6342A] font-medium">
                                · Reason: {req.rejection_reason}
                              </span>
                            )}
                            {req.reviewer_notes && (
                              <span className="text-[#2E6B4E] font-medium">
                                · Note: {req.reviewer_notes}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right: Controller Action Controls */}
                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-end gap-2 shrink-0 pt-2 lg:pt-0">
                        {isPending && (
                          <>
                            <button
                              id={`approve-btn-${req.id}`}
                              onClick={() => handleApprove(req)}
                              disabled={isBusy}
                              className="flex items-center gap-1.5 rounded-xs bg-[#2E6B4E] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#24573F] transition-colors disabled:opacity-50"
                              title="Verify credentials and grant portal access"
                            >
                              <UserCheck size={14} />
                              <span>{isBusy ? 'Verifying…' : 'Approve Clearance'}</span>
                            </button>

                            <button
                              id={`reject-btn-${req.id}`}
                              onClick={() => {
                                setRejectDialogReq(req);
                                setRejectReason('Service badge ID could not be validated against Zonal cadre roll.');
                              }}
                              disabled={isBusy}
                              className="flex items-center gap-1.5 rounded-xs border border-[#F0DAD6] bg-[#FDF3F2] px-2.5 py-1.5 text-xs font-semibold text-[#A6342A] hover:bg-[#FBE8E5] transition-colors disabled:opacity-50"
                              title="Deny access request"
                            >
                              <UserX size={14} />
                              <span>Deny Request</span>
                            </button>
                          </>
                        )}

                        {isApproved && onLoginAsOfficer && (
                          <button
                            id={`test-login-btn-${req.id}`}
                            onClick={() => onLoginAsOfficer(req.username)}
                            className="flex items-center gap-1 rounded-xs border border-[#C5B382] bg-[#FDFBF7] px-2.5 py-1.5 text-xs font-semibold text-[#8C6B28] hover:bg-[#F5EED8] transition-colors"
                            title="Simulate session as this authorized officer"
                          >
                            <ExternalLink size={13} />
                            <span>Test Session as Officer</span>
                          </button>
                        )}

                        {isRejected && (
                          <button
                            onClick={() => handleApprove(req)}
                            disabled={isBusy}
                            className="flex items-center gap-1 rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1 text-xs font-medium text-[#5B6472] hover:bg-[#F2F4F3] transition-colors"
                            title="Re-open and grant clearance"
                          >
                            <RefreshCw size={12} />
                            <span>Re-evaluate & Approve</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-[#D7DBDD] bg-[#F7F8F6] px-6 py-3 text-xs text-[#5B6472]">
          <div className="flex items-center gap-2">
            <Lock size={13} className="text-[#9C7A3C]" />
            <span>
              All approval actions are cryptographically logged with Controller Badge ID for vigilance auditing.
            </span>
          </div>
          <button
            id="modal-footer-close-btn"
            onClick={onClose}
            className="mt-2 sm:mt-0 rounded-xs border border-[#D7DBDD] bg-white px-4 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F2F4F3] transition-colors"
          >
            Close Console
          </button>
        </div>
      </div>

      {/* Rejection Dialog Confirmation Modal */}
      {rejectDialogReq && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xs border border-[#D7DBDD] bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-[#A6342A] mb-2">
              <UserX size={18} />
              <h4 className="text-sm font-bold">Deny Statutory Access Clearance</h4>
            </div>
            <p className="text-xs text-[#5B6472]">
              You are denying portal access for <strong>{rejectDialogReq.name}</strong> ({rejectDialogReq.badge_number}).
              Please record the statutory reason for the vigilance log:
            </p>

            <div className="mt-3">
              <label className="block text-[11px] font-semibold text-[#5B6472] mb-1">
                Official Rejection Reason:
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full rounded-xs border border-[#D7DBDD] p-2 text-xs text-[#172033] outline-none focus:border-[#A6342A]"
                placeholder="Specify reason (e.g. Invalid Service Badge, Jurisdiction mismatch, etc.)"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectDialogReq(null)}
                className="rounded-xs border border-[#D7DBDD] bg-white px-3 py-1.5 text-xs text-[#5B6472] hover:bg-[#F2F4F3]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={actionBusyId === rejectDialogReq.id}
                className="rounded-xs bg-[#A6342A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#8F2C23]"
              >
                {actionBusyId === rejectDialogReq.id ? 'Recording Denial…' : 'Confirm Access Denial'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
