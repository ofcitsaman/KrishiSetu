import { describe, it, expect } from 'vitest';
import { RealisationService } from '../server/src/services/realisationService.js';
import { getDb } from '../server/src/db/index.js';
import { seedDatabase } from '../server/src/db/seed.js';

describe('Net Realisation Calculation Engine', () => {
  it('Correctly calculates gross value, deductions, and net realization', async () => {
    await getDb();
    await seedDatabase();

    const result = await RealisationService.calculateBestOpportunities({
      commodity: 'Onion',
      quantityQuintals: 50,
      originDistrict: 'Nashik',
      originLat: 20.1685,
      originLon: 73.9856,
      askingPricePerQuintal: 2800,
      storageDays: 0,
      customTransportQuote: 1500,
      loadingRatePerQuintal: 15,
      includeDemo: true
    });

    expect(result.opportunities.length).toBeGreaterThan(0);

    const firstOpp = result.opportunities[0];
    const gross = firstOpp.quotedPricePerQuintal * 50;
    const loading = 15 * 50; // 750
    const cess = firstOpp.deductions.mandiCessCost;
    const transport = firstOpp.deductions.transportCost;
    const expectedDeductions = transport + loading + cess;
    const expectedNet = gross - expectedDeductions;

    expect(firstOpp.grossAmount).toBe(gross);
    expect(firstOpp.deductions.totalDeductions).toBe(expectedDeductions);
    expect(firstOpp.netRealisationTotal).toBe(expectedNet);
    expect(firstOpp.netRealisationPerQuintal).toBe(Math.round((expectedNet / 50) * 10) / 10);
    expect(result.calculationDisclaimer).toContain('Calculated estimate');
  });

  it('Correctly evaluates storage economics when storage days are specified', async () => {
    const result = await RealisationService.calculateBestOpportunities({
      commodity: 'Onion',
      quantityQuintals: 80,
      originDistrict: 'Nashik',
      storageDays: 30,
      includeDemo: true
    });

    expect(result.storageEconomics).toBeDefined();
    expect(result.storageEconomics?.storageDurationDays).toBe(30);
    // 30 days * 2.5/q/day * 80q = 6000
    expect(result.storageEconomics?.totalStorageCost).toBe(6000);
  });
});
