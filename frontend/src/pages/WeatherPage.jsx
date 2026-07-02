import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { FiRefreshCw } from "react-icons/fi";
import WeatherWidget from "../components/WeatherWidget";
import LocationSelector from "../components/LocationSelector";
import { getWeather } from "../services/api";
import { districts, getTaluks } from "../data/tamilNaduLocations.js";
import { getDistrictLabel } from "../districtLabels.js";
import { useAuth } from "../context/AuthContext";

export default function WeatherPage() {
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const lang = i18n.resolvedLanguage || i18n.language;

  const [location, setLocation] = useState({
    district: session?.district || districts[0] || "",
    taluk: session?.taluk || getTaluks(session?.district || districts[0] || "")[0] || "",
    village: session?.village || "",
  });
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("");

  const districtName = getDistrictLabel(location.district, lang);

  async function fetchWeather(loc) {
    if (!loc?.district) return;
    setLoading(true);
    setError(false);
    setMessage(t("fetchingWeather"));
    setWeather(null);
    try {
      const data = await getWeather(loc);
      setWeather(data);
      if (data?.source === "demo") {
        setMessage(t("demoWeatherNote"));
      } else {
        setMessage(t("liveWeatherUpdated"));
      }
    } catch (err) {
      setError(true);
      setMessage(t("weatherFailed"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather(location);
  }, [location.district, location.taluk, location.village]);

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "var(--c-text)" }}>{t("weather")}</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--c-text-muted)" }}>
            District-level live weather data
          </p>
        </div>
        <button
          onClick={() => fetchWeather(location)}
          disabled={loading}
          className="btn-glass flex items-center gap-2"
        >
          <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Location Selector */}
      <div className="glass-card p-4 mb-5">
        <LocationSelector value={location} onChange={setLocation} />
        <p className="form-hint mt-3">
          Weather coordinates based on selected location (Village > Taluk > District).
          {weather?.source === "demo" && " (Demo data — configure OpenWeatherMap API key for live data)"}
        </p>
      </div>

      {/* Main Weather Widget */}
      <WeatherWidget
        weather={weather}
        loading={loading}
        message={message}
        error={error}
        onRefresh={() => fetchWeather(location)}
      />

      {/* Forecast */}
      {weather?.forecast && weather.forecast.length > 0 && (
        <div className="mt-5">
          <h2 className="section-heading mb-3">Forecast</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {weather.forecast.map((fc, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="glass-card p-4 text-center"
              >
                <p className="text-xs font-medium" style={{ color: "var(--c-text-faint)" }}>{fc.time}</p>
                <p className="text-2xl font-black mt-1" style={{ color: "var(--c-text)" }}>{fc.temperature}°</p>
                <p className="text-xs text-sky-400 mt-1">{fc.rainfall} mm</p>
                <p className="text-xs mt-1 truncate" style={{ color: "var(--c-text-muted)" }}>{fc.summary}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Farming Advisory */}
      {weather && (
        <div className="mt-5">
          <h2 className="section-heading mb-3">Farming Advisory</h2>
          <div className="glass-card p-5 space-y-3">
            <div className={`advisory-card ${Number(weather.rainfall) > 20 ? "advisory-warn" : "advisory-good"}`}>
              <span className="text-xl">{Number(weather.rainfall) > 20 ? "⚠️" : "☀️"}</span>
              <div>
                <p className="font-bold text-sm" style={{ color: "var(--c-text)" }}>
                  {Number(weather.rainfall) > 20 ? t("heavyRainAlert") : t("normalWeatherAlert")}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--c-text-muted)" }}>
                  Based on {districtName} weather data
                </p>
              </div>
            </div>
            {Number(weather.temperature) > 38 && (
              <div className="advisory-card advisory-warn">
                <span className="text-xl">🌡️</span>
                <p className="font-bold text-sm text-amber-200">High Temperature Alert: Consider irrigation to reduce heat stress.</p>
              </div>
            )}
            {Number(weather.humidity) > 80 && (
              <div className="advisory-card advisory-info">
                <span className="text-xl">💧</span>
                <p className="font-bold text-sm text-sky-200">High Humidity: Monitor for fungal disease on crops.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
