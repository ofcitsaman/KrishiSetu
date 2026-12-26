import { describe, it, expect } from 'vitest';
import { MarketService } from '../server/src/services/marketService.js';
import { getDb } from '../server/src/db/index.js';
import { seedDatabase } from '../server/src/db/seed.js';

describe('Data Provenance & Citation Integrity', () => {
  it('Every returned market price record contains valid provenance fields', async () => {
    await getDb();
    await seedDatabase();

    const prices = await MarketService.getMarketPrices({ includeDemo: true });

    for (const p of prices) {
      expect(p.source_name).toBeDefined();
      expect(typeof p.source_name).toBe('string');
      expect(p.source_name.length).toBeGreaterThan(0);

      expect(p.source_url).toBeDefined();
      expect(p.source_url).toMatch(/^https?:\/\//);

      expect(p.retrieved_at).toBeDefined();
      expect(new Date(p.retrieved_at).getTime()).not.toBeNaN();

      expect(p.arrival_date).toBeDefined();
      expect(p.freshness_status).toBeDefined();
      expect(['LIVE', 'STALE', 'UNAVAILABLE']).toContain(p.freshness_status);
    }
  });
});
