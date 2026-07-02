import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiFeather, FiCloudRain, FiCpu, FiClock, FiTrendingUp, FiShield,
  FiMapPin, FiArrowRight, FiActivity
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import WeatherWidget from "../components/WeatherWidget";
import IoTSensorWidget from "../components/IoTSensorWidget";
import { getWeather, getPredictionHistory, getLatestSensorData } from "../services/api";
import { getDistrictLabel } from "../districtLabels.js";

function QuickStatCard({ icon: Icon, label, value, color, to }) {
  const content = (
    <motion.div
      whileHover={{ y: -2 }}
      className="glass-card p-5 flex items-center gap-4 cursor-pointer h-full"
    >
      <span className={`p-3 rounded-xl shrink-0 ${color}`}>
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium truncate" style={{ color: "var(--c-text-muted)" }}>{label}</p>
        <p className="text-base font-black truncate mt-0.5" style={{ color: "var(--c-text)" }}>{value}</p>
      </div>
      <FiArrowRight size={14} className="shrink-0" style={{ color: "var(--c-text-faint)" }} />
    </motion.div>
  );
  return to ? <Link to={to} className="block">{content}</Link> : content;
}

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const lang = i18n.resolvedLanguage || i18n.language;

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherMessage, setWeatherMessage] = useState("");

  const [sensor, setSensor] = useState(null);
  const [sensorLoading, setSensorLoading] = useState(true);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const district = session?.district || "";
  const taluk = session?.taluk || "";
  const village = session?.village || "";
  const districtName = district ? getDistrictLabel(district, lang) : "Tamil Nadu";

  useEffect(() => {
    if (district) {
      setWeatherLoading(true);
      getWeather({ district, taluk, village })
        .then((d) => { setWeather(d); setWeatherLoading(false); })
        .catch(() => { setWeatherMessage(t("weatherFailed")); setWeatherLoading(false); });
    }
  }, [district, taluk, village]);

  useEffect(() => {
    getLatestSensorData()
      .then((d) => { setSensor(d); setSensorLoading(false); })
      .catch(() => { setSensor(null); setSensorLoading(false); });
    getPredictionHistory()
      .then((d) => { setHistory(d || []); setHistoryLoading(false); })
      .catch(() => { setHistory([]); setHistoryLoading(false); });

    const timer = setInterval(() => {
      getLatestSensorData().then((d) => setSensor(d)).catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const latestPrediction = history[0];

  return (
    <div className="page-container">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-7"
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-emerald-400 text-xl">🌾</span>
          <p className="text-sm font-medium" style={{ color: "var(--c-text-muted)" }}>Welcome back</p>
        </div>
        <h1 className="text-3xl font-black" style={{ color: "var(--c-text)" }}>{session?.name}</h1>
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          <FiShield size={13} className="text-emerald-400" />
          <span className="text-sm capitalize" style={{ color: "var(--c-text-muted)" }}>{session?.role}</span>
          {district && (
            <>
              <span style={{ color: "var(--c-text-faint)" }}>·</span>
              <FiMapPin size={12} style={{ color: "var(--c-text-faint)" }} />
              <span className="text-sm" style={{ color: "var(--c-text-faint)" }}>{districtName}</span>
            </>
          )}
        </div>
      </motion.div>

      {/* Quick Stats — 4 cols desktop, 2 tablet, 1 mobile */}
      <div className="dash-grid-4 mb-6">
        <QuickStatCard
          icon={FiFeather}
          label="Start Predicting"
          value="Predict Yield"
          color="bg-emerald-500/20 text-emerald-400"
          to="/predict"
        />
        <QuickStatCard
          icon={FiCloudRain}
          label={t("weather")}
          value={weather ? `${weather.temperature}°C` : "—"}
          color="bg-sky-500/20 text-sky-400"
          to="/weather"
        />
        <QuickStatCard
          icon={FiTrendingUp}
          label="Total Predictions"
          value={historyLoading ? "…" : history.length}
          color="bg-violet-500/20 text-violet-400"
          to="/history"
        />
        <QuickStatCard
          icon={FiCpu}
          label="ESP32 Sensor"
          value={sensor ? `${sensor.temperature}°C` : "No data"}
          color="bg-amber-500/20 text-amber-400"
          to="/sensors"
        />
      </div>

      {/* Middle Row — Weather & IoT */}
      <div className="dash-grid-2 mb-6">
        <div className="flex flex-col gap-3">
          <h2 className="section-heading">{t("weather")}</h2>
          <WeatherWidget
            weather={weather}
            loading={weatherLoading}
            message={weatherMessage}
            compact
          />
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="section-heading">IoT Sensor Dashboard</h2>
          <IoTSensorWidget sensor={sensor} loading={sensorLoading} compact />
        </div>
      </div>

      {/* Bottom Row — Latest Prediction & Advisory */}
      <div className="dash-grid-2">
        {/* Latest Prediction */}
        <div className="flex flex-col gap-3">
          <h2 className="section-heading">Latest Prediction</h2>
          {historyLoading ? (
            <div className="glass-card p-5 animate-pulse text-sm" style={{ color: "var(--c-text-faint)" }}>
              {t("authWorking")}
            </div>
          ) : latestPrediction ? (
            <motion.div className="glass-card p-5 flex-1">
              <div className="flex items-center justify-between mb-3">
                <span className="pill-badge">{latestPrediction.crop}</span>
                <span className="text-xs" style={{ color: "var(--c-text-faint)" }}>{latestPrediction.season}</span>
              </div>
              <p className="text-4xl font-black mb-1" style={{ color: "var(--c-emerald)" }}>
                {latestPrediction.prediction}
                <span className="text-sm font-medium ml-2" style={{ color: "var(--c-text-faint)" }}>tons/ha</span>
              </p>
              <p className="text-sm" style={{ color: "var(--c-text-muted)" }}>
                <FiMapPin size={12} className="inline mr-1" />
                {latestPrediction.district}{latestPrediction.taluk ? ` / ${latestPrediction.taluk}` : ""}
              </p>
              <Link to="/history" className="inline-flex items-center gap-1 mt-3 text-xs font-semibold" style={{ color: "var(--c-emerald)" }}>
                View all history <FiArrowRight size={12} />
              </Link>
            </motion.div>
          ) : (
            <div className="glass-card p-5 text-center flex-1">
              <FiActivity size={28} className="mx-auto mb-2" style={{ color: "var(--c-text-faint)" }} />
              <p className="text-sm" style={{ color: "var(--c-text-muted)" }}>No predictions yet.</p>
              <Link to="/predict" className="btn-emerald mt-3 text-xs inline-flex items-center gap-1">
                Make first prediction <FiArrowRight size={11} />
              </Link>
            </div>
          )}
        </div>

        {/* Farming Advisory */}
        <div className="flex flex-col gap-3">
          <h2 className="section-heading">Farming Advisory</h2>
          <div className="glass-card p-5 space-y-3 flex-1">
            {weather && Number(weather.rainfall) > 20 ? (
              <div className="advisory-card advisory-warn">
                <span className="text-lg shrink-0">⚠️</span>
                <div>
                  <p className="font-bold text-sm" style={{ color: "var(--c-text)" }}>Heavy Rain Alert</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--c-text-muted)" }}>{t("heavyRainAlert")}</p>
                </div>
              </div>
            ) : (
              <div className="advisory-card advisory-good">
                <span className="text-lg shrink-0">☀️</span>
                <div>
                  <p className="font-bold text-sm" style={{ color: "var(--c-text)" }}>Good Farming Weather</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--c-text-muted)" }}>{t("normalWeatherAlert")}</p>
                </div>
              </div>
            )}
            <div className="advisory-card advisory-info">
              <span className="text-lg shrink-0">💧</span>
              <div>
                <p className="font-bold text-sm" style={{ color: "var(--c-text)" }}>Soil Moisture Check</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--c-text-muted)" }}>
                  {sensor
                    ? `Current: ${Math.round(sensor.soil_moisture ?? 0)}% — ${sensor.soil_moisture < 30 ? "Needs irrigation" : "Moisture is adequate"}`
                    : "Connect ESP32 sensor for real-time readings."}
                </p>
              </div>
            </div>
            <Link to="/predict" className="btn-emerald w-full text-center text-sm mt-2">
              Get Full Crop Prediction →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
