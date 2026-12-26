import { Router } from 'express';
import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';
import { MarketService } from '../services/marketService.js';
import { MatchingEngine } from '../services/matchingEngine.js';
import { RealisationService } from '../services/realisationService.js';
import { LotService } from '../services/lotService.js';
import { OfferService } from '../services/offerService.js';
import { TransactionService, TransactionStatus } from '../services/transactionService.js';
import { GrievanceService } from '../services/grievanceService.js';
import { VerificationService } from '../services/verificationService.js';
import { GroundedAssistantService } from '../services/groundedAssistantService.js';
import { OSRMRoutingProvider } from '../providers/OSRMRoutingProvider.js';
import { OpenMeteoProvider } from '../providers/OpenMeteoProvider.js';
import { v4 as uuidv4 } from 'uuid';

export const apiRouter = Router();

// ==========================================
// 1. AUTH & USER PROFILE
// ==========================================
apiRouter.get('/auth/users', async (req, res) => {
  try {
    const users = await dbQuery(`SELECT * FROM users ORDER BY name ASC`);
    res.json({ success: true, data: users });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.get('/auth/user/:id', async (req, res) => {
  try {
    const user = await dbQueryOne(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    let profile = null;
    if (user.role === 'farmer') {
      profile = await dbQueryOne(`SELECT * FROM farmers WHERE user_id = ?`, [user.id]);
    } else if (user.role === 'buyer') {
      profile = await dbQueryOne(`SELECT * FROM buyers WHERE user_id = ?`, [user.id]);
    } else if (user.role === 'fpo') {
      profile = await dbQueryOne(`SELECT * FROM fpos WHERE user_id = ?`, [user.id]);
    }

    res.json({ success: true, data: { ...user, profile } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 2. MARKET DATA & APMC INTELLIGENCE
// ==========================================
apiRouter.get('/market/prices', async (req, res) => {
  try {
    const commodity = req.query.commodity as string | undefined;
    const district = req.query.district as string | undefined;
    const marketId = req.query.marketId as string | undefined;
    const includeDemo = req.query.includeDemo === 'true';

    const prices = await MarketService.getMarketPrices({ commodity, district, marketId, includeDemo });
    res.json({ success: true, count: prices.length, data: prices });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.get('/market/apmc-markets', async (req, res) => {
  try {
    const district = req.query.district as string | undefined;
    const markets = await MarketService.getApmcMarkets(district);
    res.json({ success: true, data: markets });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.post('/market/sync', async (req, res) => {
  try {
    const state = (req.body.state as string) || 'Maharashtra';
    const commodity = req.body.commodity as string | undefined;
    const district = req.body.district as string | undefined;

    const result = await MarketService.syncOfficialMarketPrices({ state, commodity, district });
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.get('/market/weather', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat as string) || 19.9975;
    const lon = parseFloat(req.query.lon as string) || 73.7898;
    const district = (req.query.district as string) || 'Nashik';

    const weather = await OpenMeteoProvider.getWeather(lat, lon, district);
    if (!weather) {
      return res.status(503).json({ success: false, error: 'Live weather service currently unavailable from connected source' });
    }
    res.json({ success: true, data: weather });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 3. BEST SELLING OPPORTUNITIES & REALISATION
// ==========================================
apiRouter.post('/recommendations/opportunity', async (req, res) => {
  try {
    const {
      commodity,
      variety,
      quantityQuintals,
      originDistrict,
      originLat,
      originLon,
      askingPricePerQuintal,
      storageDays,
      customTransportQuote,
      loadingRatePerQuintal,
      includeDemo
    } = req.body;

    if (!commodity || !quantityQuintals || !originDistrict) {
      return res.status(400).json({ success: false, error: 'Missing required parameters: commodity, quantityQuintals, originDistrict' });
    }

    const result = await RealisationService.calculateBestOpportunities({
      commodity,
      variety,
      quantityQuintals: parseFloat(quantityQuintals),
      originDistrict,
      originLat: originLat ? parseFloat(originLat) : undefined,
      originLon: originLon ? parseFloat(originLon) : undefined,
      askingPricePerQuintal: askingPricePerQuintal ? parseFloat(askingPricePerQuintal) : undefined,
      storageDays: storageDays ? parseInt(storageDays, 10) : undefined,
      customTransportQuote: customTransportQuote ? parseFloat(customTransportQuote) : undefined,
      loadingRatePerQuintal: loadingRatePerQuintal ? parseFloat(loadingRatePerQuintal) : undefined,
      includeDemo: includeDemo === true || includeDemo === 'true'
    });

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 4. CROP LOTS & FPO AGGREGATION
// ==========================================
apiRouter.get('/lots', async (req, res) => {
  try {
    const farmerId = req.query.farmerId as string | undefined;
    const commodity = req.query.commodity as string | undefined;
    const district = req.query.district as string | undefined;
    const status = req.query.status as string | undefined;
    const includeDemo = req.query.includeDemo !== 'false';

    const lots = await LotService.getLots({ farmerId, commodity, district, status, includeDemo });
    res.json({ success: true, count: lots.length, data: lots });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.post('/lots', async (req, res) => {
  try {
    const lot = await LotService.createLot(req.body);
    res.status(201).json({ success: true, data: lot });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.post('/lots/aggregate', async (req, res) => {
  try {
    const result = await LotService.aggregateLots(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.get('/lots/members/:aggregatedLotId', async (req, res) => {
  try {
    const allocations = await dbQuery(
      `SELECT * FROM fpo_lot_members WHERE aggregated_lot_id = ?`,
      [req.params.aggregatedLotId]
    );
    res.json({ success: true, data: allocations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.get('/matching/lot-buyers/:lotId', async (req, res) => {
  try {
    const includeDemo = req.query.includeDemo !== 'false';
    const result = await MatchingEngine.findMatchingBuyersForLot(req.params.lotId, includeDemo);
    if (!result) return res.status(404).json({ success: false, error: 'Lot not found' });
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 5. BUYER REQUIREMENTS & KYC
// ==========================================
apiRouter.get('/buyers/requirements', async (req, res) => {
  try {
    const buyerId = req.query.buyerId as string | undefined;
    const commodity = req.query.commodity as string | undefined;
    const includeDemo = req.query.includeDemo !== 'false';

    let sql = `
      SELECT r.*, b.company_name, b.verification_status, b.trust_score
      FROM buyer_requirements r
      JOIN buyers b ON r.buyer_id = b.user_id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (buyerId) {
      sql += ` AND r.buyer_id = ?`;
      params.push(buyerId);
    }
    if (commodity) {
      sql += ` AND LOWER(r.commodity) LIKE LOWER(?)`;
      params.push(`%${commodity}%`);
    }
    if (!includeDemo) {
      sql += ` AND r.is_demo = 0`;
    }
    sql += ` ORDER BY r.created_at DESC`;

    const reqs = await dbQuery(sql, params);
    res.json({ success: true, count: reqs.length, data: reqs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.post('/buyers/requirements', async (req, res) => {
  try {
    const code = `REQ-${Date.now().toString().slice(-6)}`;
    const id = `req_${uuidv4().substring(0, 8)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO buyer_requirements (
        id, requirement_code, buyer_id, commodity, variety, min_quantity, max_quantity,
        grade_required, max_price_per_quintal, delivery_district, delivery_lat, delivery_lon,
        delivery_deadline, payment_terms, logistics_by, status, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        code,
        req.body.buyer_id,
        req.body.commodity,
        req.body.variety,
        req.body.min_quantity,
        req.body.max_quantity,
        req.body.grade_required,
        req.body.max_price_per_quintal,
        req.body.delivery_district,
        req.body.delivery_lat || 18.5204,
        req.body.delivery_lon || 73.8567,
        req.body.delivery_deadline,
        req.body.payment_terms,
        req.body.logistics_by || 'BUYER',
        'OPEN',
        req.body.is_demo ? 1 : 0,
        now
      ]
    );

    const created = await dbQueryOne(`SELECT * FROM buyer_requirements WHERE id = ?`, [id]);
    res.status(201).json({ success: true, data: created });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.post('/buyers/kyc', async (req, res) => {
  try {
    const buyer = await VerificationService.submitKYC(req.body);
    res.json({ success: true, data: buyer });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ==========================================
// 6. OFFERS & NEGOTIATION
// ==========================================
apiRouter.get('/offers', async (req, res) => {
  try {
    const userId = req.query.userId as string | undefined;
    const lotId = req.query.lotId as string | undefined;
    const status = req.query.status as string | undefined;

    const offers = await OfferService.getOffers({ userId, lotId, status });
    res.json({ success: true, count: offers.length, data: offers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.post('/offers', async (req, res) => {
  try {
    const offer = await OfferService.createOffer(req.body);
    res.status(201).json({ success: true, data: offer });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.post('/offers/:id/counter', async (req, res) => {
  try {
    const offer = await OfferService.counterOffer({
      offer_id: req.params.id,
      actor_id: req.body.actor_id,
      actor_name: req.body.actor_name,
      actor_role: req.body.actor_role,
      proposed_price: req.body.proposed_price,
      proposed_quantity: req.body.proposed_quantity,
      notes: req.body.notes
    });
    res.json({ success: true, data: offer });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.post('/offers/:id/accept', async (req, res) => {
  try {
    const result = await OfferService.acceptOffer(
      req.params.id,
      req.body.actor_id,
      req.body.actor_name,
      req.body.actor_role
    );
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.post('/offers/:id/reject', async (req, res) => {
  try {
    const offer = await OfferService.rejectOffer(
      req.params.id,
      req.body.actor_id,
      req.body.actor_name,
      req.body.actor_role,
      req.body.reason
    );
    res.json({ success: true, data: offer });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ==========================================
// 7. TRANSACTIONS & PAYMENTS
// ==========================================
apiRouter.get('/transactions', async (req, res) => {
  try {
    const userId = req.query.userId as string | undefined;
    const status = req.query.status as string | undefined;

    const txns = await TransactionService.getTransactions({ userId, status });
    res.json({ success: true, count: txns.length, data: txns });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.patch('/transactions/:id/status', async (req, res) => {
  try {
    const txn = await TransactionService.updateStatus({
      transactionId: req.params.id,
      newStatus: req.body.newStatus as TransactionStatus,
      actorId: req.body.actorId,
      actorName: req.body.actorName,
      notes: req.body.notes,
      metadata: req.body.metadata
    });
    res.json({ success: true, data: txn });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.post('/transactions/:id/payment', async (req, res) => {
  try {
    const txn = await TransactionService.recordPayment({
      transactionId: req.params.id,
      paymentReference: req.body.paymentReference,
      actorId: req.body.actorId,
      actorName: req.body.actorName,
      paymentStatus: req.body.paymentStatus || 'PAID'
    });
    res.json({ success: true, data: txn });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ==========================================
// 8. LOGISTICS & ROUTING
// ==========================================
apiRouter.post('/logistics/route', async (req, res) => {
  try {
    const { originLat, originLon, destLat, destLon, quantityQuintals } = req.body;
    const route = await OSRMRoutingProvider.calculateRoute(
      parseFloat(originLat),
      parseFloat(originLon),
      parseFloat(destLat),
      parseFloat(destLon),
      parseFloat(quantityQuintals || 50)
    );
    res.json({ success: true, data: route });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 9. GRIEVANCE & DISPUTE SYSTEM
// ==========================================
apiRouter.get('/grievances', async (req, res) => {
  try {
    const userId = req.query.userId as string | undefined;
    const status = req.query.status as string | undefined;
    const grievances = await GrievanceService.getGrievances({ userId, status });
    res.json({ success: true, count: grievances.length, data: grievances });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.post('/grievances', async (req, res) => {
  try {
    const grievance = await GrievanceService.fileGrievance(req.body);
    res.status(201).json({ success: true, data: grievance });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

apiRouter.patch('/grievances/:id/resolve', async (req, res) => {
  try {
    const grievance = await GrievanceService.resolveGrievance({
      grievanceId: req.params.id,
      status: req.body.status,
      resolutionNotes: req.body.resolutionNotes,
      resolvedBy: req.body.resolvedBy
    });
    res.json({ success: true, data: grievance });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ==========================================
// 10. ADMIN & DATA HEALTH MONITOR
// ==========================================
apiRouter.get('/admin/data-health', async (req, res) => {
  try {
    const healthData = await MarketService.getDataHealth();
    res.json({ success: true, data: healthData });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

apiRouter.post('/admin/review-buyer', async (req, res) => {
  try {
    const result = await VerificationService.reviewVerification({
      buyerId: req.body.buyerId,
      status: req.body.status,
      reviewedBy: req.body.reviewedBy
    });
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ==========================================
// 11. GROUNDED MARKET ASSISTANT (RAG)
// ==========================================
apiRouter.post('/assistant/query', async (req, res) => {
  try {
    const prompt = req.body.prompt || req.body.query;
    const language = req.body.language;
    if (!prompt) return res.status(400).json({ success: false, error: 'Prompt is required' });

    const response = await GroundedAssistantService.query(prompt, language || 'en');
    res.json({ success: true, data: response });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
