import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Lock,
  User,
  Mail,
  Building2,
  Scale,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles
} from 'lucide-react';
import { User as UserType } from '../types';

interface SystemBootstrapWizardProps {
  onBootstrapSuccess: (user: UserType, token: string) => void;
}

const DEFAULT_KEY_HINT = 'LM-HQ-SEC-2026-ALPHA';

export const SystemBootstrapWizard: React.FC<SystemBootstrapWizardProps> = ({
  onBootstrapSuccess
}) => {
  const [masterKey, setMasterKey] = useState(DEFAULT_KEY_HINT);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [badgeNumber, setBadgeNumber] = useState('LM-HQ-0001');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [designation, setDesignation] = useState('Controller of Legal Metrology (Chief Enforcement Authority)');
  const [zone, setZone] = useState('HQ Central Directorate (New Delhi)');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!username || username === 'controller_hq') {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 14);
      if (generated) {
        setUsername(generated);
        setEmail(`${generated}@nic.in`);
      }
    }
  };

  const handleFillDemoKey = () => {
    setMasterKey(DEFAULT_KEY_HINT);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!masterKey.trim()) {
      setError('Secret Server Master Provisioning Key (CONTROLLER_MASTER_KEY) is required.');
      return;
    }

    if (!name.trim()) {
      setError('Controller legal name is required.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Please choose a secure password with at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setBusy(true);

    try {
      const res = await fetch('/api/system/bootstrap-controller', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          master_key: masterKey.replace(/^["']|["']$/g, '').trim(),
          name: name.trim(),
          username: (username.trim() || 'controller_hq').toLowerCase(),
          password,
          badge_number: badgeNumber.trim(),
          email: email.trim(),
          designation,
          zone
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Statutory Bootstrap failed.');
      }

      onBootstrapSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || 'Error executing statutory system bootstrap.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F141F] flex items-center justify-center p-4 selection:bg-[#9C7A3C] selection:text-white">
      <div className="w-full max-w-2xl bg-white rounded-xs shadow-2xl border border-[#D7DBDD] overflow-hidden">
        {/* Header Ribbon */}
        <div className="bg-[#172033] px-6 py-5 text-white border-b-2 border-[#9C7A3C]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xs bg-[#9C7A3C] p-2 text-white shadow-sm">
                <Scale size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#ECD189] bg-[#9C7A3C]/30 px-2 py-0.5 rounded-xs border border-[#9C7A3C]/50">
                    Statutory System Bootstrap
                  </span>
                  <span className="text-[10px] text-[#A6B2C4] font-mono">Approach 1 Implementation</span>
                </div>
                <h1 className="text-base font-bold text-white mt-1">
                  Legal Metrology Packaged Commodities Portal
                </h1>
                <p className="text-xs text-[#CBD5E1]">
                  One-Time Root Controller Provisioning & System Lockdown
                </p>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end text-right text-[11px] text-[#A6B2C4]">
              <span className="font-semibold text-white">Govt. of India</span>
              <span>Ministry of Consumer Affairs</span>
            </div>
          </div>
        </div>

        {/* Informational Banner */}
        <div className="bg-[#FFFDF8] border-b border-[#ECD189] p-4 text-xs text-[#8C6B28]">
          <div className="flex items-start gap-2.5">
            <ShieldAlert size={18} className="text-[#9C7A3C] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-[#172033]">
                Zero Pre-Seeded Accounts: System Uninitialized
              </p>
              <p className="text-[11px] text-[#6E5523] leading-relaxed">
                To prevent unauthorized administrative takeover, this application starts completely blank without default credentials (<code className="bg-[#F5EED8] px-1 py-0.2 rounded font-mono font-bold">admin/admin123</code> is permanently eliminated).
                As the authorized deployer, you must provision the <strong>sole Chief Controller of Legal Metrology</strong> using the confidential server environment master key. Once completed, this setup wizard permanently self-destructs.
              </p>
            </div>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-6 mt-4 rounded-xs border border-[#F5CAC7] bg-[#FDF3F2] p-3 text-xs text-[#A6342A] flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Step 1: Server Master Key */}
          <div className="rounded-xs border border-[#ECD189] bg-[#FFFBF0] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="bootstrap-master-key"
                className="text-xs font-bold text-[#172033] flex items-center gap-1.5"
              >
                <KeyRound size={14} className="text-[#9C7A3C]" />
                <span>1. Server Master Provisioning Key (CONTROLLER_MASTER_KEY)</span>
                <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={handleFillDemoKey}
                className="text-[10px] font-semibold text-[#9C7A3C] hover:text-[#7D6026] flex items-center gap-1 hover:underline"
              >
                <Sparkles size={11} />
                <span>Auto-fill from .env.example</span>
              </button>
            </div>
            <p className="text-[11px] text-[#6E5523]">
              Private server secret configured in <code className="bg-[#F5EED8] px-1 py-0.5 rounded font-mono">/.env.example</code>. Only the infrastructure owner knows this value.
            </p>
            <input
              id="bootstrap-master-key"
              type="text"
              value={masterKey}
              onChange={(e) => setMasterKey(e.target.value)}
              placeholder="e.g. LM-HQ-SEC-2026-ALPHA"
              required
              className="w-full rounded-xs border border-[#D7DBDD] bg-white px-3 py-2 text-xs font-mono tracking-wider text-[#172033] outline-none focus:border-[#9C7A3C]"
            />
          </div>

          {/* Step 2: Root Controller Profile */}
          <div className="space-y-3 pt-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6472] flex items-center gap-1.5">
              <User size={13} />
              <span>2. Chief Controller Official Credentials</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="controller-name"
                  className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                >
                  Full Legal Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="controller-name"
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Dr. Rajeshwari Sen, IRS"
                  required
                  className="w-full rounded-xs border border-[#D7DBDD] px-3 py-2 text-xs text-[#172033] outline-none focus:border-[#9C7A3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="controller-username"
                  className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                >
                  Desired Controller Officer ID / Login Username <span className="text-rose-600">*</span>
                </label>
                <input
                  id="controller-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. controller_hq"
                  required
                  className="w-full rounded-xs border border-[#D7DBDD] px-3 py-2 text-xs font-mono text-[#172033] outline-none focus:border-[#9C7A3C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="controller-email"
                  className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                >
                  Official Departmental Email (.gov.in / .nic.in)
                </label>
                <input
                  id="controller-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. controller@nic.in"
                  className="w-full rounded-xs border border-[#D7DBDD] px-3 py-2 text-xs font-mono text-[#172033] outline-none focus:border-[#9C7A3C]"
                />
              </div>

              <div>
                <label
                  htmlFor="controller-badge"
                  className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                >
                  Statutory Warrant / Badge ID
                </label>
                <input
                  id="controller-badge"
                  type="text"
                  value={badgeNumber}
                  onChange={(e) => setBadgeNumber(e.target.value)}
                  placeholder="LM-HQ-0001"
                  className="w-full rounded-xs border border-[#D7DBDD] px-3 py-2 text-xs font-mono text-[#172033] outline-none focus:border-[#9C7A3C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="controller-password"
                  className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                >
                  Root Controller Password <span className="text-rose-600">*</span>
                </label>
                <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-3 py-2 focus-within:border-[#9C7A3C]">
                  <Lock size={13} className="text-[#8B98AD] mr-2 shrink-0" />
                  <input
                    id="controller-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    required
                    className="w-full text-xs text-[#172033] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[#8B98AD] hover:text-[#172033]"
                  >
                    {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="controller-confirm-password"
                  className="block text-[11px] font-semibold text-[#5B6472] mb-1"
                >
                  Confirm Password <span className="text-rose-600">*</span>
                </label>
                <div className="flex items-center rounded-xs border border-[#D7DBDD] bg-white px-3 py-2 focus-within:border-[#9C7A3C]">
                  <Lock size={13} className="text-[#8B98AD] mr-2 shrink-0" />
                  <input
                    id="controller-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    required
                    className="w-full text-xs text-[#172033] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Legal Acknowledgement */}
          <div className="pt-2">
            <div className="rounded-xs bg-[#F7F8F6] border border-[#E5E8E5] p-3 text-[11px] text-[#5B6472]">
              <div className="flex items-start gap-2">
                <CheckCircle2 size={15} className="text-[#2E6B4E] shrink-0 mt-0.5" />
                <p>
                  <strong>Statutory Declaration under Sections 13–15:</strong> By provisioning this root controller, you assume legal responsibility for packaged commodities compliance enforcement, officer credential approvals, and appellate reviews under the Legal Metrology Act, 2009.
                </p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            id="bootstrap-submit-btn"
            type="submit"
            disabled={busy || !masterKey || !name || !password}
            className="w-full rounded-xs bg-[#172033] py-3 text-xs font-bold text-white shadow-sm hover:bg-[#26334D] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {busy ? (
              <span>Provisioning Root Controller & Locking Setup…</span>
            ) : (
              <>
                <ShieldCheck size={16} className="text-[#ECD189]" />
                <span>Initialize System & Authorize Chief Controller</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
