import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { FiMapPin, FiCalendar, FiTrendingUp, FiSearch } from "react-icons/fi";
import { getPredictionHistory } from "../services/api";
import { getDistrictLabel } from "../districtLabels.js";
import { getTalukLabel } from "../data/tamilNaduLocations.js";

export default function HistoryPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getPredictionHistory()
      .then((d) => { setHistory(d || []); setLoading(false); })
      .catch((err) => {
        setError(err?.response?.data?.detail || "Failed to load history.");
        setLoading(false);
      });
  }, []);

  const filtered = history.filter((row) => {
    const q = search.toLowerCase();
    return !q ||
      row.crop?.toLowerCase().includes(q) ||
      row.district?.toLowerCase().includes(q) ||
      row.season?.toLowerCase().includes(q);
  });

  return (
    <div className="page-container">
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: "var(--c-text)" }}>{t("cropYieldTrends")}</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--c-text-muted)" }}>Your last 25 crop yield predictions</p>
      </div>

      {/* Search */}
      <div className="glass-card p-3 mb-5 flex items-center gap-3">
        <FiSearch size={16} className="shrink-0" style={{ color: "var(--c-text-faint)" }} />
        <input
          className="bg-transparent text-sm flex-1 outline-none"
          style={{ color: "var(--c-text)", caretColor: "var(--c-emerald)" }}
          placeholder="Search by crop, district, season…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && (
        <div className="glass-card p-6 text-center animate-pulse text-white/40">{t("authWorking")}</div>
      )}

      {error && (
        <div className="glass-alert glass-alert-error mb-4">{error}</div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="glass-card p-10 text-center">
          <FiTrendingUp size={40} className="mx-auto mb-3 text-white/20" />
          <p className="text-white/40 font-semibold">No prediction history yet.</p>
          <p className="text-white/30 text-sm mt-1">Make your first prediction to see it here.</p>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((row, i) => (
          <motion.div
            key={row.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="glass-card p-5"
          >
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="pill-badge">{t(`crops.${row.crop}`, row.crop)}</span>
                  <span className="text-xs text-white/40 font-medium">{t(`seasons.${row.season}`, row.season)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/40">
                  <FiMapPin size={11} />
                  {getDistrictLabel(row.district, lang)}
                  {row.taluk && ` / ${getTalukLabel(row.district, row.taluk) || row.taluk}`}
                  {row.village && ` / ${row.village}`}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/30 mt-1">
                  <FiCalendar size={11} />
                  {row.date ? new Date(row.date).toLocaleDateString() : "—"}
                  {row.area && ` · ${row.area} ha`}
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-emerald-300">{row.prediction}</p>
                <p className="text-xs text-white/30">tons/hectare</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {history.length > 0 && (
        <p className="text-xs text-white/30 text-center mt-4">
          Showing {filtered.length} of {history.length} predictions
        </p>
      )}
    </div>
  );
}
