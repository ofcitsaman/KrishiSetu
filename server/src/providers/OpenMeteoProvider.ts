import { CONFIG } from '../config/env.js';

export interface WeatherData {
  district: string;
  temperatureC: number;
  windSpeedKmH: number;
  weatherCode: number;
  conditionDescription: string;
  forecast: Array<{
    date: string;
    maxTempC: number;
    minTempC: number;
    precipitationMm: number;
    rainRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  }>;
  source: string;
  retrievedAt: string;
}

export class OpenMeteoProvider {
  static getConditionName(code: number): string {
    if (code === 0) return 'Clear Sky';
    if (code <= 3) return 'Partly Cloudy';
    if (code <= 48) return 'Foggy / Mist';
    if (code <= 55) return 'Light Drizzle';
    if (code <= 65) return 'Rain Showers';
    if (code <= 82) return 'Heavy Rainfall';
    if (code <= 99) return 'Thunderstorm';
    return 'Overcast';
  }

  static async getWeather(lat: number, lon: number, district: string): Promise<WeatherData | null> {
    try {
      const url = `${CONFIG.OPEN_METEO_URL}?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode&timezone=Asia%2FKolkata`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'KrishiSetu-AgroWeather/1.0' }
      });
      clearTimeout(timeoutId);

      if (!response.ok) return null;

      const data = await response.json();
      const current = data.current_weather;
      const daily = data.daily;

      const forecast = (daily.time || []).slice(0, 5).map((dateStr: string, idx: number) => {
        const precip = daily.precipitation_sum?.[idx] || 0;
        let rainRisk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
        if (precip > 15) rainRisk = 'HIGH';
        else if (precip > 3) rainRisk = 'MEDIUM';

        return {
          date: dateStr,
          maxTempC: daily.temperature_2m_max?.[idx] || 30,
          minTempC: daily.temperature_2m_min?.[idx] || 22,
          precipitationMm: precip,
          rainRisk
        };
      });

      return {
        district,
        temperatureC: current.temperature,
        windSpeedKmH: current.windspeed,
        weatherCode: current.weathercode,
        conditionDescription: this.getConditionName(current.weathercode),
        forecast,
        source: 'Open-Meteo Meteorological Service',
        retrievedAt: new Date().toISOString()
      };
    } catch {
      return null;
    }
  }
}
