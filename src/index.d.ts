export interface ValidateRequest {
  /** IFSC, 11 characters, for an Indian branch. */
  ifsc?: string;
  /** IBAN, up to 34 characters. */
  iban?: string;
  /** BIC, 8 or 11 characters. */
  bic?: string;
  /** ABA routing number, 9 digits, US. */
  aba_routing?: string;
  /** UK sort code, 6 digits, with or without hyphens. */
  sort_code?: string;
  /** Account number, used with sort_code. */
  account_number?: string;
  /** ISO 4217 currency, for example "INR" or "EUR". */
  currency?: string;
  /** ISO 3166-1 alpha-2 destination country. */
  destination_country?: string;
  /** Amount in minor units: paise for INR, cents for USD and EUR. */
  amount_minor?: number;
}

export interface RailFlag {
  supported: boolean;
  /** What the verdict rests on, for example "ifsc_flags". */
  basis: string;
  note?: string;
}

export interface Institution {
  name: string;
  branch?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  country?: string | null;
  micr?: string | null;
  is_sublet?: boolean;
  parent_bank_code?: string | null;
  source?: string;
}

export interface DataSource {
  source: string;
  release: string;
  effective: string;
  age_days: number;
}

export interface Warning {
  code: string;
  message: string;
  meta?: Record<string, unknown>;
}

export interface Verdict {
  request_id: string;
  /** The identifier is well formed, and where a source exists, the institution is listed for a scheme. */
  valid: boolean;
  resolvable: boolean;
  identifier_type: string;
  checksum_passed: boolean | null;
  checksum_algorithm: string;
  institution: Institution | null;
  institution_source: string | null;
  supported_rails: Partial<Record<'neft' | 'rtgs' | 'imps' | 'upi' | 'sepa' | 'sepa_instant' | 'swift_wire' | 'ach', RailFlag>>;
  recommended_rail: string | null;
  recommendation_reason: string | null;
  recommendation_confidence: string | null;
  validation_errors: string[];
  warnings: Warning[];
  data_as_of: string;
  data_age_days: number;
  data_sources: DataSource[];
  degraded: boolean;
  api: {
    version: string;
    free_endpoint: boolean;
    note: string;
  };
}

export interface DataSourcesResponse {
  sources: DataSource[];
  not_held: Array<{ source: string; name: string; release?: string; effective?: string; reason: string }>;
  staleness_threshold_days: number;
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  time: string;
}

export interface PayRailOptions {
  baseUrl?: string;
  apiKey?: string;
  fetch?: typeof fetch;
}

export declare class PayRailError extends Error {
  status?: number;
  body?: unknown;
  constructor(message: string, options?: { status?: number; body?: unknown });
}

export declare class PayRail {
  constructor(options?: PayRailOptions);
  validate(input: ValidateRequest): Promise<Verdict>;
  dataSources(): Promise<DataSourcesResponse>;
  health(): Promise<HealthResponse>;
}

export default PayRail;
