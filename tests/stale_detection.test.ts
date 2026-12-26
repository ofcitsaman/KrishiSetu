import { describe, it, expect } from 'vitest';
import { MarketService } from '../server/src/services/marketService.js';
import { dbRun, getDb } from '../server/src/db/index.js';
import { seedDatabase } from '../server/src/db/seed.js';
import { v4 as uuidv4 } from 'uuid';

describe('Stale Data Detection Policy (Rule 36)', () => {
  it('Correctly classifies market price records older than 36 hours as STALE', async () => {
    await getDb();
    await seedDatabase();

    // Insert an old market price record (retrieved 48 hours ago) with unique ID
    const testId = `price_stale_${uuidv4().substring(0, 8)}`;
    const oldTimestamp = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    await dbRun(
      `INSERT OR REPLACE INTO market_prices (
        id, market_id, market_name, district, state, commodity, variety, grade,
        arrival_date, min_price, max_price, modal_price, source_name, source_url,
        retrieved_at, freshness_status, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        testId,
        'apmc_nashik',
        'Nashik APMC',
        'Nashik',
        'Maharashtra',
        'StaleTestCommodity',
        'FAQ',
        'FAQ',
        '2026-08-20',
        2500,
        2800,
        2650,
        'data.gov.in',
        'https://data.gov.in',
        oldTimestamp,
        'LIVE',
        1
      ]
    );

    const results = await MarketService.getMarketPrices({ commodity: 'StaleTestCommodity', includeDemo: true });
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].freshness_status).toBe('STALE');
  });
});
