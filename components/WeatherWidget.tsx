"use client";

import { useEffect, useState } from "react";
import { Droplets, Wind, Thermometer, RefreshCw } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import type { TranslationDict } from "@/lib/i18n";

type WeatherData = {
  temp: number;
  tempMax: number;
  tempMin: number;
  humidity: number;
  precipToday: number;
  windSpeed: number;
  weatherCode: number;
  fetchedAt: number;
};

const CACHE_KEY = "ky-farms-weather";
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes
const DEFAULT_LAT = 8.75;
const DEFAULT_LON = 38.98; // Bishoftu / Debre Zeit fallback

function weatherInfo(code: number, w: TranslationDict["weather"]): { emoji: string; label: string } {
  if (code === 0)  return { emoji: "☀️",  label: w.clearSky };
  if (code <= 2)   return { emoji: "🌤️", label: w.mostlyClear };
  if (code === 3)  return { emoji: "☁️",  label: w.overcast };
  if (code <= 48)  return { emoji: "🌫️", label: w.foggy };
  if (code <= 55)  return { emoji: "🌦️", label: w.drizzle };
  if (code <= 65)  return { emoji: "🌧️", label: w.rain };
  if (code <= 77)  return { emoji: "🌨️", label: w.snow };
  if (code <= 82)  return { emoji: "🌦️", label: w.rainShowers };
  if (code <= 99)  return { emoji: "⛈️",  label: w.thunderstorm };
  return { emoji: "🌡️", label: "—" };
}

async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=1&timezone=auto`;
  const res = await fetch(url);
  const json = await res.json();
  return {
    temp: Math.round(json.current.temperature_2m),
    tempMax: Math.round(json.daily.temperature_2m_max[0]),
    tempMin: Math.round(json.daily.temperature_2m_min[0]),
    humidity: json.current.relative_humidity_2m,
    precipToday: json.daily.precipitation_sum[0] ?? 0,
    windSpeed: Math.round(json.current.wind_speed_10m),
    weatherCode: json.current.weather_code,
    fetchedAt: Date.now(),
  };
}

export function WeatherWidget() {
  const { t } = useLanguage();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load(force = false) {
    setLoading(true);
    setError(false);
    try {
      if (!force) {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as WeatherData | null;
        if (cached && Date.now() - cached.fetchedAt < CACHE_TTL) {
          setWeather(cached);
          setLoading(false);
          return;
        }
      }

      const coords = await new Promise<{ lat: number; lon: number }>((resolve) => {
        if (!navigator.geolocation) { resolve({ lat: DEFAULT_LAT, lon: DEFAULT_LON }); return; }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
          () => resolve({ lat: DEFAULT_LAT, lon: DEFAULT_LON }),
          { timeout: 5000 }
        );
      });

      const data = await fetchWeather(coords.lat, coords.lon);
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      setWeather(data);
    } catch {
      setError(true);
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="bg-[#faf6ea] rounded-2xl p-4 border border-[#3d4a2a]/10 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#e8dfc8] animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 bg-[#e8dfc8] rounded-lg animate-pulse" />
          <div className="h-3 w-36 bg-[#e8dfc8] rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="bg-[#faf6ea] rounded-2xl p-4 border border-[#3d4a2a]/10 flex items-center justify-between">
        <span className="text-sm text-[#3d4a2a]/50">{t.weather.unavailable}</span>
        <button onClick={() => load(true)} className="text-xs text-[#6b8c3a] font-medium flex items-center gap-1">
          <RefreshCw size={12} /> {t.weather.retry}
        </button>
      </div>
    );
  }

  const { emoji, label } = weatherInfo(weather.weatherCode, t.weather);
  const ageMin = Math.round((Date.now() - weather.fetchedAt) / 60000);

  return (
    <div className="bg-[#faf6ea] rounded-2xl p-4 border border-[#3d4a2a]/10">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-3xl leading-none">{emoji}</span>
          <div>
            <p className="font-serif text-2xl text-[#2d3820] leading-none">{weather.temp}°C</p>
            <p className="text-xs text-[#3d4a2a]/60 mt-0.5">{label} · {weather.tempMin}° – {weather.tempMax}°</p>
          </div>
        </div>
        <button
          onClick={() => load(true)}
          aria-label={t.weather.refreshWeather}
          className="p-1.5 rounded-full hover:bg-[#3d4a2a]/10 transition-colors text-[#3d4a2a]/30"
        >
          <RefreshCw size={13} />
        </button>
      </div>

      <div className="flex gap-4 text-xs text-[#3d4a2a]/60">
        <span className="flex items-center gap-1">
          <Droplets size={12} className="text-[#6b8c3a]" />
          {weather.precipToday > 0 ? `${weather.precipToday.toFixed(1)} ${t.weather.mmToday}` : t.weather.noRainToday}
        </span>
        <span className="flex items-center gap-1">
          <Thermometer size={12} className="text-[#c9952b]" />
          {weather.humidity}% {t.weather.humidity}
        </span>
        <span className="flex items-center gap-1">
          <Wind size={12} className="text-[#3d4a2a]/50" />
          {weather.windSpeed} km/h
        </span>
      </div>

      {ageMin > 5 && (
        <p className="text-[10px] text-[#3d4a2a]/30 mt-2">{t.weather.updatedAgo(ageMin)}</p>
      )}
    </div>
  );
}
