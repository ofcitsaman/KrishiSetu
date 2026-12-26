import { IMarketDataProvider, NormalizedMarketPrice, ProviderHealth } from './BaseProvider.js';
import { CONFIG } from '../config/env.js';
import { v4 as uuidv4 } from 'uuid';

interface CacheEntry {
  timestamp: number;
  data: NormalizedMarketPrice[];
}

export class DataGovInAgmarknetProvider implements IMarketDataProvider {
  name = 'data.gov.in (Agmarknet Daily Mandi API)';
  sourceUrl = 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';

  // Allow tests and alternative deployments to inject a key without mutating
  // process-wide environment variables. Production defaults to server config.
  constructor(private readonly apiKey: string = CONFIG.DATA_GOV_IN_API_KEY) {}

  private cache: Map<string, CacheEntry> = new Map();
  private cacheTTLMs = 15 * 60 * 1000; // 15 minutes cache to respect OGD rate limits
  private lastHealth: ProviderHealth = {
    name: 'data.gov.in (Agmarknet)',
    status: 'CONNECTED',
    endpoint: `https://api.data.gov.in/resource/${CONFIG.DATA_GOV_IN_RESOURCE_ID}`,
    lastSuccessfulFetch: null,
    lastRecordCount: 0,
    lastError: null,
    responseTimeMs: 0,
    freshnessStatus: 'LIVE'
  };

  async fetchMarketPrices(filters?: { state?: string; district?: string; commodity?: string; limit?: number }): Promise<{
    prices: NormalizedMarketPrice[];
    health: ProviderHealth;
  }> {
    const startTime = Date.now();
    const cacheKey = JSON.stringify(filters || {});

    // A personal OGD API key is optional for local development. Do not send an
    // unauthenticated request with an empty api-key parameter.
    if (!this.apiKey.trim()) {
      this.lastHealth = {
        ...this.lastHealth,
        status: 'UNAVAILABLE',
        lastError: 'DATA_GOV_IN_API_KEY is not configured. Add it to server/.env to enable live Agmarknet data.',
        responseTimeMs: Date.now() - startTime,
        freshnessStatus: this.lastHealth.lastSuccessfulFetch ? 'STALE' : 'UNAVAILABLE'
      };
      return { prices: [], health: { ...this.lastHealth } };
    }

    // Check in-memory cache first to avoid 429 rate limits
    const cached = this.cache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < this.cacheTTLMs)) {
      this.lastHealth.responseTimeMs = Date.now() - startTime;
      return {
        prices: cached.data,
        health: { ...this.lastHealth }
      };
    }

    try {
      const url = new URL(`https://api.data.gov.in/resource/${CONFIG.DATA_GOV_IN_RESOURCE_ID}`);
      url.searchParams.append('api-key', this.apiKey);
      url.searchParams.append('format', 'json');
      url.searchParams.append('limit', String(filters?.limit || 100));

      if (filters?.state) {
        url.searchParams.append('filters[state]', filters.state);
      }
      if (filters?.commodity) {
        url.searchParams.append('filters[commodity]', filters.commodity);
      }
      if (filters?.district) {
        url.searchParams.append('filters[district]', filters.district);
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'KrishiSetu-Platform/1.0',
          'Accept': 'application/json'
        }
      });
      clearTimeout(timeoutId);

      const responseTime = Date.now() - startTime;

      if (!response.ok) {
        if (response.status === 429) {
          this.lastHealth = {
            ...this.lastHealth,
            status: 'RATE_LIMITED',
            lastError: 'HTTP 429: Too Many Requests on data.gov.in public endpoint. Backing off.',
            responseTimeMs: responseTime,
            freshnessStatus: this.lastHealth.lastSuccessfulFetch ? 'STALE' : 'UNAVAILABLE'
          };
        } else {
          this.lastHealth = {
            ...this.lastHealth,
            status: 'DEGRADED',
            lastError: `HTTP Error ${response.status}: ${response.statusText}`,
            responseTimeMs: responseTime,
            freshnessStatus: this.lastHealth.lastSuccessfulFetch ? 'STALE' : 'UNAVAILABLE'
          };
        }

        // Return cached if available, otherwise empty array with truthful health status
        return {
          prices: cached?.data || [],
          health: { ...this.lastHealth }
        };
      }

      const json = await response.json();
      const rawRecords: any[] = json.records || [];
      const normalizedPrices: NormalizedMarketPrice[] = [];
      const retrievedAt = new Date().toISOString();

      for (const rec of rawRecords) {
        const minPrice = parseFloat(rec.min_price || rec.Min_Price || '0');
        const maxPrice = parseFloat(rec.max_price || rec.Max_Price || '0');
        const modalPrice = parseFloat(rec.modal_price || rec.Modal_Price || '0');

        // Discard invalid / impossible prices (Quality check)
        if (modalPrice <= 0 && minPrice <= 0 && maxPrice <= 0) {
          continue;
        }

        const marketName = String(rec.market || rec.Market || 'Unknown APMC');
        const district = String(rec.district || rec.District || 'Maharashtra');
        const state = String(rec.state || rec.State || 'Maharashtra');
        const commodity = String(rec.commodity || rec.Commodity || '');
        const variety = String(rec.variety || rec.Variety || 'Local / FAQ');
        const grade = String(rec.grade || rec.Grade || 'FAQ');
        const arrivalDate = String(rec.arrival_date || rec.Arrival_Date || new Date().toISOString().split('T')[0]);

        normalizedPrices.push({
          id: `price_ogd_${uuidv4().substring(0, 8)}`,
          market_id: `apmc_${marketName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          market_name: marketName,
          district: district,
          state: state,
          commodity: commodity,
          variety: variety,
          grade: grade,
          arrival_date: arrivalDate,
          min_price: minPrice,
          max_price: maxPrice,
          modal_price: modalPrice || ((minPrice + maxPrice) / 2),
          arrivals_tonnes: rec.arrivals ? parseFloat(rec.arrivals) : undefined,
          source_name: this.name,
          source_url: this.sourceUrl,
          source_record_id: rec.id ? String(rec.id) : undefined,
          retrieved_at: retrievedAt,
          freshness_status: 'LIVE',
          is_demo: 0
        });
      }

      // Update Health
      this.lastHealth = {
        name: 'data.gov.in (Agmarknet)',
        status: 'CONNECTED',
        endpoint: `https://api.data.gov.in/resource/${CONFIG.DATA_GOV_IN_RESOURCE_ID}`,
        lastSuccessfulFetch: retrievedAt,
        lastRecordCount: normalizedPrices.length,
        lastError: null,
        responseTimeMs: responseTime,
        freshnessStatus: 'LIVE'
      };

      // Store in Cache
      this.cache.set(cacheKey, {
        timestamp: Date.now(),
        data: normalizedPrices
      });

      return {
        prices: normalizedPrices,
        health: { ...this.lastHealth }
      };

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      this.lastHealth = {
        ...this.lastHealth,
        status: 'UNAVAILABLE',
        lastError: error?.name === 'AbortError' ? 'Connection timed out after 8000ms' : (error?.message || 'Network error connecting to data.gov.in'),
        responseTimeMs: responseTime,
        freshnessStatus: this.lastHealth.lastSuccessfulFetch ? 'STALE' : 'UNAVAILABLE'
      };

      return {
        prices: cached?.data || [],
        health: { ...this.lastHealth }
      };
    }
  }

  async getHealth(): Promise<ProviderHealth> {
    return { ...this.lastHealth };
  }
}
