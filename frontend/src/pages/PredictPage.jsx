import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiMapPin, FiFeather, FiDroplet, FiCloudRain, FiList, FiArrowRight,
  FiArrowLeft, FiRefreshCw, FiCheckCircle, FiAlertCircle, FiZap
} from "react-icons/fi";
import PredictionStepper from "../components/PredictionStepper";
import LocationSelector from "../components/LocationSelector";
import WeatherWidget from "../components/WeatherWidget";
import { getWeather, predictYield } from "../services/api";
import {
  districts,
  getTaluks,
  getVillages,
  officialLocationDataAvailable,
  getTalukLabel,
} from "../data/tamilNaduLocations.js";
import { getDistrictLabel } from "../districtLabels.js";

const CROPS = ["Paddy", "Tomato", "Sugarcane", "Maize", "Cotton", "Groundnut", "Banana", "Millet", "Chilli", "Coconut"];
const SEASONS = ["Kharif", "Rabi", "Summer", "Whole Year"];

const STEPS = [
  { key: "location", label: "Location", icon: FiMapPin },
  { key: "crop", label: "Crop", icon: FiFeather },
  { key: "soil", label: "Soil & Land", icon: FiDroplet },
  { key: "weather", label: "Weather", icon: FiCloudRain },
  { key: "review", label: "Review", icon: FiList },
  { key: "predict", label: "Predict", icon: FiZap },
];

