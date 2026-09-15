import React, { useState } from 'react';
import { Search, Filter, ChevronRight, FileDown, Eye, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Ticks, StatusPill } from './common/CommonUI';
import { Inspection, ComplianceStatus } from '../types';

interface RepositoryTabProps {
  inspections: Inspection[];
  onOpenInspection: (rawId: number) => void;
  onOpenReport: (rawId: number) => void;
}

export const RepositoryTab: React.FC<RepositoryTabProps> = ({
  inspections,
  onOpenInspection,
  onOpenReport
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = Array.from(new Set(inspections.map(i => i.product.category)));

  const filtered = inspections.filter(i => {
    const matchesSearch =
      i.product.name.toLowerCase().includes(search.toLowerCase()) ||
      i.id.toLowerCase().includes(search.toLowerCase()) ||
      (i.product.manufacturer && i.product.manufacturer.toLowerCase().includes(search.toLowerCase())) ||
      i.officer.name.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'all' || i.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || i.product.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="border border-[#D7DBDD] bg-white shadow-xs">
      {/* Header with Search and Filters */}
      <div className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
              Repository of Scanned Packaged Commodities
            </h3>
            <p className="text-[11px] text-[#5B6472]">
              Audit repository for monitoring inspections, historical records, and evidence photographs
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#5B6472]">
            <span>Total Records: <strong>{filtered.length}</strong></span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {/* Search bar */}
          <div className="sm:col-span-2 flex items-center gap-2 border border-[#D7DBDD] px-3 py-1.5 focus-within:border-[#9C7A3C]">
            <Search size={15} className="text-[#5B6472]" />
            <input
              type="text"
              placeholder="Search by commodity name, manufacturer, inspection ID, or officer…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs outline-none placeholder:text-[#B9BEBB]"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-[#D7DBDD] px-3 py-1.5 text-xs text-[#172033] outline-none focus:border-[#9C7A3C] bg-white"
            >
              <option value="all">All Compliance Statuses</option>
              <option value="compliant">Compliant Only</option>
              <option value="violation">Violations Only</option>
              <option value="pending">Pending Review Only</option>
            </select>
          </div>
        </div>
      </div>

      <Ticks />

      {/* Repository Table */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center text-xs text-[#5B6472]">
          No inspected commodities match your search criteria.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D7DBDD] bg-[#F9FAF9] text-[11px] uppercase tracking-wider text-[#5B6472]">
                <th className="px-5 py-2.5 font-semibold">ID</th>
                <th className="px-5 py-2.5 font-semibold">Packaged Commodity</th>
                <th className="px-5 py-2.5 font-semibold">Manufacturer / Importer</th>
                <th className="px-5 py-2.5 font-semibold">Net Qty / MRP</th>
                <th className="px-5 py-2.5 font-semibold">Inspected On</th>
                <th className="px-5 py-2.5 font-semibold">Officer / Zone</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDEFED]">
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[#F7F8F6] transition-colors"
                >
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-[#5B6472]">
                    {item.id}
                  </td>
                  <td className="px-5 py-3 font-medium text-[#172033] max-w-xs">
                    <div className="font-semibold truncate">{item.product.name}</div>
                    <span className="text-[10px] text-[#5B6472]">{item.product.category}</span>
                  </td>
                  <td className="px-5 py-3 text-[#5B6472] max-w-xs truncate">
                    {item.product.manufacturer || '—'}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-[#172033]">
                    <div>{item.product.declared_net_quantity || '—'}</div>
                    <span className="text-[10px] text-[#7A8699]">{item.product.mrp || '—'}</span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-[#5B6472]">
                    {item.date}
                  </td>
                  <td className="px-5 py-3 text-[#172033]">
                    <div>{item.officer.name}</div>
                    <span className="text-[10px] text-[#7A8699]">{item.officer.zone}</span>
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill status={item.status} />
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <button
                      onClick={() => onOpenInspection(item.raw_id)}
                      className="rounded-xs border border-[#D7DBDD] px-2 py-1 text-[11px] font-semibold text-[#172033] hover:bg-[#F2F4F3]"
                      title="Inspect evidence details"
                    >
                      Inspect
                    </button>
                    <button
                      onClick={() => onOpenReport(item.raw_id)}
                      className="rounded-xs bg-[#172033] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#26334D]"
                      title="Open compliance report"
                    >
                      Report
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
