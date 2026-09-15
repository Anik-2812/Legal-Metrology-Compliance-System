/**
 * Type definitions for Legal Metrology (Packaged Commodities) Compliance System
 */

export type UserRole = 'officer' | 'admin';

export type AccountStatus = 'active' | 'pending_verification' | 'rejected' | 'suspended';

export interface User {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  zone: string;
  badge_number: string;
  designation?: string;
  email?: string;
  status?: AccountStatus;
  requested_at?: string;
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  reference_number?: string;
}

export interface AccessRequest {
  id: number;
  reference_number: string;
  name: string;
  username: string;
  email: string;
  designation: string;
  badge_number: string;
  zone: string;
  requested_role: UserRole;
  reason_for_access: string;
  status: AccountStatus;
  requested_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  reviewer_notes?: string;
  controller_warrant_code?: string;
}

export interface ControllerInvitation {
  code: string;
  designation: string;
  issued_to_name?: string;
  issued_to_email?: string;
  created_at: string;
  expires_at: string;
  status: 'active' | 'used' | 'revoked';
  used_by?: string;
  used_at?: string;
}

export interface SystemStatus {
  is_initialized: boolean;
  active_controllers_count: number;
  total_users_count: number;
  initialization_timestamp?: string;
  root_controller_name?: string;
}

export type ComplianceStatus = 'compliant' | 'violation' | 'pending';
export type SeverityLevel = 'major' | 'minor';

export interface RuleDefinition {
  key: string;
  label: string;
  clause: string;
  legalActSection: string;
  description: string;
  severity: SeverityLevel;
  statutoryRequirement: string;
}

export interface DeclarationItem {
  id?: number | string;
  field_name: string;
  rule_clause: string;
  detected_value: string;
  is_present: boolean;
  is_compliant: boolean;
  note?: string | null;
  font_height_mm?: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface ViolationItem {
  id?: number | string;
  rule_clause: string;
  description: string;
  severity: SeverityLevel;
  legalSection?: string;
}

export interface ProductDetails {
  id?: number;
  name: string;
  category: string;
  manufacturer?: string | null;
  declared_net_quantity?: string | null;
  mrp?: string | null;
  mfg_date?: string | null;
  country_of_origin?: string | null;
  unit_sale_price?: string | null;
  consumer_care?: string | null;
  created_at?: string;
}

export interface Inspection {
  id: string; // e.g. "LM-0001"
  raw_id: number;
  product_id: number;
  product: ProductDetails;
  officer: {
    name: string;
    zone: string;
    role?: string;
    badge_number?: string;
  };
  date: string;
  status: ComplianceStatus;
  ocr_confidence: number;
  needs_info: boolean;
  missing_fields?: string[];
  declarations: DeclarationItem[];
  violations: ViolationItem[];
  image_urls: string[];
  pdp_area_cm2?: number;
  font_reading?: {
    measured_mm: number;
    required_mm: number;
    is_compliant: boolean;
  };
  notice_issued?: boolean;
}

export interface DashboardSummary {
  total_scans: number;
  compliance_rate: number;
  open_violations: number;
  pending_review: number;
  violations_by_clause: {
    clause: string;
    count: number;
    description: string;
  }[];
}

export interface BatchAuditSummary {
  drive_id: string;
  drive_name: string;
  location: string;
  officer_name: string;
  date: string;
  total_commodities: number;
  compliant_count: number;
  violation_count: number;
  pending_count: number;
  compliance_rate: number;
  flagged_rules: {
    rule_clause: string;
    description: string;
    count: number;
  }[];
  inspections: Inspection[];
}

export interface ProblemStatementAudit {
  score: number;
  status: 'passed' | 'needs_attention';
  summary: string;
  keyRequirements: {
    requirement: string;
    status: 'Satisfied' | 'Enhanced' | 'Gap Addressed';
    verdict: string;
    notes: string;
  }[];
  legalRulesCovered: {
    clause: string;
    title: string;
    coverage: string;
  }[];
}

export type EcommercePlatform = 'Amazon India' | 'Flipkart' | 'Blinkit' | 'Zepto' | 'Instamart' | 'BigBasket' | 'Other Marketplace';

export interface EcommerceDeclarationCheck {
  id: string;
  field_name: string;
  rule_clause: string;
  is_declared: boolean;
  detected_value?: string;
  location?: 'Title' | 'Specifications Table' | 'Bullet Points' | 'Image Infographic' | 'Not Found';
  is_compliant: boolean;
  severity: SeverityLevel;
  note?: string;
}

export interface EcommerceListingAudit {
  id: string;
  platform: EcommercePlatform;
  product_title: string;
  product_url?: string;
  seller_name?: string;
  seller_address?: string;
  asin_or_sku?: string;
  marketplace_entity: string;
  date_audited: string;
  auditing_officer: string;
  image_urls: string[];
  status: ComplianceStatus;
  declarations: EcommerceDeclarationCheck[];
  violations: ViolationItem[];
  image_vs_spec_discrepancy?: {
    found: boolean;
    detail: string;
  };
  interim_liability: {
    seller_liable: boolean;
    marketplace_liable: boolean;
    legal_basis: string;
  };
}
