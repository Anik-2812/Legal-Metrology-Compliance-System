import React, { useState } from 'react';
import {
  Upload,
  X,
  Ruler,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Sparkles,
  Camera,
  Layers,
  ArrowRight,
  Eye,
  Info,
  Scale
} from 'lucide-react';
import { Ticks, StatusPill, ErrorBanner, Loading } from './common/CommonUI';
import { Inspection, DeclarationItem } from '../types';
import { getRequiredFontHeight } from '../data/rulesData';

interface ScanInspectTabProps {
  onScanComplete: (newInspection: Inspection) => void;
  onOpenReport: (inspectionId: number) => void;
  onSwitchToBatch?: () => void;
}

const PRESET_CASES = [
  {
    id: 7,
    name: "Volini Pain Relief Gel 12g (User Item)",
    issue: "Full 4-panel scan: All declarations on flaps & sides · Missing USP under Rule 6(11)",
    category: "Pharmaceutical / OTC",
    pdp: 28,
    width: "11.5",
    height: "2.4"
  },
  {
    id: 1,
    name: "Amrit Sunflower Oil 1L",
    issue: "Violation: Missing 'incl. of all taxes' & Font Size 1.2mm",
    category: "Edible oil",
    pdp: 420,
    width: "15",
    height: "28"
  },
  {
    id: 2,
    name: "Shakti Basmati Rice 5kg",
    issue: "100% Compliant: Full declarations, 5.1mm font & USP",
    category: "Food grain",
    pdp: 850,
    width: "25",
    height: "34"
  },
  {
    id: 3,
    name: "Tokyo Ramen Noodles 120g",
    issue: "Violation: Missing Country of Origin & Importer info",
    category: "Imported packaged food",
    pdp: 180,
    width: "12",
    height: "15"
  },
  {
    id: 4,
    name: "Farmfresh Wheat Atta 10kg",
    issue: "Violation: Missing Month/Year of Packing stamp",
    category: "Food grain",
    pdp: 1200,
    width: "30",
    height: "40"
  },
  {
    id: 5,
    name: "Nutriboost Protein 1kg",
    issue: "Violation: Consumer Care phone missing & absent USP",
    category: "Food supplement",
    pdp: 480,
    width: "16",
    height: "30"
  },
  {
    id: 6,
    name: "Clearskin Face Wash 100g",
    issue: "Pending: Low confidence scan routed for field review",
    category: "Cosmetics",
    pdp: 95,
    width: "8",
    height: "12"
  }
];

// Client-side image downscaling to ensure snappy, robust upload of high-res phone camera photos
const compressImageFile = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1400;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      const fallbackReader = new FileReader();
      fallbackReader.onload = () => resolve(fallbackReader.result as string);
      fallbackReader.readAsDataURL(file);
    };
    reader.readAsDataURL(file);
  });
};

