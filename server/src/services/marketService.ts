import { dbQuery, dbQueryOne, dbRun } from '../db/index.js';
import { DataGovInAgmarknetProvider } from '../providers/DataGovInAgmarknetProvider.js';
import { MSAMBProvider } from '../providers/MSAMBProvider.js';
import { ENAMProvider } from '../providers/ENAMProvider.js';
import { NormalizedMarketPrice, ProviderHealth } from '../providers/BaseProvider.js';
import { v4 as uuidv4 } from 'uuid';

const ogdProvider = new DataGovInAgmarknetProvider();
const msambProvider = new MSAMBProvider();
const enamProvider = new ENAMProvider();

export class MarketService {
  /**
   * Sync prices from official data.gov.in / Agmarknet source and log health
   */
  static async syncOfficialMarketPrices(filters?: { state?: string; district?: string; commodity?: string }): Promise<{
    ingestedCount: number;
    health: ProviderHealth;
  }> {
    const startTime = Date.now();
    const result = await ogdProvider.fetchMarketPrices(filters);
    const responseTimeMs = Date.now() - startTime;

    let ingestedCount = 0;

    for (const price of result.prices) {
      // Check if price record for same market, commodity and date already exists
      const existing = await dbQueryOne(
        `SELECT id FROM market_prices WHERE market_name = ? AND commodity = ? AND arrival_date = ?`,
        [price.market_name, price.commodity, price.arrival_date]
      );

      if (!existing) {
        await dbRun(
          `INSERT INTO market_prices (
            id, market_id, market_name, district, state, commodity, variety, grade,
            arrival_date, min_price, max_price, modal_price, arrivals_tonnes,
            source_name, source_url, source_record_id, retrieved_at, freshness_status, is_demo
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            price.id,
            price.market_id,
            price.market_name,
            price.district,
            price.state,
            price.commodity,
            price.variety,
            price.grade,
            price.arrival_date,
            price.min_price,
            price.max_price,
            price.modal_price,
            price.arrivals_tonnes || null,
            price.source_name,
            price.source_url,
            price.source_record_id || null,
            price.retrieved_at,
            price.freshness_status,
            0
          ]
        );
        ingestedCount++;
      }
    }

    // Log source fetch activity
    await dbRun(
      `INSERT INTO data_source_logs (
        id, source_name, endpoint_url, fetch_status, records_ingested, error_message, response_time_ms, fetch_timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        result.health.name,
        result.health.endpoint,
        result.health.status === 'CONNECTED' ? 'SUCCESS' : result.health.status,
        ingestedCount,
        result.health.lastError || null,
        responseTimeMs,
        new Date().toISOString()
      ]
    );

    return {
      ingestedCount,
      health: result.health
    };
  }

  /**
   * Retrieve market prices with filters and freshness check
   */
  static async getMarketPrices(options: {
    commodity?: string;
    district?: string;
    marketId?: string;
    includeDemo?: boolean;
  } = {}): Promise<NormalizedMarketPrice[]> {
    let sql = `SELECT * FROM market_prices WHERE 1=1`;
    const params: any[] = [];

    if (options.commodity) {
      sql += ` AND LOWER(commodity) LIKE LOWER(?)`;
      params.push(`%${options.commodity}%`);
    }

    if (options.district) {
      sql += ` AND LOWER(district) = LOWER(?)`;
      params.push(options.district);
    }

    if (options.marketId) {
      sql += ` AND market_id = ?`;
      params.push(options.marketId);
    }

    if (!options.includeDemo) {
      sql += ` AND is_demo = 0`;
    }

    sql += ` ORDER BY arrival_date DESC, modal_price DESC LIMIT 100`;

    const records = await dbQuery<NormalizedMarketPrice>(sql, params);

    // Evaluate Freshness on retrieval
    const now = Date.now();
    return records.map(rec => {
      const retrievedTime = new Date(rec.retrieved_at).getTime();
      const ageHours = (now - retrievedTime) / (1000 * 60 * 60);
      const freshness_status: 'LIVE' | 'STALE' | 'UNAVAILABLE' = ageHours > 36 ? 'STALE' : 'LIVE';
      return {
        ...rec,
        freshness_status
      };
    });
  }

  /**
   * Get all registered APMC markets in Maharashtra
   */
  static async getApmcMarkets(district?: string) {
    let sql = `SELECT * FROM apmc_markets`;
    const params: any[] = [];
    if (district) {
      sql += ` WHERE LOWER(district) = LOWER(?)`;
      params.push(district);
    }
    sql += ` ORDER BY market_name ASC`;
    return await dbQuery(sql, params);
  }

  /**
   * Get Data Health status for all official providers
   */
  static async getDataHealth() {
    const ogdHealth = await ogdProvider.getHealth();
    const msambHealth = await msambProvider.getHealth();
    const enamHealth = await enamProvider.getHealth();

    const latestLogs = await dbQuery(
      `SELECT * FROM data_source_logs ORDER BY fetch_timestamp DESC LIMIT 15`
    );

    const recordStats = await dbQueryOne<{ total_live: number; total_demo: number }>(
      `SELECT 
        SUM(CASE WHEN is_demo = 0 THEN 1 ELSE 0 END) as total_live,
        SUM(CASE WHEN is_demo = 1 THEN 1 ELSE 0 END) as total_demo
      FROM market_prices`
    );

    return {
      providers: [ogdHealth, msambHealth, enamHealth],
      logs: latestLogs,
      stats: {
        totalLiveRecords: recordStats?.total_live || 0,
        totalDemoRecords: recordStats?.total_demo || 0
      }
    };
  }
}
