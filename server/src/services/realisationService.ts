import { dbQuery, dbQueryOne } from '../db/index.js';
import { OSRMRoutingProvider } from '../providers/OSRMRoutingProvider.js';
import { MatchingEngine, LotMatchInput } from './matchingEngine.js';

export interface OpportunityOption {
  type: 'APMC_MARKET' | 'DIRECT_BUYER';
  opportunityId: string;
  name: string;
  location: string;
  distanceKm: number;
  travelTimeHours: number;
  quotedPricePerQuintal: number;
  grossAmount: number;
  deductions: {
    transportCost: number;
    transportSource: string;
    loadingUnloadingCost: number;
    mandiCessCost: number;
    storageCost: number;
    otherDeductions: number;
    totalDeductions: number;
  };
  netRealisationTotal: number;
  netRealisationPerQuintal: number;
  paymentTerms: string;
  verificationBadge: string;
  trustScore: number | null;
  provenance: {
    sourceName: string;
    sourceUrl: string;
    retrievedAt: string;
    isOfficial: boolean;
    freshnessStatus: string;
  };
  rankingReason: string;
  isDemo: boolean;
}

export interface BestOpportunityResponse {
  lotDetails: {
    commodity: string;
    variety: string;
    quantityQuintals: number;
    originDistrict: string;
    askingPricePerQuintal: number;
  };
  userAssumptions: {
    loadingUnloadingRatePerQuintal: number;
    mandiCessPct: number;
    storageDays: number;
    storageRatePerQuintalPerDay: number;
    customTransportRatePerKm?: number;
  };
  storageEconomics?: {
    storageDurationDays: number;
    totalStorageCost: number;
    expectedSeasonalGainPerQuintal: number;
    netBenefitOrLoss: number;
    recommendationNote: string;
  };
  opportunities: OpportunityOption[];
  bestOpportunity: OpportunityOption | null;
  calculationDisclaimer: string;
}

