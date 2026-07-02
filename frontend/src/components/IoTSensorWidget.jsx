import React from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  FiThermometer, FiDroplet, FiActivity, FiWifi, FiWifiOff,
  FiZap, FiZapOff, FiClock, FiAlertCircle, FiCpu
} from "react-icons/fi";

function SensorCard({ icon: Icon, label, value, status, unit }) {
  const statusColor =
    status === "stale" ? "text-gray-400 bg-gray-500/10 opacity-70" :
    status === "good" ? "text-emerald-400 bg-emerald-500/15" :
    status === "warn" ? "text-amber-400 bg-amber-500/15" :
    status === "danger" ? "text-rose-400 bg-rose-500/15" :
    "text-sky-400 bg-sky-500/15";

  return (
    <div className="sensor-card">
      <span className={`sensor-icon ${statusColor}`}>
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-xs truncate" style={{ color: "var(--c-text-muted)" }}>{label}</p>
        <p className="text-sm font-bold truncate" style={{ color: "var(--c-text)" }}>
          {value}{unit ? <span className="text-xs font-normal ml-0.5" style={{ color: "var(--c-text-faint)" }}>{unit}</span> : null}
        </p>
      </div>
    </div>
  );
}

export default function IoTSensorWidget({ sensor, loading, compact = false }) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="glass-card p-5 flex items-center justify-center gap-3 min-h-[120px]">
        <FiActivity size={20} className="animate-pulse text-emerald-400" />
        <span className="text-sm" style={{ color: "var(--c-text-muted)" }}>Loading sensor data…</span>
      </div>
    );
  }

  if (!sensor) {
    return (
      <div className="glass-card p-6 text-center">
        <div className="flex justify-center mb-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10">
            <FiCpu size={28} style={{ color: "var(--c-text-faint)" }} />
          </span>
        </div>
        <p className="text-base font-bold mb-1" style={{ color: "var(--c-text)" }}>
          Waiting for ESP32 data
        </p>
        <p className="text-sm" style={{ color: "var(--c-text-muted)" }}>
          No sensor readings received yet. Make sure your ESP32 is powered and connected to the same network.
        </p>
        <div className="mt-4 rounded-xl p-3 text-left text-xs" style={{ background: "var(--c-surface)", border: "1px solid var(--c-border)" }}>
          <p className="font-bold mb-1" style={{ color: "var(--c-text-muted)" }}>Quick Test (curl / Postman):</p>
          <code className="block text-emerald-400 font-mono break-all">
            POST http://localhost:8000/api/sensors
          </code>
        </div>
      </div>
    );
  }

  const pumpOn = String(sensor.pump_status || "OFF").toUpperCase() === "ON";
  // Append 'Z' so the browser treats the UTC-naive timestamp from SQLite as UTC.
  // Without it, some browsers parse it as local time and the age calc is wrong.
  const tsRaw = sensor.timestamp
    ? (sensor.timestamp.endsWith("Z") || sensor.timestamp.includes("+") ? sensor.timestamp : sensor.timestamp + "Z")
    : null;
  const ageMs = tsRaw ? Date.now() - new Date(tsRaw).getTime() : Infinity;
  // 5-minute stale window: ESP32 posts every 30 s, but Render free tier cold-
  // starts and network round-trips can add many seconds of delay.
  const STALE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes
  const isStale = ageMs > STALE_THRESHOLD_MS;
  const esp32Online = !isStale;
  
  const moisture = sensor.soil_moisture ?? 0;
  const moistureStatus = isStale ? "stale" : (moisture < 30 ? "danger" : moisture > 70 ? "warn" : "good");
  const lastUpdated = sensor.timestamp ? new Date(sensor.timestamp).toLocaleTimeString() : "—";
  
  const getStatus = (val, goodCond, warnCond) => {
    if (isStale) return "stale";
    if (warnCond) return "warn";
    return "good";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-400/80">ESP32 IoT</p>
          {sensor.device_id && (
            <p className="text-[11px] mt-0.5" style={{ color: "var(--c-text-faint)" }}>Device: {sensor.device_id}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {esp32Online ? (
            <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/25 rounded-full px-2 py-0.5">
              <FiWifi size={11} /> Online
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-rose-400 bg-rose-400/10 border border-rose-400/25 rounded-full px-2 py-0.5">
              <FiWifiOff size={11} /> Offline
            </span>
          )}
        </div>
      </div>

      {/* Core Sensors */}
      <div className={`grid ${compact ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"} gap-3 px-4 pb-2`}>
        <SensorCard icon={FiThermometer} label={t("temperature")} value={sensor.temperature} unit="°C"
          status={getStatus(sensor.temperature, null, sensor.temperature > 40)} />
        <SensorCard icon={FiDroplet} label={t("humidity")} value={`${sensor.humidity}`} unit="%"
          status={getStatus(sensor.humidity, null, sensor.humidity > 80)} />
        <SensorCard icon={FiActivity} label={t("soilMoisture")} value={`${Math.round(moisture)}`} unit="%"
          status={moistureStatus} />
        <SensorCard
          icon={pumpOn ? FiZap : FiZapOff}
          label={t("pumpStatus")}
          value={pumpOn ? "ON" : "OFF"}
          status={isStale ? "stale" : (pumpOn ? "good" : "danger")}
        />
        {!compact && null}
      </div>

      {/* NPK Values — full mode: detailed cards; compact mode: inline row */}
      {(sensor.nitrogen != null || sensor.phosphorus != null || sensor.potassium != null) && (
        <div className="px-4 pb-3">
          {compact ? (
            /* Compact: single row with pump + NPK inline */
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  pumpOn
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-rose-500/10 text-rose-400"
                }`}
              >
                Pump: {pumpOn ? "ON" : "OFF"}
              </span>
              {sensor.nitrogen != null && (
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold">
                  N {sensor.nitrogen.toFixed(0)}
                </span>
              )}
              {sensor.phosphorus != null && (
                <span className="text-xs px-2 py-1 rounded-full bg-amber-500/10 text-amber-400 font-semibold">
                  P {sensor.phosphorus.toFixed(0)}
                </span>
              )}
              {sensor.potassium != null && (
                <span className="text-xs px-2 py-1 rounded-full bg-sky-500/10 text-sky-400 font-semibold">
                  K {sensor.potassium.toFixed(0)}
                </span>
              )}
            </div>
          ) : (
            /* Full mode: labeled cards */
            <>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: "var(--c-text-faint)" }}>NPK Nutrients (mg/kg)</p>
              <div className="grid grid-cols-3 gap-3">
                {sensor.nitrogen != null && (
                  <div className="rounded-xl p-2.5 text-center" style={{ background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.15)" }}>
                    <p className="text-xs font-bold text-emerald-400">{sensor.nitrogen.toFixed(1)}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--c-text-faint)" }}>Nitrogen</p>
                  </div>
                )}
                {sensor.phosphorus != null && (
                  <div className="rounded-xl p-2.5 text-center" style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.15)" }}>
                    <p className="text-xs font-bold text-amber-400">{sensor.phosphorus.toFixed(1)}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--c-text-faint)" }}>Phosphorus</p>
                  </div>
                )}
                {sensor.potassium != null && (
                  <div className="rounded-xl p-2.5 text-center" style={{ background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.15)" }}>
                    <p className="text-xs font-bold text-sky-400">{sensor.potassium.toFixed(1)}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--c-text-faint)" }}>Potassium</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 pb-3 flex items-center justify-between text-xs" style={{ color: "var(--c-text-faint)" }}>
        <div className="flex items-center gap-1">
          <FiClock size={11} />
          Last received: {lastUpdated}
        </div>
        {isStale && (
          <span className="text-rose-400">ESP32 is offline now</span>
        )}
      </div>
    </motion.div>
  );
}
