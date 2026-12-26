import { IMarketDataProvider, NormalizedMarketPrice, ProviderHealth } from './BaseProvider.js';
import { CONFIG } from '../config/env.js';

export class ENAMProvider implements IMarketDataProvider {
  name = 'National Agriculture Market (e-NAM)';
  sourceUrl = CONFIG.ENAM_PORTAL_URL;

  private health: ProviderHealth = {
    name: 'National Agriculture Market (e-NAM)',
    status: 'INTEGRATION_PENDING',
    endpoint: CONFIG.ENAM_PORTAL_URL,
    lastSuccessfulFetch: null,
    lastRecordCount: 0,
    lastError: 'Direct programmatic REST access requires enterprise MOU / National Agriculture Portal credential approval.',
    responseTimeMs: 0,
    freshnessStatus: 'UNAVAILABLE'
  };

  async fetchMarketPrices(): Promise<{
    prices: NormalizedMarketPrice[];
    health: ProviderHealth;
  }> {
    return {
      prices: [],
      health: { ...this.health }
    };
  }

  async getHealth(): Promise<ProviderHealth> {
    return { ...this.health };
  }
}
