import { describe, it, expect, beforeAll } from 'vitest';
import { getDb } from '../server/src/db/index.js';
import { seedDatabase } from '../server/src/db/seed.js';
import { LotService } from '../server/src/services/lotService.js';
import { OfferService } from '../server/src/services/offerService.js';
import { dbQueryOne } from '../server/src/db/index.js';

describe('Lot Lifecycle & Integrity Tests', () => {
  beforeAll(async () => {
    await getDb();
    await seedDatabase(true);
  });

  it('Marks lot as SOLD and rejects subsequent offers when an offer is accepted', async () => {
    // 1. Create a lot
    const lot = await LotService.createLot({
      farmer_id: 'usr_farmer_01',
      commodity: 'Onion',
      variety: 'Garwa',
      quantity_quintals: 80,
      grade: 'Grade A',
      asking_price_per_quintal: 2700,
      location_district: 'Nashik'
    });

    expect(lot.status).toBe('AVAILABLE');

    // 2. Buyer creates an offer
    const offer = await OfferService.createOffer({
      lot_id: lot.id,
      buyer_id: 'usr_buyer_01',
      seller_id: 'usr_farmer_01',
      offered_price_per_quintal: 2750,
      quantity_quintals: 80,
      delivery_terms: 'Farmgate Pickup',
      payment_terms: '100% RTGS'
    });

    expect(offer.status).toBe('PENDING');

    // 3. Farmer accepts the offer
    const { offer: acceptedOffer, transaction } = await OfferService.acceptOffer(
      offer.id,
      'usr_farmer_01',
      'Ramesh Patil',
      'farmer'
    );

    expect(acceptedOffer.status).toBe('ACCEPTED');
    expect(transaction).toBeDefined();

    // 4. Verify lot status in DB changed to SOLD
    const updatedLot = await dbQueryOne<any>(`SELECT * FROM lots WHERE id = ?`, [lot.id]);
    expect(updatedLot.status).toBe('SOLD');

    // 5. Verify that another buyer cannot place an offer on this sold lot
    await expect(
      OfferService.createOffer({
        lot_id: lot.id,
        buyer_id: 'usr_buyer_02',
        seller_id: 'usr_farmer_01',
        offered_price_per_quintal: 2800,
        quantity_quintals: 80,
        delivery_terms: 'Farmgate Pickup',
        payment_terms: '100% RTGS'
      })
    ).rejects.toThrow(/already SOLD/i);

    // 6. Verify that an FPO cannot aggregate this sold lot
    await expect(
      LotService.aggregateLots({
        fpo_id: 'usr_fpo_01',
        commodity: 'Onion',
        variety: 'Garwa',
        grade: 'Grade A',
        location_district: 'Nashik',
        asking_price_per_quintal: 2800,
        member_lot_ids: [lot.id]
      })
    ).rejects.toThrow(/already SOLD/i);
  });

  it('Marks member lots as AGGREGATED and prevents re-aggregation', async () => {
    // 1. Create two member lots
    const lotA = await LotService.createLot({
      farmer_id: 'usr_farmer_01',
      commodity: 'Tomato',
      variety: 'Hybrid Red',
      quantity_quintals: 30,
      grade: 'Grade A',
      asking_price_per_quintal: 1950,
      location_district: 'Nashik'
    });

    const lotB = await LotService.createLot({
      farmer_id: 'usr_farmer_02',
      commodity: 'Tomato',
      variety: 'Hybrid Red',
      quantity_quintals: 40,
      grade: 'Grade A',
      asking_price_per_quintal: 1950,
      location_district: 'Ahmednagar'
    });

    expect(lotA.status).toBe('AVAILABLE');
    expect(lotB.status).toBe('AVAILABLE');

    // 2. FPO aggregates both lots
    const { aggregatedLot, memberAllocations } = await LotService.aggregateLots({
      fpo_id: 'usr_fpo_01',
      commodity: 'Tomato',
      variety: 'Hybrid Red',
      grade: 'Grade A Bulk',
      location_district: 'Nashik',
      asking_price_per_quintal: 2000,
      member_lot_ids: [lotA.id, lotB.id]
    });

    expect(aggregatedLot.quantity_quintals).toBe(70);
    expect(memberAllocations).toHaveLength(2);

    // 3. Verify member lots in DB are marked AGGREGATED
    const updatedLotA = await dbQueryOne<any>(`SELECT * FROM lots WHERE id = ?`, [lotA.id]);
    const updatedLotB = await dbQueryOne<any>(`SELECT * FROM lots WHERE id = ?`, [lotB.id]);
    expect(updatedLotA.status).toBe('AGGREGATED');
    expect(updatedLotA.is_aggregated).toBe(1);
    expect(updatedLotB.status).toBe('AGGREGATED');
    expect(updatedLotB.is_aggregated).toBe(1);

    // 4. Verify that trying to re-aggregate fails
    await expect(
      LotService.aggregateLots({
        fpo_id: 'usr_fpo_01',
        commodity: 'Tomato',
        variety: 'Hybrid Red',
        grade: 'Grade A Bulk',
        location_district: 'Nashik',
        asking_price_per_quintal: 2000,
        member_lot_ids: [lotA.id]
      })
    ).rejects.toThrow(/already AGGREGATED/i);
  });
});
