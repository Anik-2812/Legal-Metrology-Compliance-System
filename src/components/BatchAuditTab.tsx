import React, { useState } from 'react';
import {
  Layers,
  Upload,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Building2,
  MapPin,
  Calendar,
  Sparkles,
  Eye,
  FileText,
  RefreshCw,
  Plus,
  Trash2,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  Scale,
  Package,
  FolderPlus
} from 'lucide-react';
import { StatusPill, KpiCard, Ticks, ErrorBanner, Loading } from './common/CommonUI';
import { Inspection, BatchAuditSummary } from '../types';

interface BatchAuditTabProps {
  onOpenInspection: (rawId: number) => void;
  onOpenReport: (inspectionId: number) => void;
  onNewSingleScan?: () => void;
}

interface CommodityImage {
  file: File;
  preview: string;
  name: string;
}

interface CustomCommodityItem {
  id: string;
  name: string;
  category: string;
  pdp_area_cm2: number;
  images: CommodityImage[];
}

// Preset Market Surveillance Drives for instant demonstration
const PRESET_DRIVES = [
  {
    id: 'retail-fmcg',
    name: 'Zone 3 Supermarket FMCG Surveillance Drive',
    location: 'Metro Central Retail Mart, Andheri (W)',
    description: '5 mixed retail commodities testing Rule 6(11) sachet exemption, MRP tax qualifiers, and font heights.',
    items: [
      {
        preset_id: 7,
        product_name: 'Volini Pain Relief Gel 12g',
        category: 'Pharmaceutical / OTC',
        pdp_area_cm2: 28
      },
      {
        product_name: 'Gas-O-Fast Active Jeera',
        category: 'Ayurvedic Medicine',
        manufacturer: 'Copmed Pharmaceuticals Pvt. Ltd., Paonta Sahib (H.P.)-173025',
        declared_net_quantity: '5g Sachet',
        pdp_area_cm2: 25
      },
      {
        preset_id: 1,
        product_name: 'Amrit Sunflower Oil 1L',
        category: 'Edible oil',
        pdp_area_cm2: 420
      },
      {
        preset_id: 2,
        product_name: 'Shakti Basmati Rice 5kg',
        category: 'Food grain',
        pdp_area_cm2: 850
      },
      {
        preset_id: 3,
        product_name: 'Tokyo Ramen Noodles 120g',
        category: 'Imported packaged food',
        pdp_area_cm2: 180
      }
    ]
  },
  {
    id: 'packaged-grains-spices',
    name: 'Grains, Supplements & Cosmetics Surveillance',
    location: 'APMC Market & Wholesale Depots, Vashi',
    description: '4 packages evaluating bulk food packs, protein supplements, and cosmetic labeling standards.',
    items: [
      {
        preset_id: 4,
        product_name: 'Farmfresh Wheat Atta 10kg',
        category: 'Food grain',
        pdp_area_cm2: 1200
      },
      {
        preset_id: 5,
        product_name: 'Nutriboost Protein 1kg',
        category: 'Food supplement',
        pdp_area_cm2: 480
      },
      {
        preset_id: 6,
        product_name: 'Clearskin Face Wash 100g',
        category: 'Cosmetics',
        pdp_area_cm2: 95
      },
      {
        preset_id: 2,
        product_name: 'Shakti Basmati Rice 5kg',
        category: 'Food grain',
        pdp_area_cm2: 850
      }
    ]
  }
];

// Helper to compress client-side images before sending in batch
const compressFile = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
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
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      const fb = new FileReader();
      fb.onload = () => resolve(fb.result as string);
      fb.readAsDataURL(file);
    };
    reader.readAsDataURL(file);
  });
};

