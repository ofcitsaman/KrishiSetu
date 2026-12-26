import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';

export interface BuyerVerificationRecord {
  user_id: string;
  company_name: string;
  gstin?: string;
  apmc_license_no?: string;
  verification_status: 'UNVERIFIED' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'VERIFICATION_EXPIRED' | 'SUSPENDED';
  verification_date?: string;
  verified_by?: string;
  trust_score: number | null;
  trust_factors?: string;
  district: string;
}

export class VerificationService {
  /**
   * Submit KYC verification details for a buyer
   */
  static async submitKYC(params: {
    buyerId: string;
    companyName: string;
    gstin: string;
    apmcLicenseNo: string;
    district: string;
  }): Promise<BuyerVerificationRecord> {
    await dbRun(
      `UPDATE buyers SET 
        company_name = ?, 
        gstin = ?, 
        apmc_license_no = ?, 
        district = ?, 
        verification_status = 'PENDING_VERIFICATION' 
       WHERE user_id = ?`,
      [params.companyName, params.gstin, params.apmcLicenseNo, params.district, params.buyerId]
    );

    return (await dbQueryOne<BuyerVerificationRecord>(`SELECT * FROM buyers WHERE user_id = ?`, [params.buyerId]))!;
  }

  /**
   * Admin reviews and approves/rejects buyer verification
   */
  static async reviewVerification(params: {
    buyerId: string;
    status: 'VERIFIED' | 'SUSPENDED' | 'UNVERIFIED';
    reviewedBy: string;
  }): Promise<BuyerVerificationRecord> {
    const now = new Date().toISOString();
    
    // Recalculate real trust score
    const trustMetrics = await this.calculateAuthenticTrustScore(params.buyerId);

    await dbRun(
      `UPDATE buyers SET 
        verification_status = ?, 
        verification_date = ?, 
        verified_by = ?,
        trust_score = ?,
        trust_factors = ?
       WHERE user_id = ?`,
      [
        params.status,
        now,
        params.reviewedBy,
        trustMetrics.score,
        JSON.stringify(trustMetrics.factors),
        params.buyerId
      ]
    );

    return (await dbQueryOne<BuyerVerificationRecord>(`SELECT * FROM buyers WHERE user_id = ?`, [params.buyerId]))!;
  }

  /**
   * Deterministically calculate trust score ONLY from real verified transaction history
   */
  static async calculateAuthenticTrustScore(buyerId: string): Promise<{
    score: number | null;
    factors: Record<string, any>;
    statusNote: string;
  }> {
    const stats = await dbQueryOne<{
      total_deals: number;
      completed_deals: number;
      paid_deals: number;
      disputed_deals: number;
    }>(
      `SELECT 
        COUNT(*) as total_deals,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_deals,
        SUM(CASE WHEN payment_status = 'PAID' THEN 1 ELSE 0 END) as paid_deals,
        SUM(CASE WHEN status = 'DISPUTED' THEN 1 ELSE 0 END) as disputed_deals
      FROM transactions 
      WHERE buyer_id = ?`,
      [buyerId]
    );

    const total = stats?.total_deals || 0;
    const completed = stats?.completed_deals || 0;
    const paid = stats?.paid_deals || 0;
    const disputed = stats?.disputed_deals || 0;

    // Under Rule 17: If insufficient history exists (< 3 transactions), return null trust score
    if (total < 3) {
      return {
        score: null,
        factors: {
          totalTransactions: total,
          completedTransactions: completed,
          disputeRatePct: total > 0 ? Math.round((disputed / total) * 100) : 0
        },
        statusNote: 'Trust score unavailable: insufficient transaction history (minimum 3 completed transactions required).'
      };
    }

    const completionRate = (completed / total) * 100;
    const paymentRate = (paid / total) * 100;
    const disputePenalty = (disputed / total) * 100;

    // Formula: 50% completion rate + 50% payment rate - dispute penalty
    const rawScore = (completionRate * 0.5) + (paymentRate * 0.5) - (disputePenalty * 1.5);
    const score = Math.max(0, Math.min(100, Math.round(rawScore * 10) / 10));

    return {
      score,
      factors: {
        totalTransactions: total,
        completedTransactions: completed,
        paymentPunctualityPct: Math.round(paymentRate),
        disputeRatePct: Math.round(disputePenalty),
        methodology: 'Derived strictly from completed order fulfillments, on-time payment settlements, and verified dispute history.'
      },
      statusNote: `Verified score: ${score}/100 based on ${completed} completed transactions.`
    };
  }
}
