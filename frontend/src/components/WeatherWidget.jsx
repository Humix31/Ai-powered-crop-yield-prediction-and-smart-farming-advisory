import React from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  FiThermometer, FiDroplet, FiCloudRain, FiWind, FiAlertTriangle,
  FiRefreshCw, FiCloud, FiSun, FiMapPin, FiClock, FiAlertCircle
} from "react-icons/fi";

function WeatherStat({ icon: Icon, label, value, tone }) {
  const toneMap = {
    heat: "text-rose-400 bg-rose-500/15",
    water: "text-sky-400 bg-sky-500/15",
    rain: "text-blue-400 bg-blue-500/15",
    wind: "text-amber-400 bg-amber-500/15",
    leaf: "text-emerald-400 bg-emerald-500/15",
  };
  const cls = toneMap[tone] || "text-white/60 bg-white/10";
  return (
    <div className="weather-stat-card">
      <span className={`weather-stat-icon ${cls}`}>
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium truncate" style={{ color: "var(--c-text-muted)" }}>{label}</p>
        <p className="text-sm font-bold truncate" style={{ color: "var(--c-text)" }}>{value}</p>
      </div>
    </div>
  );
}

export default function WeatherWidget({ weather, loading, message, onRefresh, compact = false, error = false }) {
  const { t } = useTranslation();

  const weatherCondition = weather?.condition || weather?.forecast?.[0]?.summary || "—";
  const isDemo = weather?.source === "demo";
  const isHeavyRain = Number(weather?.rainfall || 0) > 20;
  const lastFetched = weather ? new Date().toLocaleTimeString() : null;

  if (loading) {
    return (
      <div className="glass-card flex items-center gap-3 p-4">
        <FiRefreshCw size={18} className="animate-spin text-emerald-400 shrink-0" />
        <span className="text-sm" style={{ color: "var(--c-text-muted)" }}>{t("fetchingWeather")}</span>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div className="glass-card p-5 text-center">
        <FiAlertCircle size={32} className="mx-auto mb-2 text-rose-400" />
        <p className="text-sm font-semibold" style={{ color: "var(--c-text)" }}>Weather data unavailable</p>
        <p className="text-xs mt-1" style={{ color: "var(--c-text-muted)" }}>{message || "Could not fetch weather data."}</p>
        {onRefresh && (
          <button onClick={onRefresh} className="btn-glass mt-3 text-xs">
            <FiRefreshCw size={13} /> Try again
          </button>
        )}
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="glass-card p-4 text-center">
        <FiCloud size={32} className="mx-auto mb-2" style={{ color: "var(--c-text-faint)" }} />
        <p className="text-sm" style={{ color: "var(--c-text-muted)" }}>{message || t("weatherAfterLocation")}</p>
        {onRefresh && (
          <button onClick={onRefresh} className="btn-glass mt-3 text-xs">
            {t("fetchingWeather")}
          </button>
        )}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between px-4 pt-4 pb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400/80">{t("weather")}</p>
            {isDemo && (
              <span className="text-[10px] bg-amber-400/20 text-amber-300 rounded-full px-2 py-0.5">Demo</span>
            )}
          </div>
          <p className="text-lg font-extrabold truncate" style={{ color: "var(--c-text)" }}>{weatherCondition}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <FiMapPin size={11} style={{ color: "var(--c-text-faint)" }} />
            <p className="text-xs truncate" style={{ color: "var(--c-text-faint)" }}>
              {weather.location_used || weather.district}
              {weather.location_note && ` · ${weather.location_note}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-3">
          <div className="text-right">
            <p className="text-3xl font-black" style={{ color: "var(--c-text)" }}>{weather.temperature}°</p>
            <p className="text-xs" style={{ color: "var(--c-text-faint)" }}>Celsius</p>
          </div>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-2 rounded-lg transition"
              style={{ background: "var(--c-surface)", color: "var(--c-text-muted)" }}
              title="Refresh weather"
            >
              <FiRefreshCw size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className={`grid ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"} gap-2 px-4 pb-4`}>
        <WeatherStat icon={FiDroplet} label={t("humidity")} value={`${weather.humidity}%`} tone="water" />
        <WeatherStat icon={FiCloudRain} label={t("rainfall")} value={`${weather.rainfall} mm`} tone="rain" />
        <WeatherStat icon={FiWind} label={t("wind")} value={`${weather.wind} km/h`} tone="wind" />
        <WeatherStat
          icon={isHeavyRain ? FiAlertTriangle : FiSun}
          label="Condition"
          value={isHeavyRain ? "Heavy Rain" : "Normal"}
          tone={isHeavyRain ? "heat" : "leaf"}
        />
      </div>

      {/* Farming Advisory */}
      {!compact && (
        <div className={`mx-4 mb-3 rounded-xl px-3 py-2 text-xs font-medium ${
          isHeavyRain
            ? "bg-amber-500/15 text-amber-200 border border-amber-400/20"
            : "bg-emerald-500/15 text-emerald-200 border border-emerald-400/20"
        }`}>
          {isHeavyRain ? t("heavyRainAlert") : t("normalWeatherAlert")}
        </div>
      )}

      {/* Last Updated */}
      {!compact && lastFetched && (
        <div className="px-4 pb-3 flex items-center gap-1 text-xs" style={{ color: "var(--c-text-faint)" }}>
          <FiClock size={11} />
          Last updated: {lastFetched}
          {weather.source && ` · Source: ${weather.source}`}
        </div>
      )}
    </motion.div>
  );
}