export const ScanInspectTab: React.FC<ScanInspectTabProps> = ({
  onScanComplete,
  onOpenReport,
  onSwitchToBatch
}) => {
  const [images, setImages] = useState<{ file?: File; previewUrl: string }[]>([]);
  const [overrides, setOverrides] = useState({
    product_name: '',
    category: '',
    manufacturer: '',
    declared_net_quantity: '',
    pdp_width_cm: '15',
    pdp_height_cm: '20'
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Inspection | null>(null);

  // Field completion form state
  const [completion, setCompletion] = useState<Record<string, string>>({});
  const [mrpInclusive, setMrpInclusive] = useState(false);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [completionSaved, setCompletionSaved] = useState(false);

  // Calculate PDP area and required statutory font size
  const pdpArea = (parseFloat(overrides.pdp_width_cm) || 15) * (parseFloat(overrides.pdp_height_cm) || 20);
  const requiredFontMm = getRequiredFontHeight(pdpArea);

  const handleFilesAdded = (files: FileList | null) => {
    if (!files) return;
    const newItems = Array.from(files).map(file => ({
      file,
      previewUrl: URL.createObjectURL(file)
    }));
    setImages(prev => [...prev, ...newItems]);
    setResult(null);
    setCompletionSaved(false);
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const loadPreset = async (presetId: number) => {
    setBusy(true);
    setError(null);
    setResult(null);
    setCompletionSaved(false);

    const selectedPreset = PRESET_CASES.find(p => p.id === presetId);
    let targetPdp = pdpArea;
    if (selectedPreset) {
      setOverrides(prev => ({
        ...prev,
        pdp_width_cm: selectedPreset.width,
        pdp_height_cm: selectedPreset.height
      }));
      targetPdp = (parseFloat(selectedPreset.width) || 15) * (parseFloat(selectedPreset.height) || 20);
    }

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preset_id: presetId,
          pdp_area_cm2: targetPdp
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to load test preset');
      }

      const data: Inspection = await res.json();
      setResult(data);
      onScanComplete(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRunScan = async () => {
    if (images.length === 0) {
      setError('Please upload at least one photo (front, back, side, or end flap) or choose a test preset above.');
      return;
    }

    setBusy(true);
    setError(null);
    setResult(null);
    setCompletionSaved(false);

    try {
      // Convert and optimize images to high quality base64
      const base64List = await Promise.all(
        images.map(img => {
          if (!img.file) return Promise.resolve(img.previewUrl);
          return compressImageFile(img.file);
        })
      );

      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: base64List,
          product_name: overrides.product_name,
          category: overrides.category,
          manufacturer: overrides.manufacturer,
          declared_net_quantity: overrides.declared_net_quantity,
          pdp_area_cm2: pdpArea
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Label compliance inspection failed');
      }

      const data: Inspection = await res.json();
      setResult(data);
      onScanComplete(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCompletion = async () => {
    if (!result) return;
    setSavingCompletion(true);
    setError(null);

    try {
      const res = await fetch(`/api/inspections/${result.raw_id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...completion,
          mrp_inclusive_of_taxes: mrpInclusive
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save confirmed details');
      }

      const resData = await res.json();
      setResult(resData.inspection);
      setCompletionSaved(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingCompletion(false);
    }
  };

  return (
    <div className="space-y-5">
      {onSwitchToBatch && (
        <div className="flex items-center justify-between rounded-xs border border-[#9C7A3C]/30 bg-[#FAF8F5] px-4 py-2.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-xs bg-[#9C7A3C] text-white">
              <Layers size={15} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#172033]">
                Need to audit multiple retail commodities simultaneously?
              </p>
              <p className="text-[11px] text-[#5B6472]">
                Run automated batch surveillance drives across dozens of packaging photos with consolidated violation matrices and CSV export.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToBatch}
            className="flex items-center gap-1.5 rounded-sm bg-[#172033] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#26334D] transition-colors whitespace-nowrap"
          >
            <span>Open Batch Audit Mode</span>
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      {/* Left Column: Upload, Preset Selection & PDP Calculator */}
      <div className="space-y-4">
        {/* Quick Test Presets */}
        <div className="border border-[#D7DBDD] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#172033]">
              <Sparkles size={14} className="text-[#9C7A3C]" />
              Quick Test Presets (1-Click)
            </span>
            <span className="text-[10px] text-[#5B6472]">Real violation cases</span>
          </div>
          <p className="mt-1 text-[11px] text-[#5B6472]">
            Test statutory compliance detection with pre-configured Legal Metrology packaging samples:
          </p>

          <div className="mt-3 space-y-2">
            {PRESET_CASES.map((preset) => (
              <button
                key={preset.id}
                onClick={() => loadPreset(preset.id)}
                disabled={busy}
                className="flex w-full items-center justify-between rounded-xs border border-[#E1E4E2] bg-[#F9FAF9] p-2 text-left hover:border-[#9C7A3C] hover:bg-[#FDFBF7] transition-all text-xs"
              >
                <div>
                  <p className="font-semibold text-[#172033]">{preset.name}</p>
                  <p className="text-[10px] text-[#7A8699]">{preset.issue}</p>
                </div>
                <span className="shrink-0 text-[10px] font-semibold text-[#9C7A3C]">
                  Load Sample →
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Multi-Image Upload Box */}
        <div className="border border-dashed border-[#B9BEBB] bg-white p-5 text-center shadow-xs">
          <Upload className="mx-auto mb-2 text-[#9C7A3C]" size={28} />
          <label className="block cursor-pointer text-xs font-semibold text-[#172033]">
            Upload Packaging Photos
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesAdded(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          <p className="mt-1 text-[11px] text-[#5B6472]">
            JPG, PNG or WEBP · Attach front, back, sides, and top/bottom end flaps
          </p>
          <div className="mt-2 rounded-xs bg-[#F7F8F6] border border-[#E5E8E5] p-2 text-left text-[11px] text-[#5B6472]">
            <span className="font-semibold text-[#172033]">Carton / Tube Inspection Tip:</span> Packaging declarations are distributed across panels. Make sure to photograph the carton end flap (where embossed Batch No., Mfg. Date, and MRP are stamped).
          </div>

          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {images.map((img, i) => (
                <div key={i} className="relative group">
                  <img
                    src={img.previewUrl}
                    alt={`Packaging sample ${i + 1}`}
                    className="h-16 w-full rounded-xs border border-[#D7DBDD] object-cover"
                  />
                  <button
                    onClick={() => removeImage(i)}
                    className="absolute -right-1 -top-1 rounded-full bg-[#172033] p-0.5 text-white hover:bg-[#A6342A]"
                    title="Remove photo"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Principal Display Panel (PDP) & Font Calculator */}
        <div className="border border-[#D7DBDD] bg-white p-4 text-xs shadow-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#172033]">
              <Ruler size={14} className="text-[#5B6472]" />
              Schedule II · PDP Area & Font Height
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#9C7A3C]">
              Req: {requiredFontMm} mm min.
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#5B6472]">
            Rule 8 mandates minimum numeral height based on Principal Display Panel area:
          </p>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-[#5B6472]">PDP Width (cm)</label>
              <input
                type="number"
                value={overrides.pdp_width_cm}
                onChange={(e) => setOverrides(prev => ({ ...prev, pdp_width_cm: e.target.value }))}
                className="w-full border border-[#D7DBDD] px-2 py-1 text-xs outline-none focus:border-[#9C7A3C]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-[#5B6472]">PDP Height (cm)</label>
              <input
                type="number"
                value={overrides.pdp_height_cm}
                onChange={(e) => setOverrides(prev => ({ ...prev, pdp_height_cm: e.target.value }))}
                className="w-full border border-[#D7DBDD] px-2 py-1 text-xs outline-none focus:border-[#9C7A3C]"
              />
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-xs bg-[#F7F8F6] p-2 text-[11px] text-[#5B6472] border border-[#E5E8E5]">
            <span>Calculated PDP Area: <strong className="text-[#172033] font-mono">{pdpArea.toFixed(0)} cm²</strong></span>
            <span>Schedule II Slab: <strong className="text-[#172033]">{pdpArea <= 50 ? '≤ 50 cm²' : pdpArea <= 100 ? '50-100 cm²' : pdpArea <= 500 ? '100-500 cm²' : '500-1000 cm²'}</strong></span>
          </div>

          {/* Quick presets for common pack formats */}
          <div className="mt-2 space-y-1">
            <span className="text-[10px] font-medium text-[#5B6472]">Quick Pack Presets:</span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setOverrides(prev => ({ ...prev, pdp_width_cm: '11.5', pdp_height_cm: '2.4' }))}
                className="rounded-xs border border-[#D7DBDD] bg-[#FAFAFA] px-2 py-0.5 text-[10px] text-[#172033] hover:border-[#9C7A3C] hover:bg-[#FDFBF7] transition-colors"
              >
                Small Tube/Carton (28 cm² · req 1.0mm)
              </button>
              <button
                type="button"
                onClick={() => setOverrides(prev => ({ ...prev, pdp_width_cm: '8', pdp_height_cm: '12' }))}
                className="rounded-xs border border-[#D7DBDD] bg-[#FAFAFA] px-2 py-0.5 text-[10px] text-[#172033] hover:border-[#9C7A3C] hover:bg-[#FDFBF7] transition-colors"
              >
                Small Pouch (96 cm² · req 1.5mm)
              </button>
              <button
                type="button"
                onClick={() => setOverrides(prev => ({ ...prev, pdp_width_cm: '15', pdp_height_cm: '20' }))}
                className="rounded-xs border border-[#D7DBDD] bg-[#FAFAFA] px-2 py-0.5 text-[10px] text-[#172033] hover:border-[#9C7A3C] hover:bg-[#FDFBF7] transition-colors"
              >
                Box / FMCG (300 cm² · req 2.0mm)
              </button>
              <button
                type="button"
                onClick={() => setOverrides(prev => ({ ...prev, pdp_width_cm: '25', pdp_height_cm: '35' }))}
                className="rounded-xs border border-[#D7DBDD] bg-[#FAFAFA] px-2 py-0.5 text-[10px] text-[#172033] hover:border-[#9C7A3C] hover:bg-[#FDFBF7] transition-colors"
              >
                Bulk Bag (875 cm² · req 4.0mm)
              </button>
            </div>
          </div>
        </div>

        {/* Optional Overrides */}
        <div className="border border-[#D7DBDD] bg-white p-4 space-y-2.5 text-xs shadow-xs">
          <div>
            <p className="font-bold uppercase tracking-wider text-[#172033]">
              Officer Annotations (Optional)
            </p>
            <p className="text-[11px] text-[#5B6472]">
              Leave blank to allow Vision AI / OCR to automatically detect text.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-medium text-[#5B6472]">Product Name / Commodity</label>
            <input
              placeholder="Auto-detected if blank"
              value={overrides.product_name}
              onChange={(e) => setOverrides(prev => ({ ...prev, product_name: e.target.value }))}
              className="w-full border border-[#D7DBDD] px-2.5 py-1 text-xs outline-none focus:border-[#9C7A3C]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-medium text-[#5B6472]">Commodity Category</label>
            <input
              placeholder="e.g. Edible oil, Food grain, Cosmetic"
              value={overrides.category}
              onChange={(e) => setOverrides(prev => ({ ...prev, category: e.target.value }))}
              className="w-full border border-[#D7DBDD] px-2.5 py-1 text-xs outline-none focus:border-[#9C7A3C]"
            />
          </div>

          <button
            onClick={handleRunScan}
            disabled={busy}
            className="w-full rounded-xs bg-[#172033] py-2.5 text-xs font-semibold text-white hover:bg-[#26334D] disabled:opacity-60 transition-colors shadow-xs"
          >
            {busy ? 'Running Legal Metrology Verification…' : `Scan & Verify Compliance (${images.length} photo${images.length > 1 ? 's' : ''})`}
          </button>
        </div>

        <ErrorBanner message={error} />
      </div>

      {/* Right Column: Active Inspection Analysis & Declarations Breakdown */}
      <div className="border border-[#D7DBDD] bg-white p-5 shadow-xs">
        {busy ? (
          <div className="py-20">
            <Loading label="Analyzing packaging images with Gemini AI & Legal Metrology Rule Engine…" />
            <p className="mt-2 text-center text-[11px] text-[#7A8699]">
              Scanning for Rule 6(1)(a)-(n) declarations, font height ratio, Unit Sale Price, and tax qualifiers
            </p>
          </div>
        ) : !result ? (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center text-center text-[#5B6472] p-8">
            <Scale size={36} className="mb-3 text-[#B9BEBB]" />
            <h4 className="text-sm font-semibold text-[#172033]">No Active Packaging Scan</h4>
            <p className="mt-1 text-xs text-[#5B6472] max-w-sm">
              Upload commodity packaging photos or click any <strong>Quick Test Preset</strong> on the left to immediately run automated Legal Metrology compliance checks.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Result Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#EDEFED] pb-4 gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#5B6472]">{result.id}</span>
                  <span className="text-[11px] text-[#7A8699]">·</span>
                  <span className="text-[11px] text-[#5B6472]">{result.product.category}</span>
                  <span className="text-[11px] text-[#7A8699]">·</span>
                  <span className="text-[11px] text-[#5B6472]">Confidence: {(result.ocr_confidence * 100).toFixed(0)}%</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-[#172033]">
                  {result.product.name}
                </h3>
                <p className="text-[11px] text-[#5B6472]">
                  {result.product.manufacturer || 'Manufacturer unverified'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <StatusPill status={result.status} />
                <button
                  onClick={() => onOpenReport(result.raw_id)}
                  className="flex items-center gap-1 rounded-sm border border-[#D7DBDD] bg-white px-2.5 py-1 text-xs font-medium text-[#172033] hover:bg-[#F2F4F3]"
                >
                  <FileText size={13} className="text-[#9C7A3C]" />
                  <span>Report</span>
                </button>
              </div>
            </div>

            {/* Evidence & Photo Gallery Row */}
            {result.image_urls.length > 0 && (
              <div className="rounded-xs bg-[#F9FAF9] p-3 border border-[#E5E8E5]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] mb-2 flex items-center gap-1.5">
                  <Eye size={13} /> Inspected Packaging Evidence
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {result.image_urls.map((img, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={img}
                        alt="Product packaging panel"
                        className="h-24 w-28 object-cover rounded-xs border border-[#D7DBDD] shadow-2xs"
                      />
                      <span className="absolute bottom-1 left-1 rounded-xs bg-[#172033]/80 px-1 text-[9px] text-white">
                        Panel {idx + 1}
                      </span>
                    </div>
                  ))}
                  {result.font_reading && (
                    <div className="flex flex-col justify-center rounded-xs bg-white p-3 border border-[#D7DBDD] text-xs min-w-[170px]">
                      <span className="text-[10px] uppercase font-semibold text-[#5B6472]">Font Height Analysis</span>
                      <span className={`font-mono text-sm font-bold ${result.font_reading.is_compliant ? 'text-[#2E6B4E]' : 'text-[#A6342A]'}`}>
                        {result.font_reading.measured_mm.toFixed(1)} mm measured
                      </span>
                      <span className="text-[10px] text-[#7A8699]">
                        Statutory req: {result.font_reading.required_mm.toFixed(1)} mm min.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ground Truth Completion Box (if needed) */}
            {result.needs_info && !completionSaved && (
              <div className="border border-[#F0DAD6] bg-[#FBF3F2] p-4 text-xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#A6342A]">
                  <AlertTriangle size={15} />
                  <span>Missing Information Detected on Scanned Panels</span>
                </div>
                <p className="mt-1 text-[11px] text-[#5B6472]">
                  The following mandatory statutory declarations could not be extracted with high confidence. Field officer may confirm ground truth:
                </p>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5B6472]">Manufacturer Name & Address</label>
                    <input
                      placeholder="Enter confirmed address"
                      value={completion.manufacturer || ''}
                      onChange={(e) => setCompletion(prev => ({ ...prev, manufacturer: e.target.value }))}
                      className="w-full border border-[#D7DBDD] bg-white px-2 py-1 text-xs outline-none focus:border-[#9C7A3C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5B6472]">Month & Year of Packing (MM/YYYY)</label>
                    <input
                      placeholder="e.g. 08/2026"
                      value={completion.mfg_date || ''}
                      onChange={(e) => setCompletion(prev => ({ ...prev, mfg_date: e.target.value }))}
                      className="w-full border border-[#D7DBDD] bg-white px-2 py-1 text-xs outline-none focus:border-[#9C7A3C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5B6472]">Confirmed MRP (Rs.)</label>
                    <input
                      placeholder="e.g. Rs. 150"
                      value={completion.mrp || ''}
                      onChange={(e) => setCompletion(prev => ({ ...prev, mrp: e.target.value }))}
                      className="w-full border border-[#D7DBDD] bg-white px-2 py-1 text-xs outline-none focus:border-[#9C7A3C]"
                    />
                    <label className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5B6472]">
                      <input
                        type="checkbox"
                        checked={mrpInclusive}
                        onChange={(e) => setMrpInclusive(e.target.checked)}
                      />
                      Label states "inclusive of all taxes"
                    </label>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5B6472]">Consumer Care Telephone/Email</label>
                    <input
                      placeholder="e.g. 1800-XXX-XXXX, care@brand.in"
                      value={completion.consumer_care || ''}
                      onChange={(e) => setCompletion(prev => ({ ...prev, consumer_care: e.target.value }))}
                      className="w-full border border-[#D7DBDD] bg-white px-2 py-1 text-xs outline-none focus:border-[#9C7A3C]"
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveCompletion}
                  disabled={savingCompletion}
                  className="mt-3 rounded-xs bg-[#172033] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#26334D] disabled:opacity-60"
                >
                  {savingCompletion ? 'Saving Ground Verification…' : 'Confirm & Re-evaluate Statutory Rules'}
                </button>
              </div>
            )}

            {completionSaved && (
              <div className="flex items-center gap-2 border border-[#D7E9DD] bg-[#EAF2ED] p-3 text-xs font-medium text-[#2E6B4E]">
                <CheckCircle2 size={15} />
                <span>Field verification saved successfully. Compliance status re-evaluated.</span>
              </div>
            )}

            {/* Statutory Violations Flagged */}
            {result.violations.length > 0 && (
              <div className="border border-[#F0DAD6] bg-[#FDF9F8] p-4 text-xs">
                <p className="font-bold text-[#A6342A] uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <AlertTriangle size={14} /> Statutory Non-Compliances Identified ({result.violations.length})
                </p>
                <div className="space-y-2">
                  {result.violations.map((v, i) => (
                    <div key={i} className="border-l-2 border-[#A6342A] pl-3 py-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#A6342A]">{v.rule_clause}</span>
                        <span className="rounded-xs bg-[#A6342A]/10 px-1.5 py-0.2 text-[9px] font-semibold text-[#A6342A] uppercase">
                          {v.severity} violation
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#172033]">{v.description}</p>
                      {v.legalSection && (
                        <p className="text-[10px] text-[#7A8699] mt-0.5">{v.legalSection}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mandatory Declarations Checklist */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                  Mandatory Declarations Checklist (PCR 2011)
                </h4>
                <span className="text-[11px] text-[#5B6472]">
                  {result.declarations.filter(d => d.is_compliant).length} of {result.declarations.length} verified
                </span>
              </div>

              <div className="border border-[#D7DBDD] divide-y divide-[#EDEFED]">
                {result.declarations.map((d, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 text-xs hover:bg-[#F9FAF9]">
                    {d.is_compliant ? (
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#2E6B4E]" />
                    ) : (
                      <XCircle size={16} className="mt-0.5 shrink-0 text-[#A6342A]" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#172033]">
                          {d.field_name}
                          <span className="ml-2 font-mono text-[11px] text-[#5B6472] font-normal">
                            ({d.rule_clause})
                          </span>
                        </p>
                        <span className={`text-[10px] font-bold uppercase ${
                          d.is_compliant ? 'text-[#2E6B4E]' : 'text-[#A6342A]'
                        }`}>
                          {d.is_compliant ? 'Compliant' : 'Non-Compliant'}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[#172033] bg-[#F2F4F3] px-2 py-1 rounded-xs inline-block">
                        {d.detected_value || 'Not Detected'}
                      </p>
                      {d.note && (
                        <p className={`mt-1 text-[11px] ${
                          d.is_compliant ? 'text-[#5B6472]' : 'text-[#A6342A]'
                        }`}>
                          {d.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between border-t border-[#EDEFED] pt-4">
              <span className="text-[11px] text-[#5B6472]">
                Inspected by {result.officer.name} · {result.date}
              </span>
              <button
                onClick={() => onOpenReport(result.raw_id)}
                className="flex items-center gap-1.5 rounded-sm bg-[#172033] px-4 py-2 text-xs font-semibold text-white hover:bg-[#26334D] shadow-xs"
              >
                <FileText size={14} />
                <span>View Full Statutory Report & Notice</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  );
};
