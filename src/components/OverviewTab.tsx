import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import {
  ChevronRight,
  ShieldAlert,
  FileCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  FileSpreadsheet
} from 'lucide-react';
import { Ticks, StatusPill, KpiCard, ErrorBanner, Loading } from './common/CommonUI';
import { Inspection, DashboardSummary } from '../types';

interface OverviewTabProps {
  summary: DashboardSummary | null;
  inspections: Inspection[];
  loading: boolean;
  error?: string | null;
  onOpenInspection: (rawId: number) => void;
  onNewScan: () => void;
  onRefresh: () => void;
  onOpenVerifications?: () => void;
  pendingVerificationsCount?: number;
  isAdmin?: boolean;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  summary,
  inspections,
  loading,
  error,
  onOpenInspection,
  onNewScan,
  onRefresh,
  onOpenVerifications,
  pendingVerificationsCount = 0,
  isAdmin = false
}) => {
  if (loading && !summary) {
    return <Loading label="Compiling Legal Metrology enforcement metrics…" />;
  }

  if (error && !summary) {
    return <ErrorBanner message={error} onRetry={onRefresh} />;
  }

  const kpis = summary ? [
    { label: "Commodities Scanned", value: summary.total_scans, sub: "Registered across all zones", trend: "+12% this week" },
    { label: "Compliance Rate", value: `${summary.compliance_rate}%`, sub: "Passed all statutory clauses", highlight: summary.compliance_rate < 70 },
    { label: "Active Violations", value: summary.open_violations, sub: "Under Section 18 / 36 LM Act" },
    { label: "Pending Verification", value: summary.pending_review, sub: "Requires field officer review" },
  ] : [];

  const chartData = summary?.violations_by_clause || [];

  return (
    <div className="space-y-6">
      {/* Controller Attention Banner for Pending Officer Clearances */}
      {isAdmin && pendingVerificationsCount > 0 && onOpenVerifications && (
        <div
          id="controller-clearance-alert-banner"
          className="flex flex-col sm:flex-row sm:items-center justify-between border border-[#ECD189] bg-[#FFFBF0] px-5 py-3.5 shadow-xs rounded-xs"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xs bg-[#9C7A3C] text-white shadow-xs shrink-0">
              <ShieldAlert size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6B28]">
                  Statutory Access Clearance Gate
                </span>
                <span className="rounded-full bg-[#A6342A] px-1.5 py-0.2 text-[9px] font-bold text-white">
                  {pendingVerificationsCount} Awaiting Verification
                </span>
              </div>
              <p className="text-xs font-semibold text-[#172033]">
                {pendingVerificationsCount === 1
                  ? '1 officer clearance application is waiting for your verification.'
                  : `${pendingVerificationsCount} officer clearance applications are waiting for your verification.`}
              </p>
              <p className="text-[11px] text-[#6B5525]">
                Confidential project protocol: Officer accounts remain locked until Section 15 Controller approval.
              </p>
            </div>
          </div>
          <div className="mt-2 sm:mt-0 flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenVerifications}
              className="flex items-center gap-1.5 rounded-xs bg-[#9C7A3C] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#85652E] transition-colors"
            >
              <span>Review & Grant Clearance</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Top Notification / Enforcement Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border border-[#D7DBDD] bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#A6342A]/10 text-[#A6342A]">
            <ShieldAlert size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#172033]">
              Active Enforcement Directive: Legal Metrology (Packaged Commodities) Amendment Rules
            </p>
            <p className="text-[11px] text-[#5B6472]">
              Special inspection drive underway for Unit Sale Price (USP) under Rule 6(11) and MRP tax qualifiers under Rule 6(1)(e).
            </p>
          </div>
        </div>
        <div className="mt-2 sm:mt-0 flex items-center gap-2">
          <button
            onClick={onNewScan}
            className="flex items-center gap-1 rounded-sm bg-[#172033] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#26334D] transition-colors"
          >
            <span>Scan New Commodity</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <KpiCard key={k.label} {...k} />
        ))}
      </div>

      {/* Charts & Analysis Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Violation by Clause Chart (2 cols) */}
        <div className="border border-[#D7DBDD] bg-white p-5 lg:col-span-2 shadow-xs">
          <div className="flex items-baseline justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                Violations Grouped by Rule Clause
              </h3>
              <p className="text-[11px] text-[#5B6472]">
                Distribution of non-compliances flagged under Legal Metrology Rules, 2011
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#5B6472]">Total: {summary?.open_violations} flags</span>
          </div>

          <Ticks className="mt-3 mb-4" />

          {chartData.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#5B6472]">
              No statutory violations recorded in current dataset.
            </div>
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ left: 10, right: 30, top: 10, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="2 4" stroke="#E5E7E5" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#5B6472' }}
                    axisLine={{ stroke: '#D7DBDD' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="clause"
                    width={130}
                    tick={{ fontSize: 11, fill: '#172033', fontWeight: 500 }}
                    axisLine={{ stroke: '#D7DBDD' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F2F3F1' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="border border-[#D7DBDD] bg-white p-2.5 text-xs shadow-md">
                            <p className="font-semibold text-[#172033]">{data.clause}</p>
                            <p className="text-[11px] text-[#5B6472]">{data.description}</p>
                            <p className="mt-1 font-mono font-bold text-[#A6342A]">
                              Violations: {data.count}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="count" fill="#A6342A" barSize={16} radius={[0, 2, 2, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.count > 2 ? '#A6342A' : '#C4574E'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Enforcement Summary Card (1 col) */}
        <div className="border border-[#D7DBDD] bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
              Enforcement Summary
            </h3>
            <p className="text-[11px] text-[#5B6472]">Statutory inspection parameters</p>
            <Ticks className="mt-3 mb-4" />

            <div className="space-y-3.5 text-xs">
              <div className="flex items-start justify-between border-b border-[#EDEFED] pb-2.5">
                <div>
                  <p className="font-semibold text-[#172033]">Highest Non-Compliance</p>
                  <p className="text-[11px] text-[#5B6472]">Rule 6(1)(e) MRP & Tax Qualifier</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#A6342A]">38% of flags</span>
              </div>

              <div className="flex items-start justify-between border-b border-[#EDEFED] pb-2.5">
                <div>
                  <p className="font-semibold text-[#172033]">Font Readability Issues</p>
                  <p className="text-[11px] text-[#5B6472]">Rule 8 / Schedule II numeral height</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#B8791C]">24% of flags</span>
              </div>

              <div className="flex items-start justify-between border-b border-[#EDEFED] pb-2.5">
                <div>
                  <p className="font-semibold text-[#172033]">Country of Origin (Imports)</p>
                  <p className="text-[11px] text-[#5B6472]">Rule 6(1)(n) e-commerce & foreign goods</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#172033]">14% of flags</span>
              </div>

              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-[#172033]">Statutory Notices</p>
                  <p className="text-[11px] text-[#5B6472]">Form-VII Show Cause notice ready</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#2E6B4E]">Ready to Export</span>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xs bg-[#F7F8F6] p-3 text-[11px] text-[#5B6472] border border-[#E5E8E5]">
            <p className="font-semibold text-[#172033]">Legal Metrology Act, 2009 · Section 36</p>
            <p className="mt-0.5">Penalties range from ₹25,000 for initial non-compliance up to ₹1,00,000 or imprisonment for repeat violations.</p>
          </div>
        </div>
      </div>

      {/* Recent Inspections Table */}
      <div className="border border-[#D7DBDD] bg-white shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 pb-3 gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
              Recent Commodity Inspections
            </h3>
            <p className="text-[11px] text-[#5B6472]">
              Latest packaging audits and declaration extraction logs
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#5B6472]">
            Showing {Math.min(inspections.length, 6)} of {inspections.length} recorded
          </span>
        </div>

        <Ticks />

        {inspections.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5B6472]">
            No inspection records available. Click "Scan New Commodity" to test.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D7DBDD] bg-[#F9FAF9] text-[11px] uppercase tracking-wider text-[#5B6472]">
                  <th className="px-5 py-2.5 font-semibold">Inspection ID</th>
                  <th className="px-5 py-2.5 font-semibold">Packaged Commodity</th>
                  <th className="px-5 py-2.5 font-semibold">Category</th>
                  <th className="px-5 py-2.5 font-semibold">Inspecting Officer</th>
                  <th className="px-5 py-2.5 font-semibold">Inspection Date</th>
                  <th className="px-5 py-2.5 font-semibold">Violations</th>
                  <th className="px-5 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDEFED]">
                {inspections.slice(0, 6).map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => onOpenInspection(row.raw_id)}
                    className="cursor-pointer hover:bg-[#F7F8F6] transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#5B6472]">
                      {row.id}
                    </td>
                    <td className="px-5 py-3 font-medium text-[#172033]">
                      <div className="truncate max-w-xs">{row.product.name}</div>
                      {row.product.declared_net_quantity && (
                        <span className="text-[10px] text-[#7A8699]">
                          Declared: {row.product.declared_net_quantity}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[#5B6472]">
                      {row.product.category}
                    </td>
                    <td className="px-5 py-3 text-[#172033]">
                      <div>{row.officer.name}</div>
                      <span className="text-[10px] text-[#7A8699]">{row.officer.zone}</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-[#5B6472]">
                      {row.date}
                    </td>
                    <td className="px-5 py-3">
                      {row.violations.length > 0 ? (
                        <span className="font-mono text-xs font-semibold text-[#A6342A]">
                          {row.violations.length} clause(s)
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#2E6B4E]">None (Nil)</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill status={row.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9C7A3C] hover:underline">
                        Review <ChevronRight size={13} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
