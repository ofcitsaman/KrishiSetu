import { CONFIG } from '../config/env.js';

export interface RouteResult {
  distanceKm: number;
  travelTimeHours: number;
  source: 'OSRM_LIVE_ROUTING' | 'HAVERSINE_ESTIMATE';
  vehicleType: 'SCV_SMALL_TRUCK' | 'MGV_MEDIUM_TRUCK' | 'HCV_HEAVY_TRUCK';
  estimatedTransportCost: number;
  ratePerKm: number;
  baseCharge: number;
}

export class OSRMRoutingProvider {
  /**
   * Calculate distance between two coordinates in kilometers using Haversine formula
   */
  static haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Get authentic route distance and duration using OpenStreetMap OSRM
   */
  static async calculateRoute(
    originLat: number,
    originLon: number,
    destLat: number,
    destLon: number,
    quantityQuintals: number = 50
  ): Promise<RouteResult> {
    // Determine vehicle type based on lot load
    let vehicleType: 'SCV_SMALL_TRUCK' | 'MGV_MEDIUM_TRUCK' | 'HCV_HEAVY_TRUCK' = 'MGV_MEDIUM_TRUCK';
    let baseCharge = 1200;
    let ratePerKm = 24;

    if (quantityQuintals <= 20) {
      vehicleType = 'SCV_SMALL_TRUCK';
      baseCharge = 500;
      ratePerKm = 16;
    } else if (quantityQuintals > 70) {
      vehicleType = 'HCV_HEAVY_TRUCK';
      baseCharge = 2500;
      ratePerKm = 34;
    }

    try {
      const url = `${CONFIG.OSRM_ROUTING_URL}/${originLon},${originLat};${destLon},${destLat}?overview=false`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'KrishiSetu-Logistics/1.0' }
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json = await response.json();
        if (json.routes && json.routes.length > 0) {
          const route = json.routes[0];
          const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
          
          // Realistic commercial agricultural freight transit speed in Indian conditions:
          // - Local/urban mandi corridor (<= 35 km): ~26 km/h (city entry, toll nakas, mandi gates)
          // - District & state highways (35 - 100 km): ~32 km/h
          // - Long-haul highways (> 100 km): ~40 km/h (speed-governed loaded freight)
          const freightSpeedKmH = distanceKm <= 35 ? 26 : distanceKm <= 100 ? 32 : 40;
          const travelTimeHours = Math.round((distanceKm / freightSpeedKmH) * 10) / 10;
          const estimatedCost = Math.round(baseCharge + (distanceKm * ratePerKm));

          return {
            distanceKm,
            travelTimeHours,
            source: 'OSRM_LIVE_ROUTING',
            vehicleType,
            estimatedTransportCost: estimatedCost,
            ratePerKm,
            baseCharge
          };
        }
      }
    } catch {
      // Fallback gracefully to Haversine with standard road winding multiplier (1.28x)
    }

    const aerialDistance = this.haversineDistance(originLat, originLon, destLat, destLon);
    const distanceKm = Math.round(aerialDistance * 1.28 * 10) / 10;
    const freightSpeedKmH = distanceKm <= 35 ? 26 : distanceKm <= 100 ? 32 : 40;
    const travelTimeHours = Math.round((distanceKm / freightSpeedKmH) * 10) / 10;
    const estimatedCost = Math.round(baseCharge + (distanceKm * ratePerKm));

    return {
      distanceKm,
      travelTimeHours,
      source: 'HAVERSINE_ESTIMATE',
      vehicleType,
      estimatedTransportCost: estimatedCost,
      ratePerKm,
      baseCharge
    };
  }
}
