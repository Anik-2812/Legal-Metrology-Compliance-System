import React, { useState, useEffect } from 'react';
import {
  Globe,
  Upload,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Building2,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Scale,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  Info,
  Printer,
  Copy,
  Check,
  AlertCircle
} from 'lucide-react';
import { StatusPill, KpiCard, ErrorBanner, Loading } from './common/CommonUI';
import { EcommerceListingAudit, EcommercePlatform } from '../types';

interface EcommerceAuditTabProps {
  onOpenReport?: (inspectionId: number) => void;
}

const PLATFORMS: EcommercePlatform[] = [
  'Amazon India',
  'Flipkart',
  'Blinkit',
  'Zepto',
  'Instamart',
  'BigBasket',
  'Other Marketplace'
];

export const EcommerceAuditTab: React.FC<EcommerceAuditTabProps> = () => {
  const [audits, setAudits] = useState<EcommerceListingAudit[]>([]);
  const [selectedAudit, setSelectedAudit] = useState<EcommerceListingAudit | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Form states
  const [platform, setPlatform] = useState<EcommercePlatform>('Amazon India');
  const [productTitle, setProductTitle] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [asinOrSku, setAsinOrSku] = useState('');
  const [listingText, setListingText] = useState('');
  const [uploadedScreenshots, setUploadedScreenshots] = useState<{ file: File; preview: string }[]>([]);

  // Fetch past audits on mount
  useEffect(() => {
    fetchAudits();
  }, []);

  const fetchAudits = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ecommerce/audits');
      if (res.ok) {
        const data = await res.json();
        setAudits(data);
        if (data.length > 0 && !selectedAudit) {
          setSelectedAudit(data[0]);
        }
      }
    } catch (e) {
      console.error('Failed to load e-commerce audits', e);
    } finally {
      setLoading(false);
    }
  };

  // 1-Click Presets for standard inspection cases
  const applyPreset = (presetIndex: number) => {
    if (audits[presetIndex]) {
      setSelectedAudit(audits[presetIndex]);
      setPlatform(audits[presetIndex].platform);
      setProductTitle(audits[presetIndex].product_title);
      setProductUrl(audits[presetIndex].product_url || '');
      setSellerName(audits[presetIndex].seller_name || '');
      setAsinOrSku(audits[presetIndex].asin_or_sku || '');
    }
  };

  const handleScreenshotUpload = (files: FileList | null) => {
    if (!files) return;
    const newItems = Array.from(files).map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    setUploadedScreenshots(prev => [...prev, ...newItems]);
    setError(null);
  };

  const removeScreenshot = (idx: number) => {
    setUploadedScreenshots(prev => prev.filter((_, i) => i !== idx));
  };

  // Convert files to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  };

  // Run Rule 6(10) audit
  const handleVerify = async () => {
    if (!productTitle && uploadedScreenshots.length === 0 && !listingText) {
      setError('Please provide either a Product Title, Listing Screenshot, or paste the Technical Specifications text.');
      return;
    }

    setVerifying(true);
    setError(null);

    try {
      const base64Images = await Promise.all(
        uploadedScreenshots.map(s => fileToBase64(s.file))
      );

      const res = await fetch('/api/ecommerce/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          product_title: productTitle,
          product_url: productUrl,
          seller_name: sellerName,
          asin_or_sku: asinOrSku,
          listing_text: listingText,
          images: base64Images
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to verify e-commerce listing');
      }

      const data = await res.json();
      if (data.audit) {
        setAudits(prev => [data.audit, ...prev]);
        setSelectedAudit(data.audit);
      }
    } catch (err: any) {
      setError(err.message || 'Error processing e-commerce verification');
    } finally {
      setVerifying(false);
    }
  };

  const toggleNoticeIssued = async (auditId: string) => {
    try {
      const res = await fetch(`/api/ecommerce/audits/${auditId}/toggle-notice`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setAudits(prev => prev.map(a => a.id === auditId ? { ...a, notice_issued: data.notice_issued } : a));
        if (selectedAudit && selectedAudit.id === auditId) {
          setSelectedAudit({ ...selectedAudit, notice_issued: data.notice_issued });
        }
      }
    } catch (e) {
      console.error('Failed to toggle notice', e);
    }
  };

  const copyNoticeText = (audit: EcommerceListingAudit) => {
    const text = `
FORM 1: STATUTORY SHOW CAUSE NOTICE
(Under Rule 6(10) of the Legal Metrology (Packaged Commodities) Rules, 2011 & Section 18/36(1) of Legal Metrology Act, 2009)

TO:
1. Registered Seller: ${audit.seller_name || 'Third-Party Merchant'}
   Address: ${audit.seller_address || 'As registered on marketplace seller profile'}
2. E-Commerce Marketplace Entity: ${audit.marketplace_entity}
   Nodal Grievance Officer, Digital Commerce Platform

SUBJECT: NOTICE OF CONTRAVENTION OF RULE 6(10) REGARDING MANDATORY DIGITAL DECLARATIONS ON E-COMMERCE NETWORK

1. Commodity Details:
   - Product Title: ${audit.product_title}
   - ASIN / SKU: ${audit.asin_or_sku || 'N/A'}
   - Platform: ${audit.platform}
   - URL: ${audit.product_url || 'Captured in digital audit file'}
   - Audit Reference: ${audit.id} | Date: ${audit.date_audited}

2. STATUTORY DEFECTS IDENTIFIED:
${audit.violations.map((v, i) => `   (${i + 1}) ${v.rule_clause}: ${v.description}`).join('\n')}

3. LEGAL BASIS & DUAL LIABILITY:
   Under Rule 6(10) of the Legal Metrology (Packaged Commodities) Rules, 2011, every e-commerce entity and marketplace seller is statutorily bound to display mandatory declarations on digital networks prior to sale.
   ${audit.interim_liability.legal_basis}

4. DIRECTION:
   You are hereby directed to SHOW CAUSE within 15 (fifteen) days from receipt of this notice why penal compounding action under Section 36(1) should not be initiated against you, or why the non-compliant digital listing should not be deactivated.

ISSUED BY:
${audit.auditing_officer}
Legal Metrology Enforcement Division
Government of India
    `.trim();

    navigator.clipboard.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Legal Context Banner */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#EEF1F0] px-2 py-0.5 text-xs font-bold text-[#172033] uppercase">
              <Globe size={14} className="text-[#2E6B4E]" />
              Rule 6(10) Digital Enforcement
            </span>
            <span className="text-xs text-[#5B6472]">Legal Metrology (Packaged Commodities) Rules, 2011</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#172033] tracking-tight">
            E-Commerce & Digital Marketplace Verification
          </h2>
          <p className="mt-1 text-xs text-[#5B6472] max-w-2xl">
            Under <strong>Rule 6(10)</strong>, all mandatory package declarations must be visible on the digital product page <em>prior to purchase</em>. Note: Month & Year of packing is <strong>statutorily exempt</strong> on digital listings. Country of Origin, complete manufacturer postal address, and Unit Sale Price (USP) remain strictly mandatory.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xs bg-[#FAF8F5] border border-[#E5D7B7] px-3 py-1.5 text-xs text-[#5C4D2E] font-medium">
            <Scale size={13} className="text-[#9C7A3C]" />
            <span>Dual Liability: Seller + Platform Intermediary</span>
          </span>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Preset Enforcement Dockets */}
      <div className="border border-[#D7DBDD] bg-white p-4 rounded-xs shadow-xs">
        <div className="flex items-center justify-between pb-2 border-b border-[#EEF1F0]">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#9C7A3C]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
              1-Click Inspection Benchmarks (Standard Marketplace Infringements)
            </h3>
          </div>
          <span className="text-[11px] text-[#7A8699]">Select to load calibrated test cases</span>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
          {audits.slice(0, 3).map((audit, idx) => (
            <button
              key={audit.id}
              onClick={() => setSelectedAudit(audit)}
              className={`text-left rounded-sm border p-3 transition-all ${
                selectedAudit?.id === audit.id
                  ? 'border-[#9C7A3C] bg-[#FAF8F5] ring-1 ring-[#9C7A3C]/40 shadow-xs'
                  : 'border-[#E2E6E8] bg-white hover:border-[#C5CBD0] hover:bg-[#F9FAFA]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-xs bg-[#172033] px-1.5 py-0.2 text-[10px] font-bold text-white uppercase">
                  {audit.platform}
                </span>
                <StatusPill status={audit.status} />
              </div>
              <p className="mt-2 text-xs font-bold text-[#172033] line-clamp-1">{audit.product_title}</p>
              <p className="mt-1 text-[11px] text-[#5B6472] line-clamp-2">
                {audit.violations.length > 0
                  ? `Flagged: ${audit.violations.map(v => v.rule_clause).join(', ')}`
                  : 'Fully compliant digital listing'}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Audit Workspace: Input & Analysis Form (Left) vs Results & Notice (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Verification Form (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF1F0]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                Digital Listing Inspection Form
              </h3>
              <span className="text-[10px] text-[#7A8699]">Rule 6(10) Check</span>
            </div>

            {/* Platform Selector */}
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                E-Commerce Platform / Marketplace
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {PLATFORMS.slice(0, 6).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`rounded-xs border py-1 px-2 text-[11px] font-semibold transition-all ${
                      platform === p
                        ? 'border-[#172033] bg-[#172033] text-white'
                        : 'border-[#D7DBDD] bg-white text-[#5B6472] hover:bg-[#EEF1F0]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Title */}
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">
                Product Title on Listing
              </label>
              <input
                type="text"
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder="e.g. Wireless Earbuds with Mic or Basmati Rice 5kg"
                className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
              />
            </div>

            {/* URL & ASIN */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">
                  Product URL (optional)
                </label>
                <input
                  type="text"
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">
                  ASIN / SKU / FSIN
                </label>
                <input
                  type="text"
                  value={asinOrSku}
                  onChange={(e) => setAsinOrSku(e.target.value)}
                  placeholder="e.g. B0B5N8T1Y9"
                  className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
                />
              </div>
            </div>

            {/* Seller Name */}
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">
                Registered Merchant / Seller Name
              </label>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="e.g. RetailHub Private Limited"
                className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
              />
            </div>

            {/* Screenshots Upload (PDP images or spec tables) */}
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">
                Attach Listing Screenshots (PDP, Specs Table, Infographics)
              </label>
              <label className="flex flex-col items-center justify-center rounded-xs border-2 border-dashed border-[#C5CBD0] bg-[#FAFAFA] p-3 text-center cursor-pointer hover:border-[#9C7A3C] hover:bg-[#FAF8F5] transition-colors">
                <Upload size={18} className="text-[#7A8699]" />
                <span className="mt-1 text-xs font-semibold text-[#172033]">
                  Upload Listing Screenshots
                </span>
                <span className="text-[10px] text-[#7A8699]">
                  Select PDP screenshots or specification crop
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleScreenshotUpload(e.target.files)}
                />
              </label>

              {/* Uploaded Thumbnails */}
              {uploadedScreenshots.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {uploadedScreenshots.map((item, idx) => (
                    <div key={idx} className="relative h-14 w-14 rounded-xs border border-[#D7DBDD] overflow-hidden group">
                      <img src={item.preview} alt="screenshot" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeScreenshot(idx)}
                        className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Paste Listing Text / Technical Specs */}
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">
                Paste Technical Specifications / Listing Details (optional)
              </label>
              <textarea
                rows={3}
                value={listingText}
                onChange={(e) => setListingText(e.target.value)}
                placeholder="Paste product details table: Manufacturer, Packer, Country of Origin, Net Quantity, MRP, etc."
                className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleVerify}
              disabled={verifying}
              className="w-full flex items-center justify-center gap-2 rounded-sm bg-[#172033] py-2 text-xs font-bold text-white hover:bg-[#26334D] transition-colors disabled:opacity-50 shadow-xs"
            >
              {verifying ? (
                <>
                  <RefreshCw size={14} className="animate-spin text-[#9C7A3C]" />
                  <span>Auditing Digital Listing under Rule 6(10)...</span>
                </>
              ) : (
                <>
                  <Play size={14} fill="currentColor" />
                  <span>Audit Listing under Rule 6(10)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Audit Results, Rule 6(10) Breakdown & Form 1 Notice (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedAudit ? (
            <div className="space-y-4">
              {/* Active Audit Header */}
              <div className="border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#EEF1F0]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-xs bg-[#172033] px-2 py-0.5 text-[10px] font-mono font-bold text-white uppercase">
                        {selectedAudit.id}
                      </span>
                      <span className="rounded-xs bg-[#EEF1F0] px-2 py-0.5 text-[10px] font-bold text-[#172033]">
                        {selectedAudit.platform}
                      </span>
                      <span className="text-[11px] text-[#7A8699]">{selectedAudit.date_audited}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[#172033]">
                      {selectedAudit.product_title}
                    </h3>
                    <p className="text-xs text-[#5B6472]">
                      Seller: <strong>{selectedAudit.seller_name}</strong> · Marketplace Entity: <strong>{selectedAudit.marketplace_entity}</strong>
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-end gap-1.5">
                    <StatusPill status={selectedAudit.status} />
                    <span className="text-[11px] font-medium text-[#5B6472]">
                      {selectedAudit.violations.length} {selectedAudit.violations.length === 1 ? 'infringement' : 'infringements'}
                    </span>
                  </div>
                </div>

                {/* Dual Liability Notice Box */}
                <div className="mt-4 rounded-xs border border-[#E5D7B7] bg-[#FAF8F5] p-3.5 space-y-1.5 text-xs text-[#5C4D2E]">
                  <div className="flex items-center gap-2 font-bold text-[#172033]">
                    <Scale size={14} className="text-[#9C7A3C]" />
                    <span>Statutory Dual Liability Assessment</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {selectedAudit.interim_liability.legal_basis}
                  </p>
                  <div className="pt-1 flex items-center gap-4 text-[11px] font-semibold">
                    <span className={selectedAudit.interim_liability.seller_liable ? 'text-[#A6342A]' : 'text-[#2E6B4E]'}>
                      • Seller Liable: {selectedAudit.interim_liability.seller_liable ? 'YES (Sec 36(1))' : 'NO'}
                    </span>
                    <span className={selectedAudit.interim_liability.marketplace_liable ? 'text-[#A6342A]' : 'text-[#2E6B4E]'}>
                      • Marketplace Liable: {selectedAudit.interim_liability.marketplace_liable ? 'YES (Rule 6(10) Intermediary)' : 'NO'}
                    </span>
                  </div>
                </div>

                {/* Image vs. Specification Discrepancy Alert */}
                {selectedAudit.image_vs_spec_discrepancy?.found && (
                  <div className="mt-3 rounded-xs border border-[#F0DAD6] bg-[#FAF5F4] p-3 text-xs text-[#A6342A] flex items-start gap-2">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Image vs. Specification Discrepancy Flagged:</span>
                      <p className="mt-0.5 text-[11px]">{selectedAudit.image_vs_spec_discrepancy.detail}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Rule 6(10) Digital Declarations Checklist */}
              <div className="border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#EEF1F0]">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                    Rule 6(10) Statutory Declarations Matrix
                  </h4>
                  <span className="text-[11px] text-[#7A8699]">Digital Display Verification</span>
                </div>

                <div className="space-y-2.5">
                  {selectedAudit.declarations.map((dec) => (
                    <div
                      key={dec.id}
                      className={`rounded-sm border p-3 text-xs transition-colors ${
                        dec.is_compliant
                          ? 'border-[#DCEEE3] bg-[#F7FAF8]'
                          : 'border-[#F4D9D6] bg-[#FCF7F6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          {dec.is_compliant ? (
                            <CheckCircle2 size={16} className="text-[#2E6B4E] shrink-0 mt-0.5" />
                          ) : (
                            <XCircle size={16} className="text-[#A6342A] shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#172033]">{dec.field_name}</span>
                              <span className="rounded-xs bg-[#172033]/10 px-1.5 py-0.2 text-[10px] font-mono font-bold text-[#172033]">
                                {dec.rule_clause}
                              </span>
                              {dec.location && (
                                <span className="text-[10px] text-[#7A8699]">
                                  Found in: {dec.location}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] font-mono text-[#3A4556]">
                              {dec.detected_value || 'Not Declared'}
                            </p>
                            {dec.note && (
                              <p className={`mt-1 text-[11px] ${dec.is_compliant ? 'text-[#2E6B4E]' : 'text-[#A6342A]'}`}>
                                {dec.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            dec.is_compliant
                              ? 'bg-[#E0F0E6] text-[#2E6B4E]'
                              : 'bg-[#FADBD8] text-[#A6342A]'
                          }`}
                        >
                          {dec.is_compliant ? 'Compliant' : 'Defect'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Form 1 Show Cause Notice (Dual Notice) */}
              {selectedAudit.violations.length > 0 && (
                <div className="border border-[#A6342A] bg-white p-5 rounded-xs shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[#F0DAD6]">
                    <div className="flex items-center gap-2 text-[#A6342A]">
                      <ShieldAlert size={16} />
                      <h4 className="text-xs font-bold uppercase tracking-wider">
                        Form 1 Show Cause Notice (Rule 6(10) Contravention)
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyNoticeText(selectedAudit)}
                        className="flex items-center gap-1 rounded-sm border border-[#D7DBDD] bg-white px-2.5 py-1 text-xs font-semibold text-[#172033] hover:bg-[#EEF1F0] transition-colors"
                      >
                        {copiedNotice ? <Check size={12} className="text-[#2E6B4E]" /> : <Copy size={12} />}
                        <span>{copiedNotice ? 'Copied' : 'Copy Notice'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleNoticeIssued(selectedAudit.id)}
                        className={`flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-semibold transition-colors ${
                          selectedAudit.notice_issued
                            ? 'bg-[#2E6B4E] text-white hover:bg-[#25573F]'
                            : 'bg-[#A6342A] text-white hover:bg-[#8F281F]'
                        }`}
                      >
                        <FileText size={12} />
                        <span>{selectedAudit.notice_issued ? 'Notice Dispatched ✓' : 'Issue Dual Notice'}</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#5B6472]">
                    Dual-addressed statutory notice issued to both <strong>{selectedAudit.seller_name}</strong> (merchant seller) and <strong>{selectedAudit.marketplace_entity}</strong> (platform intermediary) under Section 18/36(1) for failing to maintain statutory digital disclosures.
                  </p>

                  <div className="rounded-xs bg-[#FAFAFA] border border-[#E2E6E8] p-3 text-[11px] font-mono text-[#333] max-h-48 overflow-y-auto space-y-1">
                    <div className="font-bold text-[#172033]">OFFICE OF THE CONTROLLER OF LEGAL METROLOGY</div>
                    <div>SURVEILLANCE NOTICE REF: {selectedAudit.id}</div>
                    <div>MARKETPLACE: {selectedAudit.marketplace_entity} | SELLER: {selectedAudit.seller_name}</div>
                    <div className="pt-1 text-[#A6342A]">
                      VIOLATIONS CITED:
                      {selectedAudit.violations.map((v, i) => (
                        <div key={i}>• [{v.rule_clause}] {v.description}</div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-dashed border-[#C5CBD0] bg-white p-12 rounded-xs text-center space-y-3">
              <ShoppingBag size={32} className="mx-auto text-[#7A8699]" />
              <h4 className="text-sm font-bold text-[#172033]">Select or Audit an E-Commerce Listing</h4>
              <p className="text-xs text-[#5B6472] max-w-sm mx-auto">
                Select one of the 1-click benchmarks above or fill out the listing inspection form to verify Rule 6(10) digital compliance.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
