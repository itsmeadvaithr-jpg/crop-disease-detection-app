import { WeatherData } from '../types';
import { db } from './db';

/**
 * Open-Meteo Weather Service (Free, No API key required)
 * Provides 7-day agricultural forecast and calculates disease risk indices.
 */
export class WeatherService {
  public static async fetchFarmWeather(
    latitude: number,
    longitude: number
  ): Promise<WeatherData> {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,relative_humidity_2m_mean&timezone=auto`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Weather fetch failed: ${res.statusText}`);
      }
      const data = await res.json();

      const currentTemp = Math.round(data.current?.temperature_2m || 25);
      const humidity = Math.round(data.current?.relative_humidity_2m || 65);
      const windSpeed = Math.round(data.current?.wind_speed_10m || 8);
      const weatherCode = data.current?.weather_code || 0;

      const dailyTimes = data.daily?.time || [];
      const tempMaxArr = data.daily?.temperature_2m_max || [];
      const tempMinArr = data.daily?.temperature_2m_min || [];
      const precipProbArr = data.daily?.precipitation_probability_max || [];
      const dailyHumidityArr = data.daily?.relative_humidity_2m_mean || [];
      const dailyCodes = data.daily?.weather_code || [];

      const forecastDaily = dailyTimes.slice(0, 7).map((timeStr: string, idx: number) => ({
        date: timeStr,
        tempMax: Math.round(tempMaxArr[idx] ?? currentTemp),
        tempMin: Math.round(tempMinArr[idx] ?? currentTemp - 5),
        precipitationProb: precipProbArr[idx] ?? 10,
        humidity: Math.round(dailyHumidityArr[idx] ?? humidity),
        weatherCode: dailyCodes[idx] ?? 0
      }));

      const todayMax = forecastDaily[0]?.tempMax ?? currentTemp + 2;
      const todayMin = forecastDaily[0]?.tempMin ?? currentTemp - 4;
      const todayRainProb = forecastDaily[0]?.precipitationProb ?? 15;

      // Calculate agricultural disease risk factors
      // Warm (20-30°C) + High Humidity (>75%) = High Fungal Spore Risk
      let fungalRisk: 'low' | 'medium' | 'high' = 'low';
      if (humidity > 78 && currentTemp >= 18 && currentTemp <= 32) {
        fungalRisk = 'high';
      } else if (humidity > 65) {
        fungalRisk = 'medium';
      }

      // Warm + Rain splash = Bacterial blight risk
      let bacterialRisk: 'low' | 'medium' | 'high' = 'low';
      if (todayRainProb > 50 && currentTemp > 24) {
        bacterialRisk = 'high';
      } else if (todayRainProb > 30) {
        bacterialRisk = 'medium';
      }

      // Spray window recommendation
      let sprayRecommendation: 'favorable' | 'caution_wind' | 'avoid_rain' | 'unfavorable' = 'favorable';
      let adviceNotes = 'Conditions are favorable for spraying. Apply in early morning when wind is calm.';

      if (todayRainProb > 40) {
        sprayRecommendation = 'avoid_rain';
        adviceNotes = `Rain probability is ${todayRainProb}%. Avoid chemical spraying to prevent wash-off and environmental run-off.`;
      } else if (windSpeed > 15) {
        sprayRecommendation = 'caution_wind';
        adviceNotes = `Wind speed is ${windSpeed} km/h. Caution: High drift risk. Spray only with low-drift nozzles or postpone.`;
      }

      const weatherResult: WeatherData = {
        latitude,
        longitude,
        currentTemp,
        tempMax: todayMax,
        tempMin: todayMin,
        humidity,
        weatherCode,
        weatherText: getWeatherDescription(weatherCode),
        windSpeed,
        precipitationProb: todayRainProb,
        forecastDaily,
        diseaseRiskFactors: {
          fungalRisk,
          bacterialRisk,
          pestRisk: currentTemp > 28 ? 'medium' : 'low',
          sprayRecommendation,
          adviceNotes
        },
        fetchedAt: Date.now()
      };

      // Save to Dexie cache for offline access
      await db.cachedWeather.clear();
      await db.cachedWeather.put(weatherResult);

      return weatherResult;
    } catch (err) {
      console.warn('Network weather fetch failed, loading offline cache:', err);
      const cached = await db.cachedWeather.orderBy('fetchedAt').last();
      if (cached) {
        return cached;
      }
      throw err;
    }
  }
}

function getWeatherDescription(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1 || code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code >= 45 && code <= 48) return 'Morning Fog';
  if (code >= 51 && code <= 55) return 'Light Drizzle';
  if (code >= 61 && code <= 65) return 'Moderate Rain';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy / Mild';
}
