import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataGovInAgmarknetProvider } from '../server/src/providers/DataGovInAgmarknetProvider.js';
import { GroundedAssistantService } from '../server/src/services/groundedAssistantService.js';
import { getDb } from '../server/src/db/index.js';
import { seedDatabase } from '../server/src/db/seed.js';

afterEach(() => {
  // Restore fetch after every test, including when an assertion fails.
  vi.unstubAllGlobals();
});

describe('Zero Fake Data Guarantee (Mandatory Test)', () => {
  it('When live market API fails or rate-limits, provider NEVER returns fabricated fake prices', async () => {
    const provider = new DataGovInAgmarknetProvider('test-only-api-key');

    // Mock global fetch to simulate an upstream network failure.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Simulated upstream network down on data.gov.in')));

    const result = await provider.fetchMarketPrices({ commodity: 'NonExistentCropTest' });

    // Assertions: Zero fake prices generated
    expect(result.prices).toHaveLength(0);
    expect(result.health.status).toBe('UNAVAILABLE');
    expect(result.health.lastError).toContain('Simulated upstream network down');
    expect(result.health.freshnessStatus).toBe('UNAVAILABLE');
  });

  it('When live market API returns HTTP 429 (Rate Limit), provider returns RATE_LIMITED status without fake numbers', async () => {
    const provider = new DataGovInAgmarknetProvider('test-only-api-key');

    const mockedFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
      json: async () => ({ message: 'Rate limited' })
    } as any);

    vi.stubGlobal('fetch', mockedFetch);

    const result = await provider.fetchMarketPrices({ commodity: 'TestCrop' });

    expect(result.health.status).toBe('RATE_LIMITED');
    expect(result.prices).toHaveLength(0);
  });

  it('Grounded Assistant states live data is unavailable instead of hallucinating values for unrecorded crops', async () => {
    await getDb();
    await seedDatabase();

    const response = await GroundedAssistantService.query('What is the price of Dragonfruit in Latur today?', 'en');

    expect(response.retrievalSuccess).toBe(false);
    expect(response.answer).toContain('unavailable');
    expect(response.citations).toHaveLength(0);
  });
});
