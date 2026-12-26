import { describe, it, expect } from 'vitest';
import { TransactionService } from '../server/src/services/transactionService.js';
import { OfferService } from '../server/src/services/offerService.js';
import { LotService } from '../server/src/services/lotService.js';
import { getDb } from '../server/src/db/index.js';
import { seedDatabase } from '../server/src/db/seed.js';

describe('11-Step Transaction Lifecycle State Machine', () => {
  it('Transitions cleanly through offer acceptance, dispatch, delivery, and payment', async () => {
    await getDb();
    await seedDatabase();

    // 1. Create Lot
    const lot = await LotService.createLot({
      farmer_id: 'usr_farmer_01',
      commodity: 'Onion',
      variety: 'Garwa',
      quantity_quintals: 40,
      grade: 'Grade A',
      asking_price_per_quintal: 2700,
      location_district: 'Nashik',
      is_demo: true
    });

    // 2. Create Offer
    const offer = await OfferService.createOffer({
      lot_id: lot.id,
      buyer_id: 'usr_buyer_01',
      seller_id: 'usr_farmer_01',
      offered_price_per_quintal: 2700,
      quantity_quintals: 40,
      delivery_terms: 'Buyer Pickup',
      payment_terms: 'RTGS on delivery',
      is_demo: true
    });
    expect(offer.status).toBe('PENDING');

    // 3. Accept Offer -> Transaction Generated
    const { transaction } = await OfferService.acceptOffer(
      offer.id,
      'usr_farmer_01',
      'Ramesh Patil',
      'farmer'
    );
    expect(transaction.status).toBe('ACCEPTED');

    // 4. Advance to DISPATCHED
    const dispatchedTxn = await TransactionService.updateStatus({
      transactionId: transaction.id,
      newStatus: 'DISPATCHED',
      actorId: 'usr_farmer_01',
      actorName: 'Ramesh Patil',
      notes: 'Truck loaded and dispatched'
    });
    expect(dispatchedTxn.status).toBe('DISPATCHED');
    expect(dispatchedTxn.dispatch_date).toBeDefined();

    // 5. Advance to DELIVERED
    const deliveredTxn = await TransactionService.updateStatus({
      transactionId: transaction.id,
      newStatus: 'DELIVERED',
      actorId: 'usr_buyer_01',
      actorName: 'MahaAgri Officer',
      notes: 'Weighbridge slip verified'
    });
    expect(deliveredTxn.status).toBe('DELIVERED');

    // 6. Record Payment
    const paidTxn = await TransactionService.recordPayment({
      transactionId: transaction.id,
      paymentReference: 'RTGS-TEST-998822',
      actorId: 'usr_buyer_01',
      actorName: 'MahaAgri Officer',
      paymentStatus: 'PAID'
    });
    expect(paidTxn.payment_status).toBe('PAID');
    expect(paidTxn.status).toBe('PAID');

    // 7. Verify Event Audit Trail
    const events = await TransactionService.getTransactions({ userId: 'usr_farmer_01' });
    const matchingEvents = events.find(t => t.id === transaction.id)?.events;
    expect(matchingEvents).toBeDefined();
    expect(matchingEvents!.length).toBeGreaterThanOrEqual(4);
  });
});
