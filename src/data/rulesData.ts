import { RuleDefinition } from '../types';

export const LEGAL_METROLOGY_RULES: RuleDefinition[] = [
  {
    key: 'manufacturer_address',
    label: 'Manufacturer / Packer / Importer Name & Address',
    clause: 'Rule 6(1)(a)',
    legalActSection: 'Section 18, Legal Metrology Act, 2009',
    description: 'Every package shall bear the name and complete address of the manufacturer, or where manufacturer is not the packer, name and address of manufacturer and packer; and for imported packages, the name and address of the importer.',
    severity: 'major',
    statutoryRequirement: 'Complete postal address with PIN code / registration info'
  },
  {
    key: 'generic_name',
    label: 'Generic / Common Name of Commodity',
    clause: 'Rule 6(1)(b)',
    legalActSection: 'Section 18, Legal Metrology Act, 2009',
    description: 'The common or generic names of the commodity contained in the package and in case of packages with more than one product, the name and number or quantity of each product.',
    severity: 'major',
    statutoryRequirement: 'Standard trade or generic name clearly stated on principal display panel'
  },
  {
    key: 'net_quantity',
    label: 'Net Quantity (Standard Metric Units)',
    clause: 'Rule 6(1)(c)',
    legalActSection: 'Section 18 read with Seventh Schedule',
    description: 'The net quantity, in terms of the standard unit of weight or measure, of the commodity contained in the package or where the commodity is sold by number, the number of the commodity contained in the package.',
    severity: 'major',
    statutoryRequirement: 'Standard metric units (kg, g, L, ml, m, cm, No.) without non-standard symbols'
  },
  {
    key: 'packing_date',
    label: 'Month & Year of Manufacture / Packing / Import',
    clause: 'Rule 6(1)(d)',
    legalActSection: 'Section 18, Legal Metrology Act, 2009',
    description: 'The month and year in which the commodity is manufactured or pre-packed or imported shall be mentioned in words or numerals (e.g. MM/YYYY or Month Year).',
    severity: 'major',
    statutoryRequirement: 'Legible Month and Year declaration without smudging or concealment'
  },
  {
    key: 'mrp',
    label: 'Maximum Retail Price (MRP) & Tax Qualifier',
    clause: 'Rule 6(1)(e)',
    legalActSection: 'Section 18 & Section 36(1)',
    description: 'The retail sale price of the package shall be clearly indicated in the form "Maximum or Max. Retail Price Rs. ...... / ₹ ...... (inclusive of all taxes)". Dual MRP or absence of "inclusive of all taxes" is prohibited.',
    severity: 'major',
    statutoryRequirement: 'Must include the mandatory qualifier "incl. of all taxes" or "inclusive of all taxes"'
  },
  {
    key: 'consumer_care',
    label: 'Consumer Care Details',
    clause: 'Rule 6(1)(h)',
    legalActSection: 'Section 18, Legal Metrology Act, 2009',
    description: 'Name, address, telephone number, and e-mail address of the person who can be contacted by the consumer, in case of any consumer complaint.',
    severity: 'minor',
    statutoryRequirement: 'Must provide valid telephone/toll-free number and email address'
  },
  {
    key: 'country_of_origin',
    label: 'Country of Origin (Imported Commodities)',
    clause: 'Rule 6(1)(n)',
    legalActSection: 'Section 18 (2017 Amendment)',
    description: 'The name of the country of origin or manufacture or assembly in case of imported products shall be mentioned on the package.',
    severity: 'major',
    statutoryRequirement: 'Country of origin must be prominently stated on imported packaged commodities'
  },
  {
    key: 'unit_sale_price',
    label: 'Unit Sale Price (USP)',
    clause: 'Rule 6(11)',
    legalActSection: '2021 LMPC Amendment (w.e.f. 01 Dec 2022)',
    description: 'Unit sale price in rupees rounded off to the nearest two decimal places per g or per ml (for packs <= 1kg/L) or per kg or per L (for packs > 1kg/L) or per piece. Packages of 10g or 10ml or less (e.g. 5g sachets) are statutorily exempt under Rule 6(11) second proviso and Rule 26.',
    severity: 'minor',
    statutoryRequirement: 'Price per unit (₹/g, ₹/ml, ₹/kg, ₹/L, ₹/piece) declared alongside MRP; exempt for packages ≤ 10g or 10ml'
  },
  {
    key: 'font_size',
    label: 'Numeral & Letter Font Height',
    clause: 'Rule 8 / Schedule II',
    legalActSection: 'Rule 8, Second Schedule of PCR 2011',
    description: 'The minimum height of numerals and letters for net quantity, MRP and declarations depends on the area of the Principal Display Panel (PDP) to ensure legibility.',
    severity: 'major',
    statutoryRequirement: 'Minimum height from 1.0mm to 6.0mm depending on PDP area'
  }
];

// Schedule II minimum numeral heights based on Principal Display Panel (PDP) area in square cm
export const SCHEDULE_II_PDP_SLABS = [
  { maxArea: 50, normalMinMm: 1.0, blownOrPerforatedMinMm: 2.0 },
  { maxArea: 100, normalMinMm: 1.5, blownOrPerforatedMinMm: 3.0 },
  { maxArea: 500, normalMinMm: 2.0, blownOrPerforatedMinMm: 4.0 },
  { maxArea: 1000, normalMinMm: 4.0, blownOrPerforatedMinMm: 6.0 },
  { maxArea: Infinity, normalMinMm: 6.0, blownOrPerforatedMinMm: 6.0 }
];

export function getRequiredFontHeight(pdpAreaCm2: number, isBlownOrPerforated = false): number {
  const slab = SCHEDULE_II_PDP_SLABS.find(s => pdpAreaCm2 <= s.maxArea) || SCHEDULE_II_PDP_SLABS[SCHEDULE_II_PDP_SLABS.length - 1];
  return isBlownOrPerforated ? slab.blownOrPerforatedMinMm : slab.normalMinMm;
}
