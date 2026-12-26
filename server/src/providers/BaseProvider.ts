export interface NormalizedMarketPrice {
  id: string;
  market_id: string;
  market_name: string;
  district: string;
  state: string;
  commodity: string;
  variety: string;
  grade: string;
  arrival_date: string; // YYYY-MM-DD or DD/MM/YYYY
  min_price: number; // ₹ / quintal
  max_price: number; // ₹ / quintal
  modal_price: number; // ₹ / quintal
  arrivals_tonnes?: number;
  source_name: string;
  source_url: string;
  source_record_id?: string;
  retrieved_at: string; // ISO 8601
  freshness_status: 'LIVE' | 'STALE' | 'UNAVAILABLE';
  is_demo: number;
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

export interface IMarketDataProvider {
  name: string;
  sourceUrl: string;
  fetchMarketPrices(filters?: { state?: string; district?: string; commodity?: string; limit?: number }): Promise<{
    prices: NormalizedMarketPrice[];
    health: ProviderHealth;
  }>;
  getHealth(): Promise<ProviderHealth>;
}
