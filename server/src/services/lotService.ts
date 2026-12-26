import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export interface LotRecord {
  id: string;
  lot_number: string;
  farmer_id: string;
  farmer_name?: string;
  farmer_phone?: string;
  commodity: string;
  variety: string;
  quantity_quintals: number;
  grade: string;
  moisture_pct?: number;
  quality_notes?: string;
  storage_available: number;
  harvest_date?: string;
  available_from: string;
  asking_price_per_quintal: number;
  location_district: string;
  location_lat?: number;
  location_lon?: number;
  status: 'AVAILABLE' | 'MATCHED' | 'IN_TRANSACTION' | 'SOLD' | 'CANCELLED';
  is_aggregated: number;
  is_demo: number;
  created_at: string;
}

export class LotService {
  /**
   * Create a new crop lot
   */
  static async createLot(data: {
    farmer_id: string;
    commodity: string;
    variety: string;
    quantity_quintals: number;
    grade: string;
    moisture_pct?: number;
    quality_notes?: string;
    storage_available?: boolean;
    harvest_date?: string;
    available_from?: string;
    asking_price_per_quintal: number;
    location_district: string;
    location_lat?: number;
    location_lon?: number;
    is_demo?: boolean;
  }): Promise<LotRecord> {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    const lotNumber = `LOT-${datePart}-${randomPart}`;
    const id = `lot_${uuidv4().substring(0, 8)}`;
    const createdAt = new Date().toISOString();

    await dbRun(
      `INSERT INTO lots (
        id, lot_number, farmer_id, commodity, variety, quantity_quintals, grade,
        moisture_pct, quality_notes, storage_available, harvest_date, available_from,
        asking_price_per_quintal, location_district, location_lat, location_lon,
        status, is_aggregated, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        lotNumber,
        data.farmer_id,
        data.commodity,
        data.variety,
        data.quantity_quintals,
        data.grade,
        data.moisture_pct || null,
        data.quality_notes || null,
        data.storage_available ? 1 : 0,
        data.harvest_date || null,
        data.available_from || createdAt.split('T')[0],
        data.asking_price_per_quintal,
        data.location_district,
        data.location_lat || null,
        data.location_lon || null,
        'AVAILABLE',
        0,
        data.is_demo ? 1 : 0,
        createdAt
      ]
    );

    const created = await dbQueryOne<LotRecord>(`SELECT * FROM lots WHERE id = ?`, [id]);
    return created!;
  }

  /**
   * Get lots with optional filters
   */
  static async getLots(options: {
    farmerId?: string;
    commodity?: string;
    district?: string;
    status?: string;
    includeDemo?: boolean;
  } = {}): Promise<LotRecord[]> {
    let sql = `
      SELECT l.*, u.name as farmer_name, u.phone as farmer_phone
      FROM lots l
      JOIN users u ON l.farmer_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.farmerId) {
      sql += ` AND l.farmer_id = ?`;
      params.push(options.farmerId);
    }
    if (options.commodity) {
      sql += ` AND LOWER(l.commodity) LIKE LOWER(?)`;
      params.push(`%${options.commodity}%`);
    }
    if (options.district) {
      sql += ` AND LOWER(l.location_district) = LOWER(?)`;
      params.push(options.district);
    }
    if (options.status) {
      sql += ` AND l.status = ?`;
      params.push(options.status);
    }
    if (!options.includeDemo) {
      sql += ` AND l.is_demo = 0`;
    }

    sql += ` ORDER BY l.created_at DESC`;
    return await dbQuery<LotRecord>(sql, params);
  }

  /**
   * Aggregate member farmer lots for an FPO
   */
  static async aggregateLots(data: {
    fpo_id: string;
    commodity: string;
    variety: string;
    grade: string;
    location_district: string;
    asking_price_per_quintal: number;
    member_lot_ids: string[];
    is_demo?: boolean;
  }): Promise<{ aggregatedLot: LotRecord; memberAllocations: any[] }> {
    // 1. Fetch selected member lots
    const memberLots = await dbQuery<LotRecord>(
      `SELECT l.*, u.name as farmer_name, u.phone as farmer_phone 
       FROM lots l JOIN users u ON l.farmer_id = u.id 
       WHERE l.id IN (${data.member_lot_ids.map(() => '?').join(',')})`,
      data.member_lot_ids
    );

    if (memberLots.length === 0) {
      throw new Error('No valid member lots selected for aggregation');
    }

    // Validate that no member lot is already sold or aggregated
    for (const m of memberLots) {
      if (m.status !== 'AVAILABLE') {
        throw new Error(`Cannot aggregate lot ${m.lot_number}: Lot is already ${m.status}`);
      }
      if (m.is_aggregated === 1) {
        throw new Error(`Cannot aggregate lot ${m.lot_number}: Lot is already aggregated in an FPO bulk pool`);
      }
    }

    // 2. Compute exact aggregated sum
    const totalQuantity = memberLots.reduce((sum, l) => sum + l.quantity_quintals, 0);

    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    const aggregatedLotNumber = `LOT-FPO-${datePart}-${randomPart}`;
    const aggregatedLotId = `lot_agg_${uuidv4().substring(0, 8)}`;
    const createdAt = new Date().toISOString();

    // 3. Create Aggregated Lot Record
    await dbRun(
      `INSERT INTO lots (
        id, lot_number, farmer_id, commodity, variety, quantity_quintals, grade,
        storage_available, available_from, asking_price_per_quintal, location_district,
        status, is_aggregated, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        aggregatedLotId,
        aggregatedLotNumber,
        data.fpo_id,
        data.commodity,
        data.variety,
        totalQuantity,
        data.grade,
        1,
        createdAt.split('T')[0],
        data.asking_price_per_quintal,
        data.location_district,
        'AVAILABLE',
        1,
        data.is_demo ? 1 : 0,
        createdAt
      ]
    );

    // 4. Record allocations per member with exact payout shares
    const memberAllocations: any[] = [];
    for (const m of memberLots) {
      const sharePct = Math.round((m.quantity_quintals / totalQuantity) * 10000) / 100;
      const allocId = `alloc_${uuidv4().substring(0, 8)}`;
      await dbRun(
        `INSERT INTO fpo_lot_members (
          id, aggregated_lot_id, farmer_lot_id, farmer_name, farmer_phone,
          allocated_quantity_quintals, payout_share_pct
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          allocId,
          aggregatedLotId,
          m.id,
          m.farmer_name || 'Member Farmer',
          m.farmer_phone || '',
          m.quantity_quintals,
          sharePct
        ]
      );
      memberAllocations.push({
        farmerLotId: m.id,
        farmerName: m.farmer_name,
        quantity: m.quantity_quintals,
        sharePct
      });
    }

    // 5. Mark member lots as AGGREGATED and is_aggregated = 1
    await dbRun(
      `UPDATE lots SET status = 'AGGREGATED', is_aggregated = 1 
       WHERE id IN (${data.member_lot_ids.map(() => '?').join(',')})`,
      data.member_lot_ids
    );

    const aggregatedLot = (await dbQueryOne<LotRecord>(`SELECT * FROM lots WHERE id = ?`, [aggregatedLotId]))!;
    return {
      aggregatedLot,
      memberAllocations
    };
  }
}
