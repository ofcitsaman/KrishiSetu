import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { TransactionService } from './transactionService.js';

export interface GrievanceRecord {
  id: string;
  grievance_code: string;
  transaction_id: string;
  transaction_code?: string;
  raised_by_id: string;
  raised_by_name?: string;
  raised_by_role: string;
  dispute_type:
    | 'PAYMENT_DISPUTE'
    | 'QUALITY_DISPUTE'
    | 'QUANTITY_DISPUTE'
    | 'DELAYED_DELIVERY'
    | 'TRANSPORT_ISSUE'
    | 'SELLER_ISSUE'
    | 'BUYER_ISSUE'
    | 'OTHER';
  description: string;
  evidence_notes?: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'ACTION_REQUIRED' | 'RESOLVED' | 'REJECTED';
  resolution_notes?: string;
  resolved_by?: string;
  resolved_at?: string;
  is_demo: number;
  created_at: string;
}

export class GrievanceService {
  /**
   * File a new grievance on a transaction
   */
  static async fileGrievance(data: {
    transaction_id: string;
    raised_by_id: string;
    raised_by_role: string;
    dispute_type: GrievanceRecord['dispute_type'];
    description: string;
    evidence_notes?: string;
    is_demo?: boolean;
  }): Promise<GrievanceRecord> {
    const code = `GRV-${Date.now().toString().slice(-6)}`;
    const id = `grv_${uuidv4().substring(0, 8)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO grievances (
        id, grievance_code, transaction_id, raised_by_id, raised_by_role,
        dispute_type, description, evidence_notes, status, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        code,
        data.transaction_id,
        data.raised_by_id,
        data.raised_by_role,
        data.dispute_type,
        data.description,
        data.evidence_notes || null,
        'SUBMITTED',
        data.is_demo ? 1 : 0,
        now
      ]
    );

    // Update transaction state to DISPUTED
    const user = await dbQueryOne<any>(`SELECT name FROM users WHERE id = ?`, [data.raised_by_id]);
    await TransactionService.updateStatus({
      transactionId: data.transaction_id,
      newStatus: 'DISPUTED',
      actorId: data.raised_by_id,
      actorName: user?.name || 'User',
      notes: `Grievance ${code} filed: ${data.dispute_type} - ${data.description}`
    });

    return (await dbQueryOne<GrievanceRecord>(`SELECT * FROM grievances WHERE id = ?`, [id]))!;
  }

  /**
   * Resolve a grievance (Admin action)
   */
  static async resolveGrievance(params: {
    grievanceId: string;
    status: 'RESOLVED' | 'REJECTED' | 'ACTION_REQUIRED' | 'UNDER_REVIEW';
    resolutionNotes: string;
    resolvedBy: string;
  }): Promise<GrievanceRecord> {
    const now = new Date().toISOString();
    await dbRun(
      `UPDATE grievances SET 
        status = ?, 
        resolution_notes = ?, 
        resolved_by = ?, 
        resolved_at = ? 
       WHERE id = ?`,
      [params.status, params.resolutionNotes, params.resolvedBy, now, params.grievanceId]
    );

    return (await dbQueryOne<GrievanceRecord>(`SELECT * FROM grievances WHERE id = ?`, [params.grievanceId]))!;
  }

  /**
   * List grievances
   */
  static async getGrievances(options: { userId?: string; status?: string } = {}): Promise<GrievanceRecord[]> {
    let sql = `
      SELECT g.*, t.transaction_code, u.name as raised_by_name
      FROM grievances g
      JOIN transactions t ON g.transaction_id = t.id
      JOIN users u ON g.raised_by_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (options.userId) {
      sql += ` AND g.raised_by_id = ?`;
      params.push(options.userId);
    }
    if (options.status) {
      sql += ` AND g.status = ?`;
      params.push(options.status);
    }

    sql += ` ORDER BY g.created_at DESC`;
    return await dbQuery<GrievanceRecord>(sql, params);
  }
}
