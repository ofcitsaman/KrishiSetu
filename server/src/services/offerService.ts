import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { TransactionService } from './transactionService.js';

export interface OfferRecord {
  id: string;
  offer_code: string;
  lot_id: string;
  lot_number?: string;
  commodity?: string;
  variety?: string;
  requirement_id?: string;
  buyer_id: string;
  buyer_company_name?: string;
  seller_id: string;
  seller_name?: string;
  offered_price_per_quintal: number;
  quantity_quintals: number;
  delivery_terms: string;
  payment_terms: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COUNTERED' | 'EXPIRED';
  last_counter_by: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
}

export class OfferService {
  /**
   * Create an initial offer
   */
  static async createOffer(data: {
    lot_id: string;
    requirement_id?: string;
    buyer_id: string;
    seller_id: string;
    offered_price_per_quintal: number;
    quantity_quintals: number;
    delivery_terms: string;
    payment_terms: string;
    is_demo?: boolean;
  }): Promise<OfferRecord> {
    const lot = await dbQueryOne<any>(`SELECT * FROM lots WHERE id = ?`, [data.lot_id]);
    if (!lot) throw new Error('Lot not found');
    if (lot.status !== 'AVAILABLE') {
      throw new Error(`Cannot place offer: This lot is already ${lot.status}`);
    }

    const offerCode = `OFF-${Date.now().toString().slice(-6)}`;
    const id = `off_${uuidv4().substring(0, 8)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO offers (
        id, offer_code, lot_id, requirement_id, buyer_id, seller_id,
        offered_price_per_quintal, quantity_quintals, delivery_terms, payment_terms,
        status, last_counter_by, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        offerCode,
        data.lot_id,
        data.requirement_id || null,
        data.buyer_id,
        data.seller_id,
        data.offered_price_per_quintal,
        data.quantity_quintals,
        data.delivery_terms,
        data.payment_terms,
        'PENDING',
        data.buyer_id,
        data.is_demo ? 1 : 0,
        now,
        now
      ]
    );

    // Record initial history event
    const buyer = await dbQueryOne<any>(`SELECT name FROM users WHERE id = ?`, [data.buyer_id]);
    await dbRun(
      `INSERT INTO offer_history (
        id, offer_id, actor_id, actor_name, actor_role, proposed_price, proposed_quantity, notes, action, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        id,
        data.buyer_id,
        buyer?.name || 'Buyer',
        'buyer',
        data.offered_price_per_quintal,
        data.quantity_quintals,
        `Initial offer placed for ${data.quantity_quintals} q @ ₹${data.offered_price_per_quintal}/q`,
        'CREATE_OFFER',
        now
      ]
    );

