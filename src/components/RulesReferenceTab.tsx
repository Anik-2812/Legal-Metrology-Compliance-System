import React from 'react';
import { Scale, BookOpen, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Ticks } from './common/CommonUI';
import { LEGAL_METROLOGY_RULES, SCHEDULE_II_PDP_SLABS } from '../data/rulesData';

export const RulesReferenceTab: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="border border-[#D7DBDD] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-[#9C7A3C] text-white">
            <Scale size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#172033]">
              Legal Metrology (Packaged Commodities) Rules, 2011 · Statutory Codex
            </h3>
            <p className="text-xs text-[#5B6472]">
              Enforcement guidelines under the Legal Metrology Act, 2009 with 2017 (E-commerce) & 2021 (Unit Sale Price) Amendments
            </p>
          </div>
        </div>
      </div>

      {/* Schedule II Font Height Table */}
      <div className="border border-[#D7DBDD] bg-white p-5 shadow-xs">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
          Schedule II · Minimum Height of Numerals & Letters (Rule 8)
        </h4>
        <p className="text-xs text-[#5B6472] mt-0.5">
          Statutory minimum height of numerals for net quantity and MRP declarations based on the area of the Principal Display Panel (PDP):
        </p>

        <Ticks className="my-3" />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D7DBDD] bg-[#F9FAF9] text-[11px] uppercase tracking-wider text-[#5B6472]">
                <th className="px-4 py-2 font-semibold">Area of Principal Display Panel (A in cm²)</th>
                <th className="px-4 py-2 font-semibold">Standard Printed / Lithographed Min. Height</th>
                <th className="px-4 py-2 font-semibold">Blown, Formed or Perforated Min. Height</th>
                <th className="px-4 py-2 font-semibold">Statutory Enforcement Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDEFED] font-mono">
              {SCHEDULE_II_PDP_SLABS.map((slab, i) => (
                <tr key={i} className="hover:bg-[#F7F8F6]">
                  <td className="px-4 py-2.5 font-semibold text-[#172033]">
                    {slab.maxArea === Infinity ? 'A > 1000 cm²' : slab.maxArea === 50 ? 'A ≤ 50 cm²' : `${SCHEDULE_II_PDP_SLABS[i-1].maxArea} < A ≤ ${slab.maxArea} cm²`}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-[#2E6B4E]">
                    {slab.normalMinMm.toFixed(1)} mm
                  </td>
                  <td className="px-4 py-2.5 text-[#5B6472]">
                    {slab.blownOrPerforatedMinMm.toFixed(1)} mm
                  </td>
                  <td className="px-4 py-2.5 font-sans text-[#5B6472]">
                    Mandatory for Net Qty & MRP numerals
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mandatory Declarations Catalog */}
      <div className="border border-[#D7DBDD] bg-white p-5 shadow-xs">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
          Rule 6 · Mandatory Declarations on Packaged Commodities
        </h4>
        <p className="text-xs text-[#5B6472] mt-0.5">
          Clause-by-clause statutory requirements enforced by this automated compliance system:
        </p>

        <Ticks className="my-3" />

        <div className="grid gap-3 sm:grid-cols-2">
          {LEGAL_METROLOGY_RULES.map((rule) => (
            <div key={rule.key} className="border border-[#E5E8E5] p-3.5 rounded-xs bg-[#FDFBF7]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#9C7A3C]">{rule.clause}</span>
                <span className={`rounded-xs px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                  rule.severity === 'major' ? 'bg-[#A6342A]/10 text-[#A6342A]' : 'bg-[#B8791C]/10 text-[#B8791C]'
                }`}>
                  {rule.severity} requirement
                </span>
              </div>
              <h5 className="mt-1 text-xs font-bold text-[#172033]">{rule.label}</h5>
              <p className="mt-1 text-[11px] text-[#5B6472] leading-relaxed">{rule.description}</p>
              <div className="mt-2 text-[10px] text-[#7A8699] border-t border-[#E5E8E5] pt-1.5">
                <strong>Statutory Check:</strong> {rule.statutoryRequirement}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Penalties under Legal Metrology Act, 2009 */}
      <div className="border border-[#F0DAD6] bg-[#FBF3F2] p-5 shadow-xs">
        <div className="flex items-center gap-2 text-[#A6342A] text-xs font-bold uppercase tracking-wider">
          <ShieldAlert size={16} />
          <span>Statutory Penalties for Non-Compliance (Section 36, LM Act 2009)</span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
          <div className="border border-[#E5C9C4] bg-white p-3 rounded-xs">
            <span className="font-semibold text-[#A6342A]">First Offence</span>
            <p className="mt-1 font-mono text-lg font-bold text-[#172033]">Fine up to ₹25,000</p>
            <p className="text-[10px] text-[#5B6472] mt-1">Under Section 36(1) for manufacture, sale or distribution of non-compliant packaged commodities.</p>
          </div>
          <div className="border border-[#E5C9C4] bg-white p-3 rounded-xs">
            <span className="font-semibold text-[#A6342A]">Second Offence</span>
            <p className="mt-1 font-mono text-lg font-bold text-[#172033]">Fine up to ₹50,000</p>
            <p className="text-[10px] text-[#5B6472] mt-1">Compounding fine for subsequent repetition of violation within three years.</p>
          </div>
          <div className="border border-[#E5C9C4] bg-white p-3 rounded-xs">
            <span className="font-semibold text-[#A6342A]">Subsequent Offences</span>
            <p className="mt-1 font-mono text-lg font-bold text-[#172033]">₹1,00,000 / Jail up to 1 Yr</p>
            <p className="text-[10px] text-[#5B6472] mt-1">Imprisonment up to one year, or fine, or both for habitual offenders.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