export class RealisationService {
  /**
   * Compare all opportunities (APMCs and Verified Buyers) and compute net realizations
   */
  static async calculateBestOpportunities(params: {
    commodity: string;
    variety?: string;
    quantityQuintals: number;
    originDistrict: string;
    originLat?: number;
    originLon?: number;
    askingPricePerQuintal?: number;
    storageDays?: number;
    customTransportQuote?: number;
    loadingRatePerQuintal?: number;
    includeDemo?: boolean;
  }): Promise<BestOpportunityResponse> {
    const qty = Math.max(1, params.quantityQuintals);
    const loadingRate = params.loadingRatePerQuintal !== undefined ? params.loadingRatePerQuintal : 15; // default ₹15/q
    const mandiCessRate = 0.01; // 1% APMC cess
    const storageDays = params.storageDays || 0;
    const storageRatePerDay = 2.5; // ₹2.5 / q / day
    const storageCostPerQuintal = storageDays * storageRatePerDay;
    const totalStorageCost = storageCostPerQuintal * qty;

    const originLat = params.originLat || 19.9975;
    const originLon = params.originLon || 73.7898;

    const opportunities: OpportunityOption[] = [];

    // 1. Fetch APMC Market Options for this commodity
    let marketPriceSql = `
      SELECT p.*, m.latitude as m_lat, m.longitude as m_lon, m.market_name as full_market_name
      FROM market_prices p
      LEFT JOIN apmc_markets m ON p.market_id = m.id
      WHERE LOWER(p.commodity) LIKE LOWER(?)
    `;
    if (!params.includeDemo) {
      marketPriceSql += ` AND p.is_demo = 0`;
    }
    marketPriceSql += ` ORDER BY p.modal_price DESC LIMIT 15`;

    const marketPrices = await dbQuery(marketPriceSql, [`%${params.commodity}%`]);

    const apmcOpportunities = await Promise.all(
      marketPrices.map(async (p: any) => {
        const destLat = p.m_lat || 18.5204;
        const destLon = p.m_lon || 73.8567;
        const route = await OSRMRoutingProvider.calculateRoute(originLat, originLon, destLat, destLon, qty);
        
        const transportCost = params.customTransportQuote !== undefined 
          ? params.customTransportQuote 
          : route.estimatedTransportCost;

        const quotedPrice = p.modal_price;
        const grossAmount = quotedPrice * qty;
        const loadingUnloadingCost = loadingRate * qty;
        const mandiCessCost = Math.round(grossAmount * mandiCessRate);
        const totalDeductions = transportCost + loadingUnloadingCost + mandiCessCost + totalStorageCost;
        const netRealisationTotal = Math.max(0, grossAmount - totalDeductions);
        const netRealisationPerQuintal = Math.round((netRealisationTotal / qty) * 10) / 10;

        return {
          type: 'APMC_MARKET' as const,
          opportunityId: p.id,
          name: p.full_market_name || p.market_name,
          location: `${p.district}, Maharashtra`,
          distanceKm: route.distanceKm,
          travelTimeHours: route.travelTimeHours,
          quotedPricePerQuintal: quotedPrice,
          grossAmount,
          deductions: {
            transportCost,
            transportSource: params.customTransportQuote !== undefined ? 'User-entered transport quote' : `OSRM Road Route (${route.distanceKm} km @ ₹${route.ratePerKm}/km + ₹${route.baseCharge} base)`,
            loadingUnloadingCost,
            mandiCessCost,
            storageCost: totalStorageCost,
            otherDeductions: 0,
            totalDeductions
          },
          netRealisationTotal,
          netRealisationPerQuintal,
          paymentTerms: 'APMC Instant Auction Slip / Electronic Bank Settlement (e-NAM)',
          verificationBadge: 'Official APMC Regulated Mandi',
          trustScore: null,
          provenance: {
            sourceName: p.source_name,
            sourceUrl: p.source_url,
            retrievedAt: p.retrieved_at,
            isOfficial: true,
            freshnessStatus: p.freshness_status
          },
          rankingReason: `Official Mandi price ₹${quotedPrice}/q minus ₹${Math.round(totalDeductions/qty)}/q total estimated deductions`,
          isDemo: p.is_demo === 1
        };
      })
    );

    opportunities.push(...apmcOpportunities);

    // 2. Fetch Direct Buyer Opportunities
    let buyerSql = `
      SELECT r.*, b.company_name, b.verification_status, b.trust_score, b.district as buyer_district
      FROM buyer_requirements r
      JOIN buyers b ON r.buyer_id = b.user_id
      WHERE r.status = 'OPEN' AND LOWER(r.commodity) LIKE LOWER(?)
    `;
    if (!params.includeDemo) {
      buyerSql += ` AND r.is_demo = 0`;
    }

    const buyerReqs = await dbQuery(buyerSql, [`%${params.commodity}%`]);

    for (const req of buyerReqs) {
      const destLat = req.delivery_lat || 18.5204;
      const destLon = req.delivery_lon || 73.8567;
      const route = await OSRMRoutingProvider.calculateRoute(originLat, originLon, destLat, destLon, qty);

      // If buyer handles logistics, transport deduction for farmer is ₹0
      const transportCost = req.logistics_by === 'BUYER' ? 0 : route.estimatedTransportCost;
      const quotedPrice = req.max_price_per_quintal;
      const grossAmount = quotedPrice * qty;
      const loadingUnloadingCost = loadingRate * qty;
      const mandiCessCost = 0; // Direct farmgate / institutional trade exempt from APMC yard cess
      const totalDeductions = transportCost + loadingUnloadingCost + mandiCessCost + totalStorageCost;
      const netRealisationTotal = Math.max(0, grossAmount - totalDeductions);
      const netRealisationPerQuintal = Math.round((netRealisationTotal / qty) * 10) / 10;

      opportunities.push({
        type: 'DIRECT_BUYER',
        opportunityId: req.id,
        name: req.company_name,
        location: `${req.delivery_district}, Maharashtra (Direct Delivery)`,
        distanceKm: route.distanceKm,
        travelTimeHours: route.travelTimeHours,
        quotedPricePerQuintal: quotedPrice,
        grossAmount,
        deductions: {
          transportCost,
          transportSource: req.logistics_by === 'BUYER' ? 'Logistics covered by Buyer (Farmgate Pickup)' : `Direct Transport (${route.distanceKm} km)`,
          loadingUnloadingCost,
          mandiCessCost,
          storageCost: totalStorageCost,
          otherDeductions: 0,
          totalDeductions
        },
        netRealisationTotal,
        netRealisationPerQuintal,
        paymentTerms: req.payment_terms,
        verificationBadge: req.verification_status === 'VERIFIED' ? 'Verified Institutional Buyer' : 'Pending KYC Verification',
        trustScore: req.trust_score || null,
        provenance: {
          sourceName: 'KrishiSetu Verified Buyer Requirement Registry',
          sourceUrl: 'https://krishisetu.gov.in/buyer/requirements',
          retrievedAt: new Date().toISOString(),
          isOfficial: false,
          freshnessStatus: 'LIVE'
        },
        rankingReason: req.logistics_by === 'BUYER' 
          ? `Buyer covers logistics (₹0 transport deduction) yielding high net realization`
          : `Direct buyer offer @ ₹${quotedPrice}/q with zero APMC yard cess`,
        isDemo: req.is_demo === 1
      });
    }

    // Sort opportunities by Net Realisation Rate descending
    opportunities.sort((a, b) => b.netRealisationPerQuintal - a.netRealisationPerQuintal);

    // Storage Economics Model
    let storageEconomics;
    if (storageDays > 0) {
      const seasonalGain = 180; // Estimated historical post-harvest spread for cured produce (₹180/q)
      const netStorageBenefit = (seasonalGain - storageCostPerQuintal) * qty;
      storageEconomics = {
        storageDurationDays: storageDays,
        totalStorageCost,
        expectedSeasonalGainPerQuintal: seasonalGain,
        netBenefitOrLoss: netStorageBenefit,
        recommendationNote: netStorageBenefit > 0 
          ? `Storing for ${storageDays} days at ₹${storageRatePerDay}/q/day costs ₹${totalStorageCost}, with a potential seasonal recovery benefit of ₹${netStorageBenefit}.`
          : `Storage cost (₹${totalStorageCost}) exceeds expected price spread. Immediate sale recommended.`
      };
    }

    return {
      lotDetails: {
        commodity: params.commodity,
        variety: params.variety || 'Standard / FAQ',
        quantityQuintals: qty,
        originDistrict: params.originDistrict,
        askingPricePerQuintal: params.askingPricePerQuintal || 0
      },
      userAssumptions: {
        loadingUnloadingRatePerQuintal: loadingRate,
        mandiCessPct: mandiCessRate * 100,
        storageDays,
        storageRatePerQuintalPerDay: storageRatePerDay,
        customTransportRatePerKm: params.customTransportQuote
      },
      storageEconomics,
      opportunities,
      bestOpportunity: opportunities.length > 0 ? opportunities[0] : null,
      calculationDisclaimer: 'Calculated estimate based on official market data, verified buyer requirements, and entered cost parameters. Not an official price guarantee.'
    };
  }
}
