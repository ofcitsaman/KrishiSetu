import { describe, it, expect } from 'vitest';
import { MatchingEngine, LotMatchInput, BuyerRequirementRecord } from '../server/src/services/matchingEngine.js';

describe('Deterministic Buyer Matching Engine', () => {
  const sampleLot: LotMatchInput = {
    id: 'test_lot_1',
    lot_number: 'LOT-TEST-01',
    farmer_id: 'farmer_1',
    commodity: 'Onion',
    variety: 'Garwa (Red Onion)',
    quantity_quintals: 80,
    grade: 'Grade A (FAQ)',
    asking_price_per_quintal: 2750,
    location_district: 'Nashik',
    location_lat: 20.1685,
    location_lon: 73.9856
  };

  const matchingRequirement: BuyerRequirementRecord = {
    id: 'test_req_1',
    requirement_code: 'REQ-TEST-01',
    buyer_id: 'buyer_1',
    buyer_company_name: 'MahaAgri Exports',
    buyer_verification_status: 'VERIFIED',
    buyer_trust_score: 95,
    commodity: 'Onion',
    variety: 'Garwa (Red Onion)',
    min_quantity: 50,
    max_quantity: 200,
    grade_required: 'Grade A (FAQ)',
    max_price_per_quintal: 2850,
    delivery_district: 'Nashik',
    delivery_lat: 19.9975,
    delivery_lon: 73.7898,
    delivery_deadline: '2026-08-30',
    payment_terms: '100% RTGS',
    logistics_by: 'BUYER',
    is_demo: 0
  };

  const incompatibleRequirement: BuyerRequirementRecord = {
    ...matchingRequirement,
    id: 'test_req_2',
    commodity: 'Wheat',
    variety: 'Lokwan'
  };

  it('Calculates high compatibility score for matching crop, variety, grade, and price', () => {
    const result = MatchingEngine.calculateCompatibility(sampleLot, matchingRequirement);

    expect(result.isCompatible).toBe(true);
    expect(result.subScores.cropScorePct).toBe(100);
    expect(result.subScores.varietyScorePct).toBe(100);
    expect(result.subScores.gradeScorePct).toBe(100);
    expect(result.subScores.quantityScorePct).toBe(100);
    expect(result.subScores.priceScorePct).toBe(100);
    expect(result.matchScorePct).toBeGreaterThanOrEqual(95);
    expect(result.formulaExplanation).toContain('Formula:');
  });

  it('Rejects incompatible commodity match (Crop Compatibility = 0)', () => {
    const result = MatchingEngine.calculateCompatibility(sampleLot, incompatibleRequirement);

    expect(result.isCompatible).toBe(false);
    expect(result.subScores.cropScorePct).toBe(0);
  });
});