    return (await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [id]))!;
  }

  /**
   * Submit a counter-offer
   */
  static async counterOffer(data: {
    offer_id: string;
    actor_id: string;
    actor_name: string;
    actor_role: string;
    proposed_price: number;
    proposed_quantity?: number;
    notes?: string;
  }): Promise<OfferRecord> {
    const offer = await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [data.offer_id]);
    if (!offer) throw new Error('Offer not found');

    const now = new Date().toISOString();
    const qty = data.proposed_quantity || offer.quantity_quintals;

    await dbRun(
      `UPDATE offers SET 
        offered_price_per_quintal = ?,
        quantity_quintals = ?,
        status = 'COUNTERED',
        last_counter_by = ?,
        updated_at = ?
       WHERE id = ?`,
      [data.proposed_price, qty, data.actor_id, now, data.offer_id]
    );

    // Record in offer history
    await dbRun(
      `INSERT INTO offer_history (
        id, offer_id, actor_id, actor_name, actor_role, proposed_price, proposed_quantity, notes, action, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        data.offer_id,
        data.actor_id,
        data.actor_name,
        data.actor_role,
        data.proposed_price,
        qty,
        data.notes || `Counter-offer of ₹${data.proposed_price}/q submitted`,
        'COUNTER_OFFER',
        now
      ]
    );

    return (await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [data.offer_id]))!;
  }

  /**
   * Accept an offer and automatically initiate transaction
   */
  static async acceptOffer(offerId: string, actorId: string, actorName: string, actorRole: string): Promise<{ offer: OfferRecord; transaction: any }> {
    const offer = await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [offerId]);
    if (!offer) throw new Error('Offer not found');

    const now = new Date().toISOString();

    // Check underlying lot availability
    const lot = await dbQueryOne<any>(`SELECT * FROM lots WHERE id = ?`, [offer.lot_id]);
    if (lot && lot.status !== 'AVAILABLE') {
      throw new Error(`Cannot accept offer: Lot is already ${lot.status}`);
    }

    await dbRun(`UPDATE offers SET status = 'ACCEPTED', updated_at = ? WHERE id = ?`, [now, offerId]);

    // Mark underlying lot as SOLD
    await dbRun(`UPDATE lots SET status = 'SOLD' WHERE id = ?`, [offer.lot_id]);

    // Invalidate/expire other competing offers on this lot
    await dbRun(
      `UPDATE offers SET status = 'EXPIRED', updated_at = ? 
       WHERE lot_id = ? AND id != ? AND status IN ('PENDING', 'COUNTERED')`,
      [now, offer.lot_id, offerId]
    );

    // Record history
    await dbRun(
      `INSERT INTO offer_history (
        id, offer_id, actor_id, actor_name, actor_role, proposed_price, proposed_quantity, notes, action, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        offerId,
        actorId,
        actorName,
        actorRole,
        offer.offered_price_per_quintal,
        offer.quantity_quintals,
        'Offer accepted. Generating formal transaction agreement. Lot marked as SOLD.',
        'ACCEPT_OFFER',
        now
      ]
    );

    // Create formal transaction
    const transaction = await TransactionService.createTransactionFromOffer(offer, actorId, actorName);

    const updatedOffer = (await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [offerId]))!;
    return { offer: updatedOffer, transaction };
  }

  /**
   * Reject an offer
   */
  static async rejectOffer(offerId: string, actorId: string, actorName: string, actorRole: string, reason?: string): Promise<OfferRecord> {
    const offer = await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [offerId]);
    if (!offer) throw new Error('Offer not found');

    const now = new Date().toISOString();
    await dbRun(`UPDATE offers SET status = 'REJECTED', updated_at = ? WHERE id = ?`, [now, offerId]);

    await dbRun(
      `INSERT INTO offer_history (
        id, offer_id, actor_id, actor_name, actor_role, proposed_price, proposed_quantity, notes, action, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        offerId,
        actorId,
        actorName,
        actorRole,
        offer.offered_price_per_quintal,
        offer.quantity_quintals,
        reason || 'Offer rejected by counterparty',
        'REJECT_OFFER',
        now
      ]
    );

    return (await dbQueryOne<OfferRecord>(`SELECT * FROM offers WHERE id = ?`, [offerId]))!;
  }

  /**
   * Get offers with negotiation history
   */
  static async getOffers(options: { userId?: string; lotId?: string; status?: string } = {}): Promise<any[]> {
    let sql = `
      SELECT o.*, 
             l.lot_number, l.commodity, l.variety, l.location_district as seller_district,
             b.company_name as buyer_company_name,
             u_seller.name as seller_name
      FROM offers o
      JOIN lots l ON o.lot_id = l.id
      JOIN buyers b ON o.buyer_id = b.user_id
      JOIN users u_seller ON o.seller_id = u_seller.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.userId) {
      sql += ` AND (o.buyer_id = ? OR o.seller_id = ?)`;
      params.push(options.userId, options.userId);
    }
    if (options.lotId) {
      sql += ` AND o.lot_id = ?`;
      params.push(options.lotId);
    }
    if (options.status) {
      sql += ` AND o.status = ?`;
      params.push(options.status);
    }

    sql += ` ORDER BY o.updated_at DESC`;
    const offers = await dbQuery(sql, params);

    // Attach history
    for (const off of offers) {
      off.history = await dbQuery(
        `SELECT * FROM offer_history WHERE offer_id = ? ORDER BY created_at ASC`,
        [off.id]
      );
    }

    return offers;
  }
}
