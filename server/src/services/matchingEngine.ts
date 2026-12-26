import { dbQuery, dbQueryOne } from '../db/index.js';
import { OSRMRoutingProvider } from '../providers/OSRMRoutingProvider.js';

export interface LotMatchInput {
  id: string;
  lot_number: string;
  farmer_id: string;
  commodity: string;
  variety: string;
  quantity_quintals: number;
  grade: string;
  asking_price_per_quintal: number;
  location_district: string;
  location_lat?: number;
  location_lon?: number;
  is_demo?: number;
}

export interface BuyerRequirementRecord {
  id: string;
  requirement_code: string;
  buyer_id: string;
  buyer_company_name: string;
  buyer_verification_status: string;
  buyer_trust_score: number | null;
  commodity: string;
  variety: string;
  min_quantity: number;
  max_quantity: number;
  grade_required: string;
  max_price_per_quintal: number;
  delivery_district: string;
  delivery_lat: number;
  delivery_lon: number;
  delivery_deadline: string;
  payment_terms: string;
  logistics_by: 'BUYER' | 'SELLER';
  is_demo: number;
}

export interface MatchResult {
  requirement: BuyerRequirementRecord;
  matchScorePct: number; // 0 - 100
  subScores: {
    cropScorePct: number;
    varietyScorePct: number;
    gradeScorePct: number;
    quantityScorePct: number;
    distanceScorePct: number;
    priceScorePct: number;
  };
  distanceKm: number;
  formulaExplanation: string;
  isCompatible: boolean;
}

export class MatchingEngine {
  /**
   * Deterministically calculate match compatibility between a crop lot and a buyer requirement
   */
  static calculateCompatibility(lot: LotMatchInput, req: BuyerRequirementRecord): MatchResult {
    // 1. Crop Match (Weight: 30%)
    const lotCommodity = lot.commodity.trim().toLowerCase();
    const reqCommodity = req.commodity.trim().toLowerCase();
    const cropScorePct = lotCommodity === reqCommodity ? 100 : (lotCommodity.includes(reqCommodity) || reqCommodity.includes(lotCommodity) ? 80 : 0);

    // 2. Variety Match (Weight: 15%)
    const lotVariety = lot.variety.trim().toLowerCase();
    const reqVariety = req.variety.trim().toLowerCase();
    let varietyScorePct = 0;
    if (lotVariety === reqVariety) {
      varietyScorePct = 100;
    } else if (reqVariety.includes('any') || reqVariety.includes('faq') || lotVariety.includes('faq')) {
      varietyScorePct = 75;
    } else if (lotVariety.includes(reqVariety) || reqVariety.includes(lotVariety)) {
      varietyScorePct = 85;
    } else {
      varietyScorePct = 20;
    }

    // 3. Grade Match (Weight: 20%)
    const lotGrade = lot.grade.trim().toUpperCase();
    const reqGrade = req.grade_required.trim().toUpperCase();
    let gradeScorePct = 0;
    if (lotGrade === reqGrade) {
      gradeScorePct = 100;
    } else if (lotGrade.includes('GRADE A') && (reqGrade.includes('FAQ') || reqGrade.includes('GRADE B'))) {
      gradeScorePct = 100; // Superior grade supplied
    } else if (lotGrade.includes('FAQ') && reqGrade.includes('GRADE A')) {
      gradeScorePct = 60;
    } else {
      gradeScorePct = 70;
    }

    // 4. Quantity Match (Weight: 15%)
    let quantityScorePct = 0;
    if (lot.quantity_quintals >= req.min_quantity && lot.quantity_quintals <= req.max_quantity) {
      quantityScorePct = 100;
    } else if (lot.quantity_quintals < req.min_quantity) {
      quantityScorePct = Math.round((lot.quantity_quintals / req.min_quantity) * 100);
    } else {
      quantityScorePct = Math.max(50, Math.round((req.max_quantity / lot.quantity_quintals) * 100));
    }

    // 5. Distance Match (Weight: 10%)
    const lat1 = lot.location_lat || 19.9975;
    const lon1 = lot.location_lon || 73.7898;
    const lat2 = req.delivery_lat || 18.5204;
    const lon2 = req.delivery_lon || 73.8567;
    const aerialKm = OSRMRoutingProvider.haversineDistance(lat1, lon1, lat2, lon2);
    const distanceKm = Math.round(aerialKm * 1.28 * 10) / 10;
    const distanceScorePct = Math.max(0, Math.min(100, Math.round(100 - (distanceKm / 5))));

    // 6. Price Alignment Match (Weight: 10%)
    let priceScorePct = 0;
    if (lot.asking_price_per_quintal <= req.max_price_per_quintal) {
      priceScorePct = 100;
    } else {
      const diff = lot.asking_price_per_quintal - req.max_price_per_quintal;
      const penalty = (diff / req.max_price_per_quintal) * 200;
      priceScorePct = Math.max(0, Math.round(100 - penalty));
    }

    // Total Weighted Score
    const totalScore = (
      (cropScorePct * 0.30) +
      (varietyScorePct * 0.15) +
      (gradeScorePct * 0.20) +
      (quantityScorePct * 0.15) +
      (distanceScorePct * 0.10) +
      (priceScorePct * 0.10)
    );

    const matchScorePct = Math.round(totalScore * 10) / 10;
    const isCompatible = cropScorePct > 0 && matchScorePct >= 50;

    const formulaExplanation = `Formula: Crop (30% × ${cropScorePct}%) + Variety (15% × ${varietyScorePct}%) + Grade (20% × ${gradeScorePct}%) + Quantity (15% × ${quantityScorePct}%) + Distance (10% × ${distanceScorePct}%) + Price (10% × ${priceScorePct}%) = ${matchScorePct}%`;

    return {
      requirement: req,
      matchScorePct,
      subScores: {
        cropScorePct,
        varietyScorePct,
        gradeScorePct,
        quantityScorePct,
        distanceScorePct,
        priceScorePct
      },
      distanceKm,
      formulaExplanation,
      isCompatible
    };
  }

  /**
   * Find compatible buyer requirements for a specific crop lot
   */
  static async findMatchingBuyersForLot(lotId: string, includeDemo = true): Promise<{
    lot: LotMatchInput;
    matches: MatchResult[];
  } | null> {
    const lot = await dbQueryOne<LotMatchInput>(
      `SELECT id, lot_number, farmer_id, commodity, variety, quantity_quintals, grade, 
              asking_price_per_quintal, location_district, location_lat, location_lon, is_demo 
       FROM lots WHERE id = ?`,
      [lotId]
    );

    if (!lot) return null;

    let reqSql = `
      SELECT r.*, b.company_name as buyer_company_name, b.verification_status as buyer_verification_status, b.trust_score as buyer_trust_score
      FROM buyer_requirements r
      JOIN buyers b ON r.buyer_id = b.user_id
      WHERE r.status = 'OPEN'
    `;
    const params: any[] = [];
    if (!includeDemo) {
      reqSql += ` AND r.is_demo = 0`;
    }

    const allRequirements = await dbQuery<BuyerRequirementRecord>(reqSql, params);

    const matches: MatchResult[] = allRequirements
      .map(req => this.calculateCompatibility(lot, req))
      .filter(m => m.isCompatible)
      .sort((a, b) => b.matchScorePct - a.matchScorePct);

    return {
      lot,
      matches
    };
  }
}
