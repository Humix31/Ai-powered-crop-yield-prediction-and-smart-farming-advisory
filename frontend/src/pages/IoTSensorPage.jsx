import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { FiRefreshCw, FiSliders, FiSave } from "react-icons/fi";
import IoTSensorWidget from "../components/IoTSensorWidget";
import { getLatestSensorData, getSensorHistory, getSensorCalibration, saveSensorCalibration } from "../services/api";

export default function IoTSensorPage() {
  const { t } = useTranslation();

  const [sensor, setSensor] = useState(null);
  const [sensorLoading, setSensorLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [calibration, setCalibration] = useState({ dry_value: 3500, wet_value: 1200, pump_on_below: 35, pump_off_above: 65 });
  const [calibMsg, setCalibMsg] = useState("");
  const [showCalib, setShowCalib] = useState(false);

  useEffect(() => {
    loadLatest();
    loadHistory();
    getSensorCalibration().then(setCalibration).catch(() => {});
    const timer = setInterval(loadLatest, 5000);
    return () => clearInterval(timer);
  }, []);

  async function loadLatest() {
    try {
      const d = await getLatestSensorData();
      setSensor(d);
    } catch {
      setSensor(null);
    } finally {
      setSensorLoading(false);
    }
  }

  async function loadHistory() {
    try {
      const h = await getSensorHistory();
      setHistory(h || []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleSaveCalibration() {
    try {
      const data = await saveSensorCalibration({
        dry_value: Number(calibration.dry_value),
        wet_value: Number(calibration.wet_value),
        pump_on_below: Number(calibration.pump_on_below),
        pump_off_above: Number(calibration.pump_off_above),
      });
      setCalibration(data);
      setCalibMsg(t("calibrationSaved"));
    } catch (err) {
      setCalibMsg(err?.response?.data?.detail || t("calibrationFailed"));
    }
  }

  function setCurrentRawAs(type) {
    if (!sensor?.soil_raw) { setCalibMsg(t("noRawSoilValue")); return; }
    setCalibration((c) => ({ ...c, [type]: Number(sensor.soil_raw) }));
    setCalibMsg(type === "dry_value" ? t("dryValueSelected") : t("wetValueSelected"));
  }

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "var(--c-text)" }}>IoT Sensor Dashboard</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--c-text-muted)" }}>
            Live ESP32 field sensor monitoring — auto-updates every 5s
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button onClick={loadLatest} className="btn-glass flex items-center gap-2 text-sm">
            <FiRefreshCw size={14} className={sensorLoading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button onClick={() => setShowCalib(s => !s)} className="btn-glass flex items-center gap-2 text-sm">
            <FiSliders size={14} />
            Calibration
          </button>
        </div>
      </div>

      {/* Main Sensor Widget */}
      <IoTSensorWidget sensor={sensor} loading={sensorLoading} />

      {/* Calibration Panel */}
      {showCalib && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5 mt-5"
        >
          <h2 className="section-heading mb-4">{t("iotCalibration")}</h2>
          <p className="text-xs mb-4" style={{ color: "var(--c-text-faint)" }}>{t("calibrationSteps")}</p>

          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div className="form-group">
              <label className="form-label">{t("dryValue")}</label>
              <input className="form-field" type="number"
                value={calibration.dry_value}
                onChange={(e) => setCalibration(c => ({ ...c, dry_value: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">{t("wetValue")}</label>
              <input className="form-field" type="number"
                value={calibration.wet_value}
                onChange={(e) => setCalibration(c => ({ ...c, wet_value: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">{t("pumpOnBelow")}</label>
              <input className="form-field" type="number" min="0" max="100"
                value={calibration.pump_on_below}
                onChange={(e) => setCalibration(c => ({ ...c, pump_on_below: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">{t("pumpOffAbove")}</label>
              <input className="form-field" type="number" min="0" max="100"
                value={calibration.pump_off_above}
                onChange={(e) => setCalibration(c => ({ ...c, pump_off_above: Number(e.target.value) }))} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            <button onClick={() => setCurrentRawAs("dry_value")} className="btn-glass text-sm">
              {t("setCurrentDry")}
            </button>
            <button onClick={() => setCurrentRawAs("wet_value")} className="btn-glass text-sm">
              {t("setCurrentWet")}
            </button>
          </div>

          <button onClick={handleSaveCalibration} className="btn-emerald flex items-center gap-2">
            <FiSave size={15} /> {t("saveCalibration")}
          </button>
          {calibMsg && (
            <p className="text-sm text-emerald-400 mt-3">{calibMsg}</p>
          )}
        </motion.div>
      )}

      {/* History */}
      <div className="mt-5">
        <h2 className="section-heading mb-3">Sensor History</h2>
        {historyLoading ? (
          <div className="glass-card p-5 animate-pulse text-sm" style={{ color: "var(--c-text-faint)" }}>Loading history…</div>
        ) : history.length === 0 ? (
          <div className="glass-card p-5 text-center text-sm" style={{ color: "var(--c-text-faint)" }}>
            No sensor history available. Send data from your ESP32 to see readings here.
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--c-border)" }}>
                    {["Time", "Device ID", t("temperature"), t("humidity"), t("soilMoisture"), "N / P / K", t("pumpStatus"), "Status"].map((h) => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold whitespace-nowrap" style={{ color: "var(--c-text-faint)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 20).map((row, i) => {
                    const tsRaw = row.timestamp
                      ? (row.timestamp.endsWith("Z") || row.timestamp.includes("+") ? row.timestamp : row.timestamp + "Z")
                      : null;
                    const rowAge = tsRaw ? Date.now() - new Date(tsRaw).getTime() : Infinity;
                    const isStale = rowAge > 5 * 60 * 1000; // 5 minutes
                    return (
                    <tr key={i} className="transition" style={{ borderBottom: "1px solid var(--c-border)" }}>
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap" style={{ color: "var(--c-text-muted)" }}>
                        {row.timestamp ? new Date(row.timestamp).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap" style={{ color: "var(--c-text-muted)" }}>
                        {row.device_id || "—"}
                      </td>
                      <td className="px-4 py-2.5 font-medium" style={{ color: "var(--c-text)" }}>{row.temperature}°C</td>
                      <td className="px-4 py-2.5 font-medium" style={{ color: "var(--c-text)" }}>{row.humidity}%</td>
                      <td className="px-4 py-2.5 font-medium" style={{ color: "var(--c-text)" }}>{Math.round(row.soil_moisture)}%</td>
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap" style={{ color: "var(--c-text-muted)" }}>
                        {row.nitrogen != null ? `${row.nitrogen.toFixed(0)} / ` : "— / "}
                        {row.phosphorus != null ? `${row.phosphorus.toFixed(0)} / ` : "— / "}
                        {row.potassium != null ? row.potassium.toFixed(0) : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                          String(row.pump_status).toUpperCase() === "ON"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}>
                          {row.pump_status || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider whitespace-nowrap ${
                          isStale
                            ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        }`}>
                          {isStale ? "Stale" : "Live"}
                        </span>
                      </td>
                    </tr>
                  )})}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
