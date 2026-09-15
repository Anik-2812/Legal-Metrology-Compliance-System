import React, { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  Scale,
  User,
  UserCheck,
  UserX,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  MapPin,
  RefreshCw,
  X,
  FileCheck2,
  Clock,
  Search,
  FileText,
  Mail,
  ShieldAlert,
  ChevronRight,
  UserPlus,
  KeyRound
} from 'lucide-react';
import { User as UserType, UserRole, AccessRequest } from '../types';

interface LoginModalProps {
  onLoginSuccess: (token: string, user: UserType) => void;
  initialMode?: 'signin' | 'signup' | 'status';
  onClose?: () => void;
  canClose?: boolean;
}

const ZONES = [
  'Zone 3 (Central - Maharashtra & MP)',
  'Zone 1 (North - Delhi NCR & Punjab)',
  'Zone 2 (East - West Bengal & Bihar)',
  'Zone 4 (South - Karnataka & Tamil Nadu)',
  'HQ Central Flying Squad (New Delhi)',
  'State Special Enforcement Directorate'
];

const DESIGNATIONS = [
  'Inspector of Legal Metrology (Field Enforcement)',
  'Assistant Controller of Legal Metrology',
  'Deputy Controller (Zonal Flying Squad)',
  'Senior Technical Enforcement Officer',
  'Controller of Legal Metrology (Executive Review)'
];

