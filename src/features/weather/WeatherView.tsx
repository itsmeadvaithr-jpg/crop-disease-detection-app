import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CloudSun,
  Droplets,
  Wind,
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw,
  Umbrella,
  Calendar
} from 'lucide-react';
import { db } from '../../services/db';
import { WeatherService } from '../../services/weather';
import { WeatherData } from '../../types';
import { currentRegion } from '../../config/regionConfig';
import { useLanguage } from '../../i18n/LanguageContext';

export const WeatherView: React.FC = () => {
  const { t } = useLanguage();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const cachedWeather = useLiveQuery(() => db.cachedWeather.orderBy('fetchedAt').last(), []);

  const farmLat = settings?.farmLocation?.latitude || currentRegion.defaultCenter[0];
  const farmLon = settings?.farmLocation?.longitude || currentRegion.defaultCenter[1];

  const loadWeather = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await WeatherService.fetchFarmWeather(farmLat, farmLon);
      setWeather(data);
    } catch {
      setErrorMsg('Could not fetch latest weather. Showing cached data.');
      if (cachedWeather) {
        setWeather(cachedWeather);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (cachedWeather) {
      setWeather(cachedWeather);
    }
    loadWeather();
  }, [farmLat, farmLon]);

  const timeSinceFetch = weather
    ? Math.round((Date.now() - weather.fetchedAt) / (1000 * 60 * 60))
    : 0;

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto space-y-4">
      {/* Header & Refresh */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CloudSun className="w-6 h-6 text-agri-700 shrink-0" />
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">{t.weather.title}</h2>
            <p className="text-xs text-slate-500">
              Farm Coordinates: {farmLat.toFixed(2)}°N, {farmLon.toFixed(2)}°E
            </p>
          </div>
        </div>

        <button
          onClick={loadWeather}
          disabled={isLoading}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-agri-50 hover:bg-agri-100 text-agri-800 text-xs font-bold border border-agri-300 active:scale-95 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {errorMsg && (
        <div className="bg-amber-50 border border-amber-300 p-2.5 rounded-xl text-xs font-semibold text-amber-900">
          {errorMsg}
        </div>
      )}

      {weather && timeSinceFetch > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-xs font-semibold text-amber-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            {t.weather.lastUpdated} {timeSinceFetch === 1 ? '1 hour ago' : `${timeSinceFetch} hours ago`}. (Cached offline)
          </span>
        </div>
      )}

      {weather && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Current Conditions Card */}
            <div className="lg:col-span-5 bg-gradient-to-br from-agri-700 to-agri-900 text-white rounded-3xl p-5 sm:p-6 shadow-lg flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-agri-200">
                    Current Farm Weather
                  </span>
                  <div className="text-4xl font-black mt-1">{weather.currentTemp}°C</div>
                  <p className="text-sm font-semibold text-agri-100">{weather.weatherText}</p>
                </div>
                <CloudSun className="w-16 h-16 text-amber-300 stroke-[1.5]" />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-agri-600/60 text-center">
                <div className="p-2 bg-agri-800/60 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-agri-200 block">Humidity</span>
                  <span className="text-sm sm:text-base font-black flex items-center justify-center gap-1">
                    <Droplets className="w-4 h-4 text-sky-300" />
                    {weather.humidity}%
                  </span>
                </div>
                <div className="p-2 bg-agri-800/60 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-agri-200 block">Wind</span>
                  <span className="text-sm sm:text-base font-black flex items-center justify-center gap-1">
                    <Wind className="w-4 h-4 text-teal-300" />
                    {weather.windSpeed} km/h
                  </span>
                </div>
                <div className="p-2 bg-agri-800/60 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-agri-200 block">Rain Risk</span>
                  <span className="text-sm sm:text-base font-black flex items-center justify-center gap-1">
                    <Umbrella className="w-4 h-4 text-amber-300" />
                    {weather.precipitationProb}%
                  </span>
                </div>
              </div>
            </div>

            {/* Disease Risk & Spray Window */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm space-y-3">
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>{t.weather.diseaseRisk}</span>
                </h3>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border">
                    <span className="font-bold text-slate-700">Fungal Spore Risk</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-black uppercase text-[10px] ${
                        weather.diseaseRiskFactors.fungalRisk === 'high'
                          ? 'bg-rose-100 text-rose-800'
                          : weather.diseaseRiskFactors.fungalRisk === 'medium'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {weather.diseaseRiskFactors.fungalRisk}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border">
                    <span className="font-bold text-slate-700">Bacterial Blight Risk</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-black uppercase text-[10px] ${
                        weather.diseaseRiskFactors.bacterialRisk === 'high'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {weather.diseaseRiskFactors.bacterialRisk}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 bg-agri-50 p-2.5 rounded-xl border border-agri-200">
                  {weather.humidity > 75
                    ? 'High humidity (>75%) accelerates germination of fungal spores on leaf surfaces. Inspect plants closely.'
                    : 'Moderate humidity levels reduce immediate fungal proliferation.'}
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm space-y-3">
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-agri-600" />
                  <span>{t.weather.sprayWindow}</span>
                </h3>

                <div
                  className={`p-3 rounded-xl border-2 font-bold text-xs flex items-start gap-2 ${
                    weather.diseaseRiskFactors.sprayRecommendation === 'favorable'
                      ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                      : weather.diseaseRiskFactors.sprayRecommendation === 'caution_wind'
                      ? 'bg-amber-50 text-amber-950 border-amber-300'
                      : 'bg-rose-50 text-rose-950 border-rose-300'
                  }`}
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-current shrink-0 mt-1" />
                  <span>{weather.diseaseRiskFactors.adviceNotes}</span>
                </div>

                <ul className="text-[11px] text-slate-500 space-y-1 list-disc pl-4">
                  <li>Ideal spray speed: 5 - 12 km/h (calm mornings)</li>
                  <li>Rain wash-off threshold: Avoid if rain is forecast within 4 hours</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 7-Day Forecast */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-agri-700" />
              <span>{t.weather.forecast7Days}</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {weather.forecastDaily.map((day, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1"
                >
                  <span className="text-[11px] font-black text-slate-700 block">
                    {idx === 0 ? 'Today' : day.date.slice(5)}
                  </span>
                  <div className="text-sm font-black text-slate-900">
                    {day.tempMax}° / <span className="text-slate-500 font-normal">{day.tempMin}°</span>
                  </div>
                  <span className="text-[10px] font-bold text-sky-700 block">
                    💧 {day.precipitationProb}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
