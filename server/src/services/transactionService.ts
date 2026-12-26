import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { OfferRecord } from './offerService.js';

export type TransactionStatus =
  | 'OFFERED'
  | 'COUNTERED'
  | 'ACCEPTED'
  | 'LOGISTICS_PENDING'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'DISPUTED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface TransactionRecord {
  id: string;
  transaction_code: string;
  offer_id: string;
  lot_id: string;
  lot_number?: string;
  commodity?: string;
  variety?: string;
  buyer_id: string;
  buyer_company_name?: string;
  seller_id: string;
  seller_name?: string;
  agreed_price_per_quintal: number;
  quantity_quintals: number;
  gross_amount: number;
  transport_cost: number;
  other_costs: number;
  net_realisation: number;
  status: TransactionStatus;
  payment_status: 'PENDING' | 'INITIATED' | 'PAID' | 'FAILED' | 'DISPUTED';
  payment_reference?: string;
  payment_date?: string;
  dispatch_date?: string;
  delivery_date?: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
  events?: any[];
}

export class TransactionService {
  /**
   * Automatically create a transaction record when an offer is accepted
   */
  static async createTransactionFromOffer(
    offer: OfferRecord,
    actorId: string,
    actorName: string
  ): Promise<TransactionRecord> {
    const txnCode = `TXN-${Date.now().toString().slice(-6)}`;
    const id = `txn_${uuidv4().substring(0, 8)}`;
    const now = new Date().toISOString();

    const gross = offer.offered_price_per_quintal * offer.quantity_quintals;
    const transportCost = 0; // updated during logistics arrangement
    const otherCosts = Math.round(gross * 0.01); // standard 1% cess
    const net = gross - transportCost - otherCosts;

    await dbRun(
      `INSERT INTO transactions (
        id, transaction_code, offer_id, lot_id, buyer_id, seller_id,
        agreed_price_per_quintal, quantity_quintals, gross_amount,
        transport_cost, other_costs, net_realisation, status,
        payment_status, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        txnCode,
        offer.id,
        offer.lot_id,
        offer.buyer_id,
        offer.seller_id,
        offer.offered_price_per_quintal,
        offer.quantity_quintals,
        gross,
        transportCost,
        otherCosts,
        net,
        'ACCEPTED',
        'PENDING',
        offer.is_demo || 0,
        now,
        now
      ]
    );

    // Update lot status to SOLD
    await dbRun(`UPDATE lots SET status = 'SOLD' WHERE id = ?`, [offer.lot_id]);

    // Record Event
    await dbRun(
      `INSERT INTO transaction_events (
        id, transaction_id, actor_id, actor_name, event_type, previous_status, new_status, metadata, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        id,
        actorId,
        actorName,
        'TRANSACTION_CREATED',
        'OFFER_ACCEPTED',
        'ACCEPTED',
        JSON.stringify({ grossAmount: gross, agreedPrice: offer.offered_price_per_quintal, quantity: offer.quantity_quintals }),
        now
      ]
    );

    return (await dbQueryOne<TransactionRecord>(`SELECT * FROM transactions WHERE id = ?`, [id]))!;
  }

