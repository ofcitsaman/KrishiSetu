export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'farmer' | 'buyer' | 'fpo' | 'admin';
  preferred_language: 'en' | 'mr' | 'hi';
  profile?: any;
}

export interface MarketPrice {
  id: string;
  market_id: string;
  market_name: string;
  district: string;
  state: string;
  commodity: string;
  variety: string;
  grade: string;
  arrival_date: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  arrivals_tonnes?: number;
  source_name: string;
  source_url: string;
  source_record_id?: string;
  retrieved_at: string;
  freshness_status: 'LIVE' | 'STALE' | 'UNAVAILABLE';
  is_demo: number;
}

export interface CropLot {
  id: string;
  lot_number: string;
  farmer_id: string;
  farmer_name?: string;
  farmer_phone?: string;
  commodity: string;
  variety: string;
  quantity_quintals: number;
  grade: string;
  moisture_pct?: number;
  quality_notes?: string;
  storage_available: number;
  harvest_date?: string;
  available_from: string;
  asking_price_per_quintal: number;
  location_district: string;
  location_lat?: number;
  location_lon?: number;
  status: 'AVAILABLE' | 'MATCHED' | 'IN_TRANSACTION' | 'SOLD' | 'CANCELLED' | 'AGGREGATED';
  is_aggregated: number;
  is_demo: number;
  created_at: string;
}

export interface BuyerRequirement {
  id: string;
  requirement_code: string;
  buyer_id: string;
  buyer_company_name: string;
  buyer_verification_status: 'UNVERIFIED' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'VERIFICATION_EXPIRED' | 'SUSPENDED';
  buyer_trust_score: number | null;
  commodity: string;
  variety: string;
  min_quantity: number;
  max_quantity: number;
  grade_required: string;
  max_price_per_quintal: number;
  delivery_district: string;
  delivery_lat: number;
  delivery_lon: number;
  delivery_deadline: string;
  payment_terms: string;
  logistics_by: 'BUYER' | 'SELLER';
  status: 'OPEN' | 'FULFILLED' | 'EXPIRED';
  is_demo: number;
  created_at: string;
}

export interface MatchResult {
  requirement: BuyerRequirement;
  matchScorePct: number;
  subScores: {
    cropScorePct: number;
    varietyScorePct: number;
    gradeScorePct: number;
    quantityScorePct: number;
    distanceScorePct: number;
    priceScorePct: number;
  };
  distanceKm: number;
  formulaExplanation: string;
  isCompatible: boolean;
}

export interface OpportunityOption {
  type: 'APMC_MARKET' | 'DIRECT_BUYER';
  opportunityId: string;
  name: string;
  location: string;
  distanceKm: number;
  travelTimeHours: number;
  quotedPricePerQuintal: number;
  grossAmount: number;
  deductions: {
    transportCost: number;
    transportSource: string;
    loadingUnloadingCost: number;
    mandiCessCost: number;
    storageCost: number;
    otherDeductions: number;
    totalDeductions: number;
  };
  netRealisationTotal: number;
  netRealisationPerQuintal: number;
  paymentTerms: string;
  verificationBadge: string;
  trustScore: number | null;
  provenance: {
    sourceName: string;
    sourceUrl: string;
    retrievedAt: string;
    isOfficial: boolean;
    freshnessStatus: string;
  };
  rankingReason: string;
  isDemo: boolean;
}

export interface OfferHistoryItem {
  id: string;
  offer_id: string;
  actor_id: string;
  actor_name: string;
  actor_role: string;
  proposed_price: number;
  proposed_quantity: number;
  notes?: string;
  action: string;
  created_at: string;
}

export interface Offer {
  id: string;
  offer_code: string;
  lot_id: string;
  lot_number?: string;
  commodity?: string;
  variety?: string;
  requirement_id?: string;
  buyer_id: string;
  buyer_company_name?: string;
  seller_id: string;
  seller_name?: string;
  seller_district?: string;
  offered_price_per_quintal: number;
  quantity_quintals: number;
  delivery_terms: string;
  payment_terms: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COUNTERED' | 'EXPIRED';
  last_counter_by: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
  history?: OfferHistoryItem[];
}

export interface TransactionEvent {
  id: string;
  transaction_id: string;
  actor_id: string;
  actor_name: string;
  event_type: string;
  previous_status?: string;
  new_status: string;
  metadata?: string;
  timestamp: string;
}

export type TransactionStatus =
  | 'ACCEPTED'
  | 'LOGISTICS_PENDING'
  | 'LOGISTICS_ASSIGNED'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'WEIGHED_AND_GRADED'
  | 'INVOICE_GENERATED'
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'CANCELLED';

export interface Transaction {
  id: string;
  transaction_code: string;
  offer_id: string;
  lot_id: string;
  lot_number?: string;
  commodity?: string;
  variety?: string;
  farmer_id: string;
  farmer_name?: string;
  seller_id?: string;
  seller_name?: string;
  seller_district?: string;
  buyer_id: string;
  buyer_name?: string;
  buyer_company_name?: string;
  agreed_price_per_quintal: number;
  quantity_quintals: number;
  gross_amount: number;
  transport_cost: number;
  other_costs: number;
  net_realisation: number;
  status: TransactionStatus;
  payment_status: 'PENDING' | 'INITIATED' | 'PAID' | 'FAILED' | 'DISPUTED';
  payment_reference?: string;
  payment_date?: string;
  dispatch_date?: string;
  delivery_date?: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
  events?: TransactionEvent[];
}

export interface Grievance {
  id: string;
  grievance_code: string;
  transaction_id: string;
  transaction_code?: string;
  raised_by_id: string;
  raised_by_name?: string;
  raised_by_role: string;
  dispute_type:
    | 'PAYMENT_DISPUTE'
    | 'QUALITY_DISPUTE'
    | 'QUANTITY_DISPUTE'
    | 'DELAYED_DELIVERY'
    | 'TRANSPORT_ISSUE'
    | 'SELLER_ISSUE'
    | 'BUYER_ISSUE'
    | 'OTHER';
  description: string;
  evidence_notes?: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'ACTION_REQUIRED' | 'RESOLVED' | 'REJECTED';
  resolution_notes?: string;
  resolved_by?: string;
  resolved_at?: string;
  is_demo: number;
  created_at: string;
}

export interface WeatherData {
  district: string;
  temperatureC: number;
  windSpeedKmH: number;
  weatherCode: number;
  conditionDescription: string;
  forecast: Array<{
    date: string;
    maxTempC: number;
    minTempC: number;
    precipitationMm: number;
    rainRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  }>;
  source: string;
  retrievedAt: string;
}

export interface ProviderHealth {
  name: string;
  status: 'CONNECTED' | 'DEGRADED' | 'UNAVAILABLE' | 'RATE_LIMITED' | 'INTEGRATION_PENDING';
  endpoint: string;
  lastSuccessfulFetch: string | null;
  lastRecordCount: number;
  lastError: string | null;
  responseTimeMs: number;
  freshnessStatus: 'LIVE' | 'STALE' | 'UNAVAILABLE';
}