export const LoginModal: React.FC<LoginModalProps> = ({
  onLoginSuccess,
  initialMode = 'signin',
  onClose,
  canClose = false
}) => {
  const [mode, setMode] = useState<'signin' | 'request_access' | 'check_status'>(
    initialMode === 'signup' ? 'request_access' : (initialMode as any) || 'signin'
  );

  // Sign In state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Pending gate warning state
  const [pendingNotice, setPendingNotice] = useState<{
    reference_number?: string;
    message: string;
    username: string;
  } | null>(null);

  // Request Access state
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqDesignation, setReqDesignation] = useState(DESIGNATIONS[0]);
  const [reqZone, setReqZone] = useState(ZONES[0]);
  const [reqBadge, setReqBadge] = useState(() => `LM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
  const [reqUsername, setReqUsername] = useState('');
  const [reqPassword, setReqPassword] = useState('');
  const [showReqPassword, setShowReqPassword] = useState(false);
  const [reqControllerKey, setReqControllerKey] = useState('');
  const [reqReason, setReqReason] = useState('Zonal packaged commodities surveillance and Section 15 compliance inspection duty.');
  const [reqAffirm, setReqAffirm] = useState(true);
  const [hasEditedUsername, setHasEditedUsername] = useState(false);

  // Submitted receipt
  const [submittedReceipt, setSubmittedReceipt] = useState<AccessRequest | null>(null);

  // Check Status state
  const [statusQuery, setStatusQuery] = useState('');
  const [statusResult, setStatusResult] = useState<AccessRequest | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  // General UI state
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleNameChange = (newName: string) => {
    setReqName(newName);
    if (!hasEditedUsername) {
      const generated = newName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 14);
      setReqUsername(generated);
      if (!reqEmail) {
        setReqEmail(generated ? `${generated}@nic.in` : '');
      }
    }
  };

  const handleRegenerateBadge = () => {
    const code = ['MH', 'DL', 'KA', 'WB', 'GJ', 'TN'][Math.floor(Math.random() * 6)];
    const num = Math.floor(1000 + Math.random() * 9000);
    setReqBadge(`LM-${code}-${num}`);
  };

  // Password strength calculation
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: 'Not entered', color: 'bg-gray-200' };
    if (pwd.length < 4) return { score: 1, label: 'Too short (min 4 chars)', color: 'bg-rose-500' };
    let score = 1;
    if (pwd.length >= 8) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[A-Z]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 2) return { score: 2, label: 'Moderate', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-emerald-500' };
    return { score: 4, label: 'Strong', color: 'bg-[#2E6B4E]' };
  };

  const pwdStrength = getPasswordStrength(reqPassword);

  // Submit Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setPendingNotice(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.error === 'CLEARANCE_PENDING') {
          setPendingNotice({
            reference_number: data.details?.reference_number || 'REQ-LM-PENDING',
            message: data.message,
            username: loginUsername.trim()
          });
          return;
        }
        throw new Error(data.message || data.error || 'Authentication failed. Please verify credentials.');
      }

      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setBusy(false);
    }
  };

  // Submit Access Request (Approval Model)
  const handleRequestAccessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedReceipt(null);

    if (!reqName.trim()) {
      setError('Please provide officer full legal name.');
      return;
    }

    if (!reqPassword || reqPassword.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    if (!reqAffirm) {
      setError('You must confirm statutory authorization under Section 15 of the Legal Metrology Act, 2009.');
      return;
    }

    const isControllerRank = reqDesignation.toLowerCase().includes('controller');
    if (isControllerRank && !reqControllerKey.trim()) {
      setError('A valid HQ Statutory Warrant Key or Controller Invitation Code is required to provision Controller accounts.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: reqName.trim(),
        username: reqUsername.trim() || undefined,
        password: reqPassword,
        role: isControllerRank ? 'admin' : 'officer',
        zone: reqZone,
        badge_number: reqBadge.trim(),
        email: reqEmail.trim() || `${reqUsername || 'officer'}@nic.in`,
        designation: reqDesignation,
        reason_for_access: reqReason.trim(),
        controller_key: isControllerRank ? reqControllerKey.trim().toUpperCase() : undefined
      };

      const res = await fetch('/api/auth/request-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit clearance request.');
      }

      if (data.activated && data.user) {
        // Direct activation with statutory warrant key!
        setSuccessMsg(data.message || 'Controller credentials verified and activated!');
        // Automatically authenticate user or show receipt
        onLoginSuccess(`token_${data.user.username}_${Date.now()}`, data.user);
        return;
      }

      setSubmittedReceipt(data.request);
      setSuccessMsg(`Official clearance request submitted under Ref #${data.reference_number}.`);
    } catch (err: any) {
      setError(err.message || 'Access clearance submission failed.');
    } finally {
      setBusy(false);
    }
  };

  // Check Status Query
  const handleTrackStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusQuery.trim()) return;

    setStatusLoading(true);
    setStatusError(null);
    setStatusResult(null);

    try {
      const res = await fetch(`/api/auth/request-status/${encodeURIComponent(statusQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No matching access request record found.');
      }
      setStatusResult(data.request);
    } catch (err: any) {
      setStatusError(err.message || 'Failed to locate clearance record.');
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <div
      id="auth-portal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0E1524]/75 p-3 sm:p-6 backdrop-blur-xs font-sans"
    >
      <div
        id="auth-portal-card"
        className="relative my-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-xs border border-[#D7DBDD] bg-white shadow-2xl md:flex-row"
      >
        {/* Close Button if opened as modal in app */}
        {canClose && onClose && (
          <button
            id="auth-close-btn"
            onClick={onClose}
            className="absolute right-3.5 top-3.5 z-20 rounded-xs bg-[#172033]/10 p-1.5 text-[#5B6472] hover:bg-[#172033]/20 hover:text-[#172033] transition-colors"
            title="Close"
          >
            <X size={16} />
          </button>
        )}

        {/* ---------------- LEFT PANEL: STATUTORY DIRECTIVE & PORTAL IDENTITY ---------------- */}
        <div className="relative flex w-full flex-col justify-between bg-[#172033] p-6 text-[#D7DBDD] md:w-5/12 md:p-8">
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 bg-[radial-gradient(#9C7A3C_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

          <div className="relative z-10">
            {/* National Crest Badge */}
            <div className="flex items-center gap-2.5 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xs bg-[#9C7A3C] text-white shadow-md">
                <Scale size={22} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2E6B4E]" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#C5B382]">
                    Govt. of India
                  </p>
                </div>
                <h1 className="text-xs font-bold uppercase tracking-wider text-white">
                  Legal Metrology Cell
                </h1>
              </div>
            </div>

            <div className="mb-4">
              <h2 className="text-base font-bold text-white tracking-tight">
                Restricted Enforcement Surveillance Portal
              </h2>
              <p className="mt-1.5 text-xs text-[#93A1B5] leading-relaxed">
                Statutory gateway for packaged commodity labeling audits under the{' '}
                <span className="text-white font-medium">Legal Metrology (Packaged Commodities) Rules, 2011</span> and Section 15 of the Legal Metrology Act, 2009.
              </p>
            </div>

            <div className="my-5 border-t border-white/10" />

            {/* Confidential Access Protocol Notice */}
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 rounded-xs bg-white/10 p-1 text-[#C5B382]">
                  <ShieldCheck size={13} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-white">Confidential & Non-Public</p>
                  <p className="text-[10px] text-[#8B98AD]">
                    Open registration is strictly prohibited. Access is restricted exclusively to authorized government officers upon Controller clearance.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 rounded-xs bg-white/10 p-1 text-[#C5B382]">
                  <UserCheck size={13} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-white">Zonal Controller Verification</p>
                  <p className="text-[10px] text-[#8B98AD]">
                    All officer clearance requests are vetted against official service rolls and posting orders before credentials become active.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 rounded-xs bg-white/10 p-1 text-[#C5B382]">
                  <FileCheck2 size={13} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-white">Immutable Statutory Audit Trail</p>
                  <p className="text-[10px] text-[#8B98AD]">
                    Every login, inspection scan, and show-cause notice is digitally sealed with the verified officer’s badge number.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Statutory Confidentiality Notice */}
          <div className="relative z-10 mt-6 rounded-xs border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#E5D7B7] uppercase tracking-wider">
              <Lock size={12} className="text-[#2E6B4E]" />
              <span>Section 15 Clearance Protocol</span>
            </div>
            <p className="mt-1 text-[10px] text-[#8B98AD] leading-normal">
              Unauthorized access or attempting to impersonate an enforcement officer is a punishable offense under the IT Act and Section 43 of the Legal Metrology Act.
            </p>
          </div>
        </div>

        {/* ---------------- RIGHT PANEL: SIGN IN / REQUEST ACCESS / TRACK STATUS ---------------- */}
        <div className="flex w-full flex-col justify-between bg-white p-6 sm:p-8 md:w-7/12">
          <div>
            {/* Top Mode Switcher Tabs */}
            <div className="mb-5 flex border-b border-[#D7DBDD]">
              <button
                id="tab-btn-signin"
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setSuccessMsg(null);
                  setPendingNotice(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-all ${
                  mode === 'signin'
                    ? 'border-[#9C7A3C] text-[#172033] bg-[#FDFBF7]'
                    : 'border-transparent text-[#5B6472] hover:text-[#172033]'
                }`}
              >
                <User size={14} className={mode === 'signin' ? 'text-[#9C7A3C]' : ''} />
                <span>Officer Sign In</span>
              </button>

              <button
                id="tab-btn-request-access"
                type="button"
                onClick={() => {
                  setMode('request_access');
                  setError(null);
                  setSuccessMsg(null);
                  setPendingNotice(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-all ${
                  mode === 'request_access'
                    ? 'border-[#9C7A3C] text-[#172033] bg-[#FDFBF7]'
                    : 'border-transparent text-[#5B6472] hover:text-[#172033]'
                }`}
              >
                <UserPlus size={14} className={mode === 'request_access' ? 'text-[#9C7A3C]' : ''} />
                <span>Request Clearance</span>
              </button>

              <button
                id="tab-btn-check-status"
                type="button"
                onClick={() => {
                  setMode('check_status');
                  setError(null);
                  setSuccessMsg(null);
                  setPendingNotice(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-all ${
                  mode === 'check_status'
                    ? 'border-[#9C7A3C] text-[#172033] bg-[#FDFBF7]'
                    : 'border-transparent text-[#5B6472] hover:text-[#172033]'
                }`}
              >
                <Clock size={14} className={mode === 'check_status' ? 'text-[#9C7A3C]' : ''} />
                <span>Track Status</span>
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div
                id="auth-error-alert"
                className="mb-4 flex items-start gap-2 rounded-xs border border-[#F0DAD6] bg-[#FDF3F2] p-2.5 text-xs text-[#A6342A]"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Message */}
            {successMsg && !submittedReceipt && (
              <div
                id="auth-success-alert"
                className="mb-4 flex items-start gap-2 rounded-xs border border-[#C5E1D4] bg-[#F0F8F4] p-2.5 text-xs text-[#2E6B4E]"
              >
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* ---------------- MODE 1: OFFICER SIGN IN ---------------- */}
            {mode === 'signin' && (
              <div>
                <div className="mb-3.5">
                  <h3 className="text-sm font-bold text-[#172033] tracking-tight">
                    Authorized Officer Sign-In
                  </h3>
                  <p className="text-[11px] text-[#5B6472]">
                    Authenticate with verified departmental credentials or test with an evaluation persona.
                  </p>
                </div>

                {/* Statutory Pending Clearance Alert (If tried logging into unapproved account) */}
                {pendingNotice && (
                  <div
                    id="pending-clearance-notice"
                    className="mb-4 rounded-xs border border-[#ECD189] bg-[#FFFBF0] p-3.5 text-xs text-[#8C6B28] shadow-xs"
                  >
                    <div className="flex items-center gap-2 font-bold text-[#172033]">
                      <Clock size={16} className="text-[#9C7A3C]" />
                      <span>Access Restricted: Clearance Verification Pending</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#6B5525] leading-relaxed">
                      Your officer account <strong>@{pendingNotice.username}</strong> is currently waiting for verification by the Zonal Controller under Reference No.{' '}
                      <span className="font-mono font-bold text-[#172033] bg-[#F5EACB] px-1 py-0.5 rounded-xs">
                        {pendingNotice.reference_number}
                      </span>.
                    </p>
                    <div className="mt-2.5 flex items-center justify-between pt-1 border-t border-[#ECD189]/60 text-[11px]">
                      <span className="text-[#6B5525]">Track application clearance progress:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusQuery(pendingNotice.reference_number || pendingNotice.username);
                          setMode('check_status');
                        }}
                        className="font-semibold text-[#8C6B28] hover:underline"
                      >
                        Track Status →
                      </button>
                    </div>
                  </div>
                )}

                {/* Official Sign In Form */}
                <form id="signin-form" onSubmit={handleLoginSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="signin-username"
                      className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                    >
                      Officer ID / Username
                    </label>
                    <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C] focus-within:ring-1 focus-within:ring-[#9C7A3C]/30">
                      <User size={14} className="text-[#5B6472] mr-2 shrink-0" />
                      <input
                        id="signin-username"
                        type="text"
                        value={loginUsername}
                        onChange={(e) => {
                          setLoginUsername(e.target.value);
                          setPendingNotice(null);
                        }}
                        placeholder="Enter username (e.g. officer)"
                        required
                        className="w-full text-xs text-[#172033] outline-none placeholder:text-[#93A1B5]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signin-password"
                      className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                    >
                      Password
                    </label>
                    <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C] focus-within:ring-1 focus-within:ring-[#9C7A3C]/30">
                      <Lock size={14} className="text-[#5B6472] mr-2 shrink-0" />
                      <input
                        id="signin-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password"
                        required
                        className="w-full text-xs text-[#172033] outline-none placeholder:text-[#93A1B5]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="text-[#8B98AD] hover:text-[#172033] ml-1 p-0.5"
                        title={showLoginPassword ? 'Hide password' : 'Show password'}
                      >
                        {showLoginPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <button
                    id="signin-submit-btn"
                    type="submit"
                    disabled={busy || !loginUsername || !loginPassword}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xs bg-[#172033] py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#26334D] transition-colors disabled:opacity-60"
                  >
                    <span>{busy ? 'Verifying Clearance & Authenticating…' : 'Access Enforcement Workspace'}</span>
                    <ArrowRight size={14} />
                  </button>

                  <div className="pt-2 text-center text-[11px] text-[#5B6472]">
                    Don't have statutory clearance yet?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('request_access')}
                      className="font-semibold text-[#9C7A3C] hover:underline"
                    >
                      Submit Official Access Request
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ---------------- MODE 2: REQUEST OFFICIAL ACCESS (APPROVAL MODEL) ---------------- */}
            {mode === 'request_access' && (
              <div>
                {!submittedReceipt ? (
                  <div>
                    <div className="mb-3">
                      <h3 className="text-sm font-bold text-[#172033] tracking-tight">
                        Officer Access & Clearance Application
                      </h3>
                      <p className="text-[11px] text-[#5B6472]">
                        Submit your departmental posting details. Access is granted upon validation by the Zonal Controller.
                      </p>
                    </div>

                    <form id="request-access-form" onSubmit={handleRequestAccessSubmit} className="space-y-3">
                      {/* Name & Official Email */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="req-name"
                            className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                          >
                            Officer Legal Name <span className="text-rose-600">*</span>
                          </label>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C]">
                            <User size={13} className="text-[#5B6472] mr-2 shrink-0" />
                            <input
                              id="req-name"
                              type="text"
                              value={reqName}
                              onChange={(e) => handleNameChange(e.target.value)}
                              placeholder="e.g. Vikramaditya Sen"
                              required
                              className="w-full text-xs text-[#172033] outline-none placeholder:text-[#93A1B5]"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="req-email"
                            className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                          >
                            Departmental Email <span className="text-rose-600">*</span>
                          </label>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C]">
                            <Mail size={13} className="text-[#5B6472] mr-2 shrink-0" />
                            <input
                              id="req-email"
                              type="email"
                              value={reqEmail}
                              onChange={(e) => setReqEmail(e.target.value)}
                              placeholder="officer.name@nic.in"
                              required
                              className="w-full text-xs font-mono text-[#172033] outline-none placeholder:text-[#93A1B5]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Cadre Designation & Jurisdiction Zone */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="req-designation"
                            className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                          >
                            Enforcement Cadre / Designation
                          </label>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2 py-1.5">
                            <Briefcase size={13} className="text-[#5B6472] mr-1.5 shrink-0" />
                            <select
                              id="req-designation"
                              value={reqDesignation}
                              onChange={(e) => setReqDesignation(e.target.value)}
                              className="w-full bg-transparent text-xs text-[#172033] outline-none truncate"
                            >
                              {DESIGNATIONS.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="req-zone"
                            className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                          >
                            Posting Jurisdiction Zone
                          </label>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2 py-1.5">
                            <MapPin size={13} className="text-[#5B6472] mr-1.5 shrink-0" />
                            <select
                              id="req-zone"
                              value={reqZone}
                              onChange={(e) => setReqZone(e.target.value)}
                              className="w-full bg-transparent text-xs text-[#172033] outline-none truncate"
                            >
                              {ZONES.map((z) => (
                                <option key={z} value={z}>
                                  {z}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Statutory Warrant / Provisioning Key requirement for Controller rank */}
                      {reqDesignation.toLowerCase().includes('controller') && (
                        <div className="rounded-xs border border-[#ECD189] bg-[#FFFDF8] p-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-1.5">
                              <KeyRound size={14} className="text-[#9C7A3C]" />
                              <label
                                htmlFor="req-controller-key"
                                className="block text-[11px] font-bold text-[#8C6B28]"
                              >
                                HQ Statutory Master Key or Invitation Warrant Code <span className="text-rose-600">*</span>
                              </label>
                            </div>
                            <span className="rounded-xs bg-[#9C7A3C]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#7D6026]">
                              Restricted Access
                            </span>
                          </div>
                          <p className="text-[10px] text-[#7D6026] mb-2 leading-relaxed">
                            Under Sections 13–15, Controller accounts hold executive superintendence over all state inspectors. You must enter an official HQ Master Provisioning Key (e.g. from server configuration) or a 16-character invitation token issued by the Central Directorate.
                          </p>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C]">
                            <KeyRound size={13} className="text-[#8C6B28] mr-2 shrink-0" />
                            <input
                              id="req-controller-key"
                              type="text"
                              value={reqControllerKey}
                              onChange={(e) => setReqControllerKey(e.target.value.toUpperCase())}
                              placeholder="e.g. CTRL-HQ-8821-XN or LM-HQ-SEC-2026-ALPHA"
                              required
                              className="w-full font-mono text-xs text-[#172033] uppercase outline-none placeholder:text-[#93A1B5]"
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8C6B28]">
                            <span>Pre-cleared demo warrant: <code className="font-mono font-bold bg-[#F5EED8] px-1 py-0.5 rounded">CTRL-HQ-8821-XN</code></span>
                            <button
                              type="button"
                              onClick={() => setReqControllerKey('CTRL-HQ-8821-XN')}
                              className="underline font-semibold hover:text-[#523F15]"
                            >
                              Apply Code
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Username, Service Badge, and Password */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="req-username"
                            className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                          >
                            Proposed User ID <span className="text-rose-600">*</span>
                          </label>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C]">
                            <span className="text-xs font-mono text-[#8B98AD] mr-1">@</span>
                            <input
                              id="req-username"
                              type="text"
                              value={reqUsername}
                              onChange={(e) => {
                                setHasEditedUsername(true);
                                setReqUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''));
                              }}
                              placeholder="username"
                              required
                              className="w-full text-xs font-mono text-[#172033] outline-none placeholder:text-[#93A1B5]"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="req-badge"
                              className="block text-[11px] font-semibold text-[#5B6472]"
                            >
                              Service Badge ID
                            </label>
                            <button
                              type="button"
                              onClick={handleRegenerateBadge}
                              className="text-[9px] text-[#9C7A3C] hover:underline"
                            >
                              Generate
                            </button>
                          </div>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5">
                            <BadgeCheck size={13} className="text-[#2E6B4E] mr-1.5 shrink-0" />
                            <input
                              id="req-badge"
                              type="text"
                              value={reqBadge}
                              onChange={(e) => setReqBadge(e.target.value)}
                              className="w-full font-mono text-xs text-[#172033] outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="req-password"
                            className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                          >
                            Account Password <span className="text-rose-600">*</span>
                          </label>
                          <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C]">
                            <Lock size={13} className="text-[#5B6472] mr-1.5 shrink-0" />
                            <input
                              id="req-password"
                              type={showReqPassword ? 'text' : 'password'}
                              value={reqPassword}
                              onChange={(e) => setReqPassword(e.target.value)}
                              placeholder="Set password"
                              required
                              minLength={4}
                              className="w-full text-xs text-[#172033] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowReqPassword(!showReqPassword)}
                              className="text-[#8B98AD] hover:text-[#172033] ml-1"
                            >
                              {showReqPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Official Posting Order / Justification */}
                      <div>
                        <label
                          htmlFor="req-reason"
                          className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                        >
                          Official Justification / Posting Order Reference
                        </label>
                        <textarea
                          id="req-reason"
                          rows={2}
                          value={reqReason}
                          onChange={(e) => setReqReason(e.target.value)}
                          placeholder="e.g. Assigned to Zone 3 rapid market surveillance squad under Order No. 88/2026."
                          className="w-full rounded-xs border border-[#D7DBDD] bg-white p-2 text-xs text-[#172033] outline-none focus:border-[#9C7A3C]"
                        />
                      </div>

                      {/* Statutory Declaration */}
                      <label className="flex items-start gap-2 pt-0.5 text-[11px] text-[#5B6472] cursor-pointer">
                        <input
                          id="req-affirm"
                          type="checkbox"
                          checked={reqAffirm}
                          onChange={(e) => setReqAffirm(e.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 rounded-xs accent-[#172033]"
                        />
                        <span>
                          I affirm that I am an appointed government officer authorized under Section 15 of the Legal Metrology Act, 2009.
                        </span>
                      </label>

                      {/* Submit Clearance Request */}
                      <button
                        id="submit-request-btn"
                        type="submit"
                        disabled={busy || !reqName.trim() || !reqPassword}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xs bg-[#172033] py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#26334D] transition-colors disabled:opacity-50"
                      >
                        <ShieldCheck size={14} />
                        <span>{busy ? 'Submitting to Zonal Controller…' : 'Submit Access Request for Controller Verification'}</span>
                      </button>
                    </form>
                  </div>
                ) : (
                  /* Clearance Request Acknowledgment Receipt */
                  <div id="clearance-receipt-card" className="space-y-4 rounded-xs border border-[#C5B382] bg-[#FFFDF8] p-5 shadow-xs">
                    <div className="flex items-center gap-2 text-[#8C6B28]">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9C7A3C] text-white">
                        <CheckCircle2 size={16} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#172033]">Access Clearance Request Queued</h4>
                        <p className="text-[11px] text-[#6B5525]">National Legal Metrology Enforcement Registry</p>
                      </div>
                    </div>

                    <div className="rounded-xs border border-[#E5DCC4] bg-white p-3.5 space-y-2 text-xs">
                      <div className="flex justify-between items-center pb-2 border-b border-[#E5E8E5]">
                        <span className="text-[#5B6472]">Reference Number:</span>
                        <span className="font-mono font-bold text-[#172033]">{submittedReceipt.reference_number}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#5B6472]">Applicant Name:</span>
                        <span className="font-semibold text-[#172033]">{submittedReceipt.name}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#5B6472]">Service Badge:</span>
                        <span className="font-mono">{submittedReceipt.badge_number}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#5B6472]">Jurisdiction:</span>
                        <span>{submittedReceipt.zone}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-[#E5E8E5]">
                        <span className="text-[#5B6472]">Current Clearance Status:</span>
                        <span className="inline-flex items-center gap-1 rounded-xs bg-[#FFF3D6] px-2 py-0.5 text-[11px] font-bold text-[#8C6B28] border border-[#ECD189]">
                          <Clock size={11} />
                          Pending Controller Verification
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#5B6472] leading-relaxed">
                      Your credentials have been securely stored. You will be able to log in once your application is verified by the Zonal Controller in the Controller Console.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStatusQuery(submittedReceipt.reference_number);
                          setMode('check_status');
                        }}
                        className="flex-1 rounded-xs border border-[#D7DBDD] bg-white py-2 text-xs font-semibold text-[#172033] hover:bg-[#F2F4F3]"
                      >
                        Track Status
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginUsername(submittedReceipt.username);
                          setMode('signin');
                        }}
                        className="flex-1 rounded-xs bg-[#172033] py-2 text-xs font-semibold text-white hover:bg-[#26334D]"
                      >
                        Return to Sign In
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ---------------- MODE 3: TRACK APPLICATION STATUS ---------------- */}
            {mode === 'check_status' && (
              <div>
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-[#172033] tracking-tight">
                    Track Officer Clearance Application
                  </h3>
                  <p className="text-[11px] text-[#5B6472]">
                    Enter your Reference Number (e.g. <code>REQ-LM-2026-8812</code>), badge ID, or username to inspect verification clearance.
                  </p>
                </div>

                <form onSubmit={handleTrackStatusSubmit} className="mb-4">
                  <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-2.5 py-1.5 focus-within:border-[#9C7A3C]">
                    <Search size={14} className="text-[#5B6472] mr-2 shrink-0" />
                    <input
                      type="text"
                      value={statusQuery}
                      onChange={(e) => setStatusQuery(e.target.value)}
                      placeholder="e.g. REQ-LM-2026-8812 or priya"
                      required
                      className="w-full text-xs text-[#172033] outline-none placeholder:text-[#93A1B5]"
                    />
                    <button
                      type="submit"
                      disabled={statusLoading || !statusQuery.trim()}
                      className="rounded-xs bg-[#172033] px-3 py-1 text-xs font-semibold text-white hover:bg-[#26334D] transition-colors disabled:opacity-50"
                    >
                      {statusLoading ? 'Searching…' : 'Check Status'}
                    </button>
                  </div>
                </form>

                {statusError && (
                  <div className="mb-4 flex items-start gap-2 rounded-xs border border-[#F0DAD6] bg-[#FDF3F2] p-2.5 text-xs text-[#A6342A]">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{statusError}</span>
                  </div>
                )}

                {statusResult && (
                  <div className="rounded-xs border border-[#D7DBDD] bg-[#F7F8F6] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-[#172033]">{statusResult.name}</h4>
                        <p className="text-[11px] text-[#5B6472]">{statusResult.designation}</p>
                      </div>

                      {/* Status Pill */}
                      {statusResult.status === 'pending_verification' && (
                        <span className="inline-flex items-center gap-1 rounded-xs bg-[#FFF3D6] px-2 py-0.5 text-xs font-bold text-[#8C6B28] border border-[#ECD189]">
                          <Clock size={12} />
                          Pending Verification
                        </span>
                      )}
                      {statusResult.status === 'active' && (
                        <span className="inline-flex items-center gap-1 rounded-xs bg-[#EAF7EE] px-2 py-0.5 text-xs font-bold text-[#2E6B4E] border border-[#BCE6C8]">
                          <CheckCircle2 size={12} />
                          Cleared / Active
                        </span>
                      )}
                      {statusResult.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 rounded-xs bg-[#FDF0EE] px-2 py-0.5 text-xs font-bold text-[#A6342A] border border-[#F6CBC7]">
                          <UserX size={12} />
                          Access Denied
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs border-t border-[#E5E8E5] pt-2 text-[#5B6472]">
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-[#7A8699]">Ref Number</span>
                        <span className="font-mono text-[#172033]">{statusResult.reference_number}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-[#7A8699]">Service Badge</span>
                        <span className="font-mono text-[#172033]">{statusResult.badge_number}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-[#7A8699]">Jurisdiction</span>
                        <span className="text-[#172033]">{statusResult.zone}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-[#7A8699]">Submitted</span>
                        <span className="text-[#172033]">{statusResult.requested_at}</span>
                      </div>
                    </div>

                    {statusResult.reviewed_by && (
                      <div className="rounded-xs bg-white p-2.5 text-xs border border-[#E5E8E5]">
                        <span className="font-semibold text-[#172033]">Controller Review Record: </span>
                        <span>{statusResult.reviewed_by} on {statusResult.reviewed_at}</span>
                        {statusResult.rejection_reason && (
                          <p className="mt-1 text-[#A6342A] font-medium">
                            Statutory Reason: {statusResult.rejection_reason}
                          </p>
                        )}
                        {statusResult.reviewer_notes && (
                          <p className="mt-1 text-[#2E6B4E] font-medium">
                            Notes: {statusResult.reviewer_notes}
                          </p>
                        )}
                      </div>
                    )}

                    {statusResult.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginUsername(statusResult.username);
                          setMode('signin');
                        }}
                        className="w-full flex items-center justify-center gap-1 rounded-xs bg-[#2E6B4E] py-2 text-xs font-semibold text-white hover:bg-[#24573F] transition-colors"
                      >
                        <span>Credentials Cleared · Proceed to Sign In</span>
                        <ChevronRight size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Departmental Footer */}
          <div className="mt-6 border-t border-[#E5E8E5] pt-3 text-center text-[10px] text-[#7A8699]">
            Department of Legal Metrology · Ministry of Consumer Affairs, Food & Public Distribution
            <br />
            Government of India · Krishi Bhawan, New Delhi - 110001
          </div>
        </div>
      </div>
    </div>
  );
};