  /**
   * Transition transaction through its lifecycle
   */
  static async updateStatus(params: {
    transactionId: string;
    newStatus: TransactionStatus;
    actorId: string;
    actorName: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<TransactionRecord> {
    const txn = await dbQueryOne<TransactionRecord>(`SELECT * FROM transactions WHERE id = ?`, [params.transactionId]);
    if (!txn) throw new Error('Transaction not found');

    const now = new Date().toISOString();
    let dispatchDate = txn.dispatch_date;
    let deliveryDate = txn.delivery_date;

    if (params.newStatus === 'DISPATCHED') {
      dispatchDate = now;
    } else if (params.newStatus === 'DELIVERED') {
      deliveryDate = now;
    } else if (params.newStatus === 'COMPLETED') {
      // Mark lot as SOLD
      await dbRun(`UPDATE lots SET status = 'SOLD' WHERE id = ?`, [txn.lot_id]);
    } else if (params.newStatus === 'CANCELLED') {
      // Release lot back to AVAILABLE
      await dbRun(`UPDATE lots SET status = 'AVAILABLE' WHERE id = ?`, [txn.lot_id]);
    }

    await dbRun(
      `UPDATE transactions SET 
        status = ?, 
        dispatch_date = ?, 
        delivery_date = ?, 
        updated_at = ? 
       WHERE id = ?`,
      [params.newStatus, dispatchDate, deliveryDate, now, params.transactionId]
    );

    // Record Immutable Audit Event
    await dbRun(
      `INSERT INTO transaction_events (
        id, transaction_id, actor_id, actor_name, event_type, previous_status, new_status, metadata, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        params.transactionId,
        params.actorId,
        params.actorName,
        `STATUS_CHANGE_TO_${params.newStatus}`,
        txn.status,
        params.newStatus,
        JSON.stringify({ notes: params.notes, ...params.metadata }),
        now
      ]
    );

    return (await dbQueryOne<TransactionRecord>(`SELECT * FROM transactions WHERE id = ?`, [params.transactionId]))!;
  }

  /**
   * Record payment confirmation
   */
  static async recordPayment(params: {
    transactionId: string;
    paymentReference: string;
    actorId: string;
    actorName: string;
    paymentStatus: 'PAID' | 'INITIATED' | 'FAILED' | 'DISPUTED';
  }): Promise<TransactionRecord> {
    const txn = await dbQueryOne<TransactionRecord>(`SELECT * FROM transactions WHERE id = ?`, [params.transactionId]);
    if (!txn) throw new Error('Transaction not found');

    const now = new Date().toISOString();
    const nextTxnStatus = params.paymentStatus === 'PAID' ? 'PAID' : txn.status;

    await dbRun(
      `UPDATE transactions SET 
        payment_status = ?, 
        payment_reference = ?, 
        payment_date = ?, 
        status = ?,
        updated_at = ? 
       WHERE id = ?`,
      [params.paymentStatus, params.paymentReference, now, nextTxnStatus, now, params.transactionId]
    );

    await dbRun(
      `INSERT INTO transaction_events (
        id, transaction_id, actor_id, actor_name, event_type, previous_status, new_status, metadata, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        params.transactionId,
        params.actorId,
        params.actorName,
        'PAYMENT_RECORDED',
        txn.payment_status,
        params.paymentStatus,
        JSON.stringify({ paymentReference: params.paymentReference }),
        now
      ]
    );

    return (await dbQueryOne<TransactionRecord>(`SELECT * FROM transactions WHERE id = ?`, [params.transactionId]))!;
  }

  /**
   * Get transactions with audit events
   */
  static async getTransactions(options: { userId?: string; status?: string } = {}): Promise<TransactionRecord[]> {
    let sql = `
      SELECT t.*, 
             l.lot_number, l.commodity, l.variety, l.location_district as seller_district,
             b.company_name as buyer_company_name,
             u_seller.name as seller_name
      FROM transactions t
      JOIN lots l ON t.lot_id = l.id
      JOIN buyers b ON t.buyer_id = b.user_id
      JOIN users u_seller ON t.seller_id = u_seller.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.userId) {
      sql += ` AND (t.buyer_id = ? OR t.seller_id = ?)`;
      params.push(options.userId, options.userId);
    }
    if (options.status) {
      sql += ` AND t.status = ?`;
      params.push(options.status);
    }

    sql += ` ORDER BY t.updated_at DESC`;
    const txns = await dbQuery<TransactionRecord>(sql, params);

    for (const t of txns) {
      t.events = await dbQuery(
        `SELECT * FROM transaction_events WHERE transaction_id = ? ORDER BY timestamp ASC`,
        [t.id]
      );
    }

    return txns;
  }
}
