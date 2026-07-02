import axios from "axios";

/**
 * Resolve the backend API base URL.
 *
 * Priority:
 *  1. VITE_API_URL env var — set to the backend root WITHOUT a trailing slash
 *     and WITHOUT /api.  e.g.  http://localhost:8000
 *     Leave it EMPTY (VITE_API_URL=) for single-server Render deployments where
 *     FastAPI serves both frontend and backend on the same origin.
 *  2. Empty string → "/api"  (same-domain; no CORS needed)
 *  3. Localhost fallback → only when running bare `npm run dev` with no .env.
 */
function resolveApiBaseUrl() {
  const base = import.meta.env.VITE_API_URL;

  // If VITE_API_URL is set, use it
  if (base && base.trim() !== "") {
    return base.trim().replace(/\/$/, "") + "/api";
  }

  // Local Vite development
  if (import.meta.env.DEV) {
    return "http://127.0.0.1:8000/api";
  }

  // Production same-server Render deployment
  return "/api";
}

export const API_BASE_URL = resolveApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("smartCropToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function getUsers() {
  const { data } = await api.get("/auth/users");
  return data;
}

// Predictions
export async function predictYield(payload) {
  const { data } = await api.post("/predictions", payload);
  return data;
}

export async function getPredictionHistory() {
  const { data } = await api.get("/predictions/history");
  return data;
}

// Weather — primary endpoint uses query params: district, taluk (optional), village (optional)
// WEATHER_API_KEY is NEVER sent from frontend; it lives only in backend/.env
export async function getWeather({ district, taluk, village } = {}) {
  if (!district) throw new Error("district is required");
  const params = new URLSearchParams({ district });
  if (taluk) params.append("taluk", taluk);
  if (village) params.append("village", village);
  const { data } = await api.get(`/weather/current?${params.toString()}`);
  return data;
}

// Legacy helper — district-only, kept for any external callers
export async function getWeatherByDistrict(district) {
  const { data } = await api.get(`/weather/${encodeURIComponent(district)}`);
  return data;
}

// Sensors / IoT
export async function getLatestSensorData() {
  const { data } = await api.get("/sensors/latest");
  return data;
}

/** @deprecated Use getLatestSensorData */
export const getSensorData = getLatestSensorData;

export async function getSensorHistory() {
  const { data } = await api.get("/sensors/history");
  return data;
}

export async function getSensorCalibration() {
  const { data } = await api.get("/sensors/calibration");
  return data;
}

export async function saveSensorCalibration(payload) {
  const { data } = await api.post("/sensors/calibration", payload);
  return data;
}

// Location: backend has no REST endpoints; data lives in src/data/tamilNaduLocations.js
// These wrappers exist for future backend integration
export async function getDistricts() {
  const { districts } = await import("../data/tamilNaduLocations.js");
  return districts;
}

export async function getTaluks(district) {
  const { getTaluks: _getTaluks } = await import("../data/tamilNaduLocations.js");
  return _getTaluks(district);
}

export async function getVillages(district, taluk) {
  const { getVillages: _getVillages } = await import("../data/tamilNaduLocations.js");
  return _getVillages(district, taluk);
}