export const BatchAuditTab: React.FC<BatchAuditTabProps> = ({
  onOpenInspection,
  onOpenReport,
  onNewSingleScan
}) => {
  // Drive details
  const [driveName, setDriveName] = useState('Zone 3 Market Surveillance Batch Audit');
  const [location, setLocation] = useState('Central Supermarket Cluster, Bandra West');
  const [activePreset, setActivePreset] = useState<string>('retail-fmcg');

  // Custom Multi-Commodity Queue (Each commodity holds multiple panel images)
  const [customCommodities, setCustomCommodities] = useState<CustomCommodityItem[]>([
    {
      id: 'comm-1',
      name: 'Product 1 (e.g. Volini Gel - 5 photos)',
      category: '',
      pdp_area_cm2: 45,
      images: []
    }
  ]);

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Completed batch audit report
  const [batchResult, setBatchResult] = useState<BatchAuditSummary | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'compliant' | 'violation' | 'pending'>('all');

  // Run audit for a selected preset drive
  const handleRunPresetDrive = async (presetId: string) => {
    const preset = PRESET_DRIVES.find(p => p.id === presetId);
    if (!preset) return;

    setIsProcessing(true);
    setError(null);
    setBatchResult(null);
    setProgressMsg(`Initiating batch surveillance audit for ${preset.items.length} commodities...`);

    try {
      const res = await fetch('/api/scan/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          drive_name: preset.name,
          location: preset.location,
          items: preset.items
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Batch audit processing failed');
      }

      const summary: BatchAuditSummary = await res.json();
      setBatchResult(summary);
      setDriveName(summary.drive_name);
      setLocation(summary.location);
    } catch (err: any) {
      setError(err.message || 'Error processing batch surveillance drive');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  // Commodity Management Helpers
  const handleAddCommodity = () => {
    const nextNum = customCommodities.length + 1;
    setCustomCommodities(prev => [
      ...prev,
      {
        id: `comm-${Date.now()}-${nextNum}`,
        name: `Product ${nextNum}`,
        category: '',
        pdp_area_cm2: 300,
        images: []
      }
    ]);
  };

  const handleRemoveCommodity = (commId: string) => {
    if (customCommodities.length <= 1) {
      setCustomCommodities([{
        id: `comm-${Date.now()}`,
        name: 'Product 1',
        category: '',
        pdp_area_cm2: 300,
        images: []
      }]);
      return;
    }
    setCustomCommodities(prev => prev.filter(c => c.id !== commId));
  };

  const handleUpdateCommodity = (commId: string, updates: Partial<CustomCommodityItem>) => {
    setCustomCommodities(prev => prev.map(c => c.id === commId ? { ...c, ...updates } : c));
  };

  const handleAddImagesToCommodity = (commId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newImgs: CommodityImage[] = Array.from(files).map(f => ({
      file: f,
      preview: URL.createObjectURL(f),
      name: f.name
    }));

    setCustomCommodities(prev => prev.map(c => {
      if (c.id !== commId) return c;
      const updatedImages = [...c.images, ...newImgs];
      let name = c.name;
      if (!name || name.startsWith('Product ')) {
        name = fCleanName(newImgs[0].name);
      }
      return {
        ...c,
        name,
        images: updatedImages
      };
    }));
    setError(null);
  };

  const handleRemoveImageFromCommodity = (commId: string, imgIdx: number) => {
    setCustomCommodities(prev => prev.map(c => {
      if (c.id !== commId) return c;
      const nextImgs = c.images.filter((_, i) => i !== imgIdx);
      return { ...c, images: nextImgs };
    }));
  };

  const fCleanName = (filename: string) => {
    return filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
  };

  // Run custom multi-product batch
  const handleRunCustomBatch = async () => {
    const validCommodities = customCommodities.filter(c => c.images.length > 0);
    if (validCommodities.length === 0) {
      setError('Please add at least one product with packaging photos before launching batch surveillance.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setBatchResult(null);

    const totalPhotos = validCommodities.reduce((acc, c) => acc + c.images.length, 0);
    setProgressMsg(`Compressing ${totalPhotos} panel photos across ${validCommodities.length} distinct commodities...`);

    try {
      // Compress images for each commodity
      const itemsPayload = await Promise.all(
        validCommodities.map(async (comm, idx) => {
          const base64List = await Promise.all(
            comm.images.map(img => compressFile(img.file))
          );
          return {
            product_name: comm.name || `Audited Product #${idx + 1}`,
            category: comm.category || 'Packaged Commodity',
            images: base64List,
            pdp_area_cm2: comm.pdp_area_cm2 || 300
          };
        })
      );

      setProgressMsg(`Transmitting multi-panel dossiers to Legal Metrology compliance engine...`);

      const res = await fetch('/api/scan/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          drive_name: driveName || 'Field Enforcement Surveillance Drive',
          location: location || 'Field Jurisdiction',
          items: itemsPayload
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Custom batch inspection failed');
      }

      const summary: BatchAuditSummary = await res.json();
      setBatchResult(summary);
    } catch (err: any) {
      setError(err.message || 'Error executing custom batch audit');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  // Export results matrix to standard CSV
  const handleExportCSV = () => {
    if (!batchResult) return;

    const headers = [
      'Inspection ID',
      'Product Name',
      'Category',
      'Manufacturer',
      'Net Quantity',
      'MRP Declared',
      'Compliance Status',
      'Total Violations',
      'Flagged Clauses',
      'Date Audited'
    ];

    const rows = batchResult.inspections.map(insp => [
      `"${insp.id}"`,
      `"${(insp.product.name || '').replace(/"/g, '""')}"`,
      `"${(insp.product.category || '').replace(/"/g, '""')}"`,
      `"${(insp.product.manufacturer || '').replace(/"/g, '""')}"`,
      `"${(insp.product.declared_net_quantity || '').replace(/"/g, '""')}"`,
      `"${(insp.product.mrp || '').replace(/"/g, '""')}"`,
      `"${insp.status.toUpperCase()}"`,
      insp.violations.length,
      `"${insp.violations.map(v => v.rule_clause).join('; ')}"`,
      `"${insp.date}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${batchResult.drive_id}_compliance_matrix.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered list
  const filteredInspections = batchResult?.inspections.filter(i => {
    if (filterStatus === 'all') return true;
    return i.status === filterStatus;
  }) || [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#EEF1F0] px-2 py-0.5 text-xs font-bold text-[#172033] uppercase">
              <Layers size={14} className="text-[#9C7A3C]" />
              Batch & Bulk Surveillance Module
            </span>
            <span className="text-xs text-[#5B6472]">Legal Metrology (Packaged Commodities) Rules, 2011</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#172033] tracking-tight">
            Market Surveillance Batch Audit Drive
          </h2>
          <p className="mt-1 text-xs text-[#5B6472] max-w-2xl">
            Simultaneously audit dozens of retail packages, evaluate statutory exemptions (such as Rule 6(11) for sachets ≤ 10g), detect label violations at scale, and export consolidated enforcement matrices.
          </p>
        </div>

        {onNewSingleScan && (
          <button
            onClick={onNewSingleScan}
            className="flex items-center gap-2 rounded-sm border border-[#D7DBDD] bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#172033] hover:bg-[#EEF1F0] transition-colors"
          >
            Switch to Single Label Scan
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Audit Drive Setup: Presets vs Custom Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Preset Drives or Custom Upload */}
        <div className="lg:col-span-2 space-y-5">
          {/* Preset Drives Card */}
          <div className="border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF1F0]">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[#9C7A3C]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                  1-Click Presets: Standard Market Surveillance Drives
                </h3>
              </div>
              <span className="text-[11px] text-[#7A8699]">Select to test batch pipeline instantly</span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {PRESET_DRIVES.map((preset) => {
                const isSelected = activePreset === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => {
                      setActivePreset(preset.id);
                      setDriveName(preset.name);
                      setLocation(preset.location);
                    }}
                    className={`cursor-pointer rounded-sm border p-3.5 transition-all ${
                      isSelected
                        ? 'border-[#9C7A3C] bg-[#FAF8F5] ring-1 ring-[#9C7A3C]/30 shadow-xs'
                        : 'border-[#E2E6E8] bg-white hover:border-[#C5CBD0] hover:bg-[#F9FAFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-bold text-[#172033]">{preset.name}</span>
                      <span className="rounded-xs bg-[#172033]/10 px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#172033]">
                        {preset.items.length} items
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5B6472]">
                      <MapPin size={12} className="text-[#9C7A3C]" />
                      <span>{preset.location}</span>
                    </div>
                    <p className="mt-2 text-[11px] text-[#6B778C] line-clamp-2">
                      {preset.description}
                    </p>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePreset(preset.id);
                        handleRunPresetDrive(preset.id);
                      }}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-sm bg-[#172033] py-1.5 text-xs font-medium text-white hover:bg-[#26334D] transition-colors disabled:opacity-50"
                    >
                      <Play size={13} fill="currentColor" />
                      <span>Run This Batch Audit</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Multi-Commodity Dossier Builder (Multiple Photos per Product) */}
          <div className="border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF1F0]">
              <div className="flex items-center gap-2">
                <Package size={16} className="text-[#2E6B4E]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                  Custom Multi-Product Dossier Builder
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-xs bg-[#EEF1F0] px-2 py-0.5 text-[11px] font-mono font-bold text-[#172033]">
                  {customCommodities.filter(c => c.images.length > 0).length} Products · {customCommodities.reduce((sum, c) => sum + c.images.length, 0)} Photos
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs text-[#5B6472]">
              Attach multiple packaging photos to each product (e.g. <strong>5 photos for Product 1</strong>, <strong>2 for Product 2</strong>, <strong>10 for Product 3</strong>). All photos for a single product are correlated and analyzed together as one unified commodity dossier.
            </p>

            {/* List of Commodity Cards */}
            <div className="mt-4 space-y-4">
              {customCommodities.map((comm, commIdx) => (
                <div
                  key={comm.id}
                  className="rounded-sm border border-[#D7DBDD] bg-[#FAFAFA] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="flex h-6 w-6 items-center justify-center rounded-xs bg-[#172033] text-[11px] font-bold text-white">
                        {commIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={comm.name}
                        onChange={(e) => handleUpdateCommodity(comm.id, { name: e.target.value })}
                        placeholder={`Commodity #${commIdx + 1} Name`}
                        className="flex-1 rounded-sm border border-[#C5CBD0] bg-white px-2.5 py-1 text-xs font-bold text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-xs bg-white px-2 py-0.5 text-[11px] font-medium border border-[#D7DBDD] text-[#5B6472]">
                        {comm.images.length} {comm.images.length === 1 ? 'photo' : 'photos'}
                      </span>
                      {customCommodities.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCommodity(comm.id)}
                          className="rounded-xs p-1 text-[#7A8699] hover:bg-[#F5E9E7] hover:text-[#A6342A] transition-colors"
                          title="Remove this commodity"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Image Thumbnails & Upload Button for this specific commodity */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {comm.images.map((img, imgIdx) => (
                      <div
                        key={imgIdx}
                        className="group relative h-16 w-16 rounded-xs border border-[#D7DBDD] bg-white overflow-hidden shadow-2xs"
                      >
                        <img
                          src={img.preview}
                          alt="panel"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImageFromCommodity(comm.id, imgIdx)}
                          className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity text-white"
                          title="Remove photo"
                        >
                          <Trash2 size={14} />
                        </button>
                        <span className="absolute bottom-0 left-0 right-0 bg-black/70 px-1 py-0.2 text-[9px] font-mono text-white text-center truncate">
                          P{imgIdx + 1}
                        </span>
                      </div>
                    ))}

                    {/* Upload Drop Zone for this commodity */}
                    <label className="flex h-16 w-28 cursor-pointer flex-col items-center justify-center rounded-xs border-2 border-dashed border-[#C5CBD0] bg-white hover:border-[#9C7A3C] hover:bg-[#FAF8F5] transition-colors">
                      <Upload size={14} className="text-[#7A8699]" />
                      <span className="mt-1 text-[10px] font-semibold text-[#172033] text-center leading-tight">
                        + Add Photos
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleAddImagesToCommodity(comm.id, e.target.files)}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions: Add Another Commodity & Execute Batch */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleAddCommodity}
                className="flex items-center gap-1.5 rounded-sm border border-[#D7DBDD] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#EEF1F0] transition-colors"
              >
                <FolderPlus size={14} className="text-[#9C7A3C]" />
                <span>+ Add Another Commodity</span>
              </button>

              <button
                type="button"
                onClick={handleRunCustomBatch}
                disabled={isProcessing || customCommodities.reduce((sum, c) => sum + c.images.length, 0) === 0}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-sm bg-[#2E6B4E] px-4 py-2 text-xs font-bold text-white hover:bg-[#25573F] transition-colors disabled:opacity-50 shadow-xs"
              >
                <Play size={14} fill="currentColor" />
                <span>
                  Audit Batch ({customCommodities.filter(c => c.images.length > 0).length} Commodities · {customCommodities.reduce((sum, c) => sum + c.images.length, 0)} Photos)
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Drive Metadata & Instructions */}
        <div className="space-y-5">
          <div className="border border-[#D7DBDD] bg-white p-5 rounded-xs shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033] pb-2 border-b border-[#EEF1F0]">
              Surveillance Drive Metadata
            </h3>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#172033] mb-1">
                  Surveillance Drive Title
                </label>
                <input
                  type="text"
                  value={driveName}
                  onChange={(e) => setDriveName(e.target.value)}
                  className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
                  placeholder="e.g. Zone 3 Retail Market Audit"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#172033] mb-1">
                  Target Location / Premises
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-sm border border-[#C5CBD0] px-2.5 py-1.5 text-xs text-[#172033] focus:border-[#9C7A3C] focus:outline-none"
                  placeholder="e.g. Andheri West Supermarkets"
                />
              </div>

              <div className="rounded-xs bg-[#FAF8F5] border border-[#E5D7B7] p-3 text-[11px] text-[#5C4D2E] space-y-1.5">
                <p className="font-bold flex items-center gap-1.5 text-[#172033]">
                  <Scale size={13} className="text-[#9C7A3C]" />
                  Statutory Rule Enforcement:
                </p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li><strong>Rule 6(11) Exemption:</strong> Sachet packages ≤ 10g or 10ml automatically validated as exempt.</li>
                  <li><strong>Rule 6(1)(e):</strong> Validates "(incl. of all taxes)" qualifier.</li>
                  <li><strong>Rule 8 / Schedule II:</strong> Dynamic font height verification based on pack PDP area.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Execution Progress */}
          {isProcessing && (
            <div className="border border-[#9C7A3C] bg-[#FAF8F5] p-5 rounded-xs shadow-xs space-y-3">
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#172033]">
                <RefreshCw size={16} className="animate-spin text-[#9C7A3C]" />
                <span>Auditing Batch in Progress</span>
              </div>
              <p className="text-xs text-[#5B6472]">{progressMsg}</p>
              <div className="w-full bg-[#E2E6E8] h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#9C7A3C] h-full w-2/3 animate-pulse rounded-full" />
              </div>
              <p className="text-[10px] text-[#7A8699]">Evaluating multi-panel declarations and statutory rules...</p>
            </div>
          )}
        </div>
      </div>

      {/* Batch Results Dossier & Matrix */}
      {batchResult && (
        <div className="space-y-6 pt-2">
          {/* Header & Export Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#D7DBDD] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-xs bg-[#172033] px-2 py-0.5 text-[10px] font-mono font-bold text-white uppercase">
                  {batchResult.drive_id}
                </span>
                <span className="text-xs text-[#5B6472]">Audited on {batchResult.date} by {batchResult.officer_name}</span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-[#172033]">{batchResult.drive_name}</h3>
              <p className="text-xs text-[#5B6472] flex items-center gap-1.5">
                <MapPin size={12} className="text-[#9C7A3C]" />
                <span>{batchResult.location}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 rounded-sm bg-[#172033] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#26334D] transition-colors shadow-xs"
              >
                <FileSpreadsheet size={14} className="text-[#C5B382]" />
                <span>Export Matrix (CSV)</span>
              </button>
            </div>
          </div>

          {/* Batch KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard
              label="Commodities Audited"
              value={batchResult.total_commodities}
              sub="Total packages inspected"
            />
            <KpiCard
              label="Compliance Rate"
              value={`${batchResult.compliance_rate}%`}
              sub={`${batchResult.compliant_count} passed statutory norms`}
              highlight={batchResult.compliance_rate >= 80}
            />
            <KpiCard
              label="Violations Detected"
              value={batchResult.violation_count}
              sub="Non-compliant packages"
            />
            <KpiCard
              label="Pending / Exempt"
              value={batchResult.pending_count}
              sub="Review or exempt packages"
            />
          </div>

          {/* Flagged Rules Aggregation Bar */}
          {batchResult.flagged_rules.length > 0 ? (
            <div className="rounded-xs border border-[#F0DAD6] bg-[#FAF5F4] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#A6342A] uppercase tracking-wider mb-2">
                <ShieldAlert size={15} />
                <span>Statutory Infringements Detected Across Batch</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {batchResult.flagged_rules.map((fr, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#F0DAD6] bg-white px-2.5 py-1 text-xs font-semibold text-[#A6342A]"
                  >
                    <span>{fr.rule_clause}</span>
                    <span className="rounded-full bg-[#F5E9E7] px-1.5 py-0.2 text-[10px] font-bold">
                      {fr.count} pack{fr.count > 1 ? 's' : ''}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xs border border-[#CDE3D5] bg-[#EAF2ED] p-4 text-xs text-[#2E6B4E] flex items-center gap-2 font-semibold">
              <ShieldCheck size={16} />
              <span>All commodities in this surveillance drive satisfy Legal Metrology statutory provisions!</span>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex items-center justify-between border-b border-[#EEF1F0] pb-2">
            <div className="flex items-center gap-1.5">
              {(['all', 'compliant', 'violation', 'pending'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`rounded-sm px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    filterStatus === st
                      ? 'bg-[#172033] text-white'
                      : 'text-[#5B6472] hover:bg-[#EEF1F0]'
                  }`}
                >
                  {st === 'all' ? `All (${batchResult.inspections.length})` : `${st} (${batchResult.inspections.filter(i => i.status === st).length})`}
                </button>
              ))}
            </div>

            <span className="text-xs text-[#7A8699]">
              Showing {filteredInspections.length} of {batchResult.inspections.length} commodities
            </span>
          </div>

          {/* Interactive Compliance Matrix Table */}
          <div className="overflow-x-auto border border-[#D7DBDD] bg-white rounded-xs shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D7DBDD] bg-[#F6F8F8] text-[11px] font-bold uppercase tracking-wider text-[#5B6472]">
                  <th className="py-3 px-4">Commodity / ID</th>
                  <th className="py-3 px-4">Evidence Panels</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Net Quantity</th>
                  <th className="py-3 px-4">Declared MRP</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Rule Findings</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F0]">
                {filteredInspections.map((insp) => {
                  const isSachetExempt = insp.declarations.some(
                    d => d.rule_clause === 'Rule 6(11)' && d.note?.includes('exempt')
                  );
                  const photosCount = insp.image_urls ? insp.image_urls.length : 1;

                  return (
                    <tr key={insp.id} className="hover:bg-[#FAF8F5] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#172033]">{insp.product.name}</div>
                        <div className="text-[11px] font-mono text-[#7A8699]">{insp.id}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          {insp.image_urls && insp.image_urls.slice(0, 3).map((url, uIdx) => (
                            <img
                              key={uIdx}
                              src={url}
                              alt="panel"
                              className="h-7 w-7 rounded-xs object-cover border border-[#D7DBDD]"
                            />
                          ))}
                          <span className="rounded-xs bg-[#EEF1F0] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#172033]">
                            {photosCount} {photosCount === 1 ? 'panel' : 'panels'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#5B6472]">
                        {insp.product.category || 'General'}
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-[#172033]">
                        {insp.product.declared_net_quantity || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#172033]">
                        {insp.product.mrp || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusPill status={insp.status} />
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        {insp.violations.length > 0 ? (
                          <div className="space-y-1">
                            {insp.violations.map((v, vIdx) => (
                              <div key={vIdx} className="text-[11px] text-[#A6342A] flex items-start gap-1">
                                <span className="font-bold shrink-0">{v.rule_clause}:</span>
                                <span className="truncate">{v.description}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#2E6B4E] flex items-center gap-1 font-medium">
                            <CheckCircle2 size={13} />
                            <span>
                              {isSachetExempt ? 'Compliant · Rule 6(11) Exempt' : 'All statutory rules satisfied'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onOpenInspection(insp.raw_id)}
                            className="inline-flex items-center gap-1 rounded-sm border border-[#D7DBDD] bg-white px-2.5 py-1 text-xs font-semibold text-[#172033] hover:bg-[#EEF1F0] transition-colors"
                            title="Inspect full declaration evidence"
                          >
                            <Eye size={12} />
                            <span>Dossier</span>
                          </button>
                          {insp.status === 'violation' && (
                            <button
                              onClick={() => onOpenReport(insp.raw_id)}
                              className="inline-flex items-center gap-1 rounded-sm bg-[#A6342A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#8F281F] transition-colors"
                              title="Generate Form 1 Show Cause Notice"
                            >
                              <FileText size={12} />
                              <span>Notice</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