export default function PredictPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.resolvedLanguage || i18n.language;

  const [step, setStep] = useState(0);
  const [location, setLocation] = useState({
    district: districts[0] || "",
    taluk: getTaluks(districts[0] || "")[0] || "",
    village: "",
  });

  const [crop, setCrop] = useState("Paddy");
  const [season, setSeason] = useState("Kharif");
  const [area, setArea] = useState(2);
  const [soilMoisture, setSoilMoisture] = useState(50);
  const [actualRainfall, setActualRainfall] = useState(0);
  const [normalRainfall, setNormalRainfall] = useState(760);
  const [deviation, setDeviation] = useState(0);

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherMessage, setWeatherMessage] = useState("");

  const [predicting, setPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.district) fetchWeather(location.district);
  }, [location.district, location.taluk, location.village]);

  async function fetchWeather(district) {
    if (!district) return;
    setWeatherLoading(true);
    setWeatherMessage(t("fetchingWeather"));
    try {
      const data = await getWeather({
        district: district,
        taluk: getTalukLabel(district, location.taluk) || location.taluk || null,
        village: location.village || null
      });
      setWeather(data);
      setActualRainfall(Number(data?.rainfall || 0));
      setWeatherMessage(data?.source === "demo" ? t("demoWeatherNote") : t("liveWeatherUpdated"));
    } catch {
      setWeatherMessage(t("weatherFailed"));
    } finally {
      setWeatherLoading(false);
    }
  }

  async function handlePredict() {
    setPredicting(true);
    setError("");
    try {
      const payload = {
        district: location.district,
        taluk: getTalukLabel(location.district, location.taluk) || location.taluk || null,
        village: officialLocationDataAvailable ? location.village || null : null,
        crop,
        season,
        area: Number(area),
        actual_rainfall: Number(weather?.rainfall ?? actualRainfall ?? 0),
        normal_rainfall: Number(normalRainfall),
        deviation: Number(deviation),
      };
      const data = await predictYield(payload);
      setResult(data);
      setStep(5); // move to result display
    } catch (err) {
      setError(err?.response?.data?.detail || t("predictionFailed"));
    } finally {
      setPredicting(false);
    }
  }

  function nextStep() { setStep((s) => Math.min(s + 1, STEPS.length - 1)); }
  function prevStep() { setStep((s) => Math.max(s - 1, 0)); }

  const districtName = getDistrictLabel(location.district, lang);
  const talukName = getTalukLabel(location.district, location.taluk) || location.taluk || "—";

  const stepContent = [
    // Step 0: Location
    <div key="location" className="space-y-5">
      <div className="step-header">
        <div className="step-icon-wrap">
          <FiMapPin size={20} />
        </div>
        <div>
          <h3 className="step-title">{t("stepLocation")}</h3>
          <p className="step-subtitle">{t("locationHelper")}</p>
        </div>
      </div>
      <LocationSelector value={location} onChange={setLocation} />
    </div>,

    // Step 1: Crop Details
    <div key="crop" className="space-y-5">
      <div className="step-header">
        <div className="step-icon-wrap"><FiFeather size={20} /></div>
        <div>
          <h3 className="step-title">{t("stepCrop")}</h3>
          <p className="step-subtitle">{t("cropHelper")}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="form-group">
          <label className="form-label">{t("crop")}</label>
          <select className="form-field" value={crop} onChange={(e) => setCrop(e.target.value)}>
            {CROPS.map((c) => <option key={c} value={c}>{t(`crops.${c}`, c)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">{t("season")}</label>
          <select className="form-field" value={season} onChange={(e) => setSeason(e.target.value)}>
            {SEASONS.map((s) => <option key={s} value={s}>{t(`seasons.${s}`, s)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">{t("area")}</label>
          <input
            className="form-field"
            type="number" min="0.1" max="1000" step="0.1"
            value={area} onChange={(e) => setArea(e.target.value)}
          />
        </div>
      </div>

      {/* Crop Cards for visual selection */}
      <div>
        <p className="form-label mb-2">Quick Select Crop</p>
        <div className="grid grid-cols-5 gap-2">
          {CROPS.map((c) => (
            <button
              key={c}
              onClick={() => setCrop(c)}
              className={`crop-pill ${crop === c ? "crop-pill-active" : ""}`}
            >
              {t(`crops.${c}`, c)}
            </button>
          ))}
        </div>
      </div>
    </div>,

    // Step 2: Soil & Land
    <div key="soil" className="space-y-5">
      <div className="step-header">
        <div className="step-icon-wrap"><FiDroplet size={20} /></div>
        <div>
          <h3 className="step-title">Soil &amp; Land Details</h3>
          <p className="step-subtitle">Enter soil conditions if known. These improve prediction accuracy.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="form-group">
          <label className="form-label">Soil Moisture (%)</label>
          <input className="form-field" type="number" min="0" max="100"
            value={soilMoisture} onChange={(e) => setSoilMoisture(Number(e.target.value))} />
          <span className="form-hint">ESP32 live reading or manual entry</span>
        </div>
        <div className="form-group">
          <label className="form-label">Soil Type <span className="text-white/30">(optional)</span></label>
          <select className="form-field">
            <option value="">Select soil type</option>
            <option>Red soil</option><option>Black soil</option><option>Sandy loam</option>
            <option>Clay soil</option><option>Alluvial soil</option><option>Laterite soil</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">NPK — Nitrogen <span className="text-white/30">(optional)</span></label>
          <input className="form-field" type="number" placeholder="kg/ha" />
        </div>
        <div className="form-group">
          <label className="form-label">NPK — Phosphorus <span className="text-white/30">(optional)</span></label>
          <input className="form-field" type="number" placeholder="kg/ha" />
        </div>
        <div className="form-group">
          <label className="form-label">NPK — Potassium <span className="text-white/30">(optional)</span></label>
          <input className="form-field" type="number" placeholder="kg/ha" />
        </div>
      </div>
    </div>,

    // Step 3: Weather
    <div key="weather" className="space-y-5">
      <div className="step-header">
        <div className="step-icon-wrap"><FiCloudRain size={20} /></div>
        <div>
          <h3 className="step-title">{t("stepWeather")}</h3>
          <p className="step-subtitle">{t("weatherHelper")}</p>
        </div>
      </div>
      <WeatherWidget
        weather={weather}
        loading={weatherLoading}
        message={weatherMessage}
        onRefresh={() => fetchWeather(location.district)}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="form-group">
          <label className="form-label">{t("actualRainfall")} (mm)</label>
          <input className="form-field" type="number" value={actualRainfall}
            onChange={(e) => setActualRainfall(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label className="form-label">{t("normalRainfall")} (mm)</label>
          <input className="form-field" type="number" value={normalRainfall}
            onChange={(e) => setNormalRainfall(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label className="form-label">{t("deviation")} (%)</label>
          <input className="form-field" type="number" value={deviation}
            onChange={(e) => setDeviation(Number(e.target.value))} />
        </div>
      </div>
    </div>,

    // Step 4: Review
    <div key="review" className="space-y-4">
      <div className="step-header">
        <div className="step-icon-wrap"><FiList size={20} /></div>
        <div>
          <h3 className="step-title">Review Details</h3>
          <p className="step-subtitle">Confirm all details before submitting prediction.</p>
        </div>
      </div>
      <div className="glass-card p-5 space-y-3 text-sm">
        {[
          { label: t("district"), value: districtName },
          { label: t("taluk"), value: talukName },
          { label: t("village"), value: location.village || "—" },
          { label: t("crop"), value: t(`crops.${crop}`, crop) },
          { label: t("season"), value: t(`seasons.${season}`, season) },
          { label: t("area"), value: `${area} hectares` },
          { label: t("actualRainfall"), value: `${actualRainfall} mm` },
          { label: t("normalRainfall"), value: `${normalRainfall} mm` },
          { label: t("deviation"), value: `${deviation}%` },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between border-b border-white/5 pb-2 last:border-0 last:pb-0">
            <span className="text-white/50">{label}</span>
            <span className="text-white font-semibold">{value}</span>
          </div>
        ))}
      </div>
      {error && (
        <div className="glass-alert glass-alert-error">
          <FiAlertCircle size={15} />
          {error}
        </div>
      )}
    </div>,

    // Step 5: Result
    <div key="result" className="space-y-4">
      {result ? (
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="step-header mb-5">
            <div className="step-icon-wrap bg-emerald-500/30"><FiZap size={20} /></div>
            <div>
              <h3 className="step-title">Prediction Complete!</h3>
              <p className="step-subtitle">{t("districtLevelNote")}</p>
            </div>
          </div>
          <div className="glass-card p-6 text-center mb-5">
            <p className="text-xs uppercase font-bold tracking-widest text-emerald-400/70 mb-2">{t("predictedYield")}</p>
            <p className="text-6xl font-black text-emerald-300">{result.predicted_yield}</p>
            <p className="text-white/40 mt-1 text-sm">tons / hectare</p>
            <p className="text-xs text-white/30 mt-2">
              {result.location?.district} · {result.model_status}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { label: t("fertilizer"), value: result.recommendation?.fertilizer, emoji: "🌱" },
              { label: t("irrigation"), value: result.recommendation?.irrigation, emoji: "💧" },
              { label: t("sowingPeriod"), value: result.recommendation?.sowing_period, emoji: "🗓️" },
              { label: t("harvestPeriod"), value: result.recommendation?.harvest_period, emoji: "🌾" },
              { label: t("alert"), value: result.recommendation?.alert, emoji: "⚠️" },
            ].filter(r => r.value).map(({ label, value, emoji }) => (
              <div key={label} className="glass-card p-4">
                <p className="text-xs text-white/40 font-medium mb-1">{emoji} {label}</p>
                <p className="text-sm text-white font-semibold leading-relaxed">{value}</p>
              </div>
            ))}
          </div>
          <button
            onClick={() => { setStep(0); setResult(null); }}
            className="btn-glass mt-4 w-full"
          >
            Make Another Prediction
          </button>
        </motion.div>
      ) : (
        <div className="text-center text-white/40 py-10">{t("predictionPlaceholder")}</div>
      )}
    </div>,
  ];

  return (
    <div className="page-container max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white">{t("predictYield")}</h1>
        <p className="text-white/50 text-sm mt-0.5">Step-by-step AI crop yield prediction</p>
      </div>

      <PredictionStepper
        steps={STEPS.map(s => ({ key: s.key, label: s.label }))}
        currentStep={step}
        onStepClick={setStep}
      />

      <div className="glass-card p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.25 }}
          >
            {stepContent[step]}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        {step < 5 && (
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
            <button
              onClick={prevStep}
              disabled={step === 0}
              className="btn-glass flex items-center gap-2 disabled:opacity-30"
            >
              <FiArrowLeft size={15} /> Back
            </button>

            {step === 4 ? (
              <button
                onClick={handlePredict}
                disabled={predicting}
                className="btn-emerald flex items-center gap-2"
              >
                {predicting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t("predicting")}
                  </>
                ) : (
                  <>
                    <FiZap size={15} /> {t("getPrediction")}
                  </>
                )}
              </button>
            ) : (
              <button onClick={nextStep} className="btn-emerald flex items-center gap-2">
                Next <FiArrowRight size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
