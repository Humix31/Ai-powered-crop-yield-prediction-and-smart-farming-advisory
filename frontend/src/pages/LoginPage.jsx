import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { FiMail, FiLock, FiEye, FiEyeOff, FiFeather, FiAlertCircle, FiCheckCircle, FiLogIn } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import LanguageSelector from "../components/LanguageSelector";

export default function LoginPage() {
  const { t } = useTranslation();
  const { login, authLoading, authError, authSuccess, setAuthError, setAuthSuccess, session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [role, setRole] = useState("farmer");

  useEffect(() => {
    if (session) navigate("/dashboard", { replace: true });
  }, [session]);

  useEffect(() => {
    return () => { setAuthError(""); };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim()) { setAuthError(t("emailRequired")); return; }
    if (!password.trim()) { setAuthError(t("passwordRequired")); return; }
    const result = await login({ email: email.trim(), password, role });
    if (result.ok) navigate("/dashboard", { replace: true });
  }

  return (
    <div className="auth-page">
      {/* Left: Branding Panel */}
      <div className="auth-left">
        <div className="auth-left-overlay" />
        <div className="auth-left-content">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="flex items-center gap-3 mb-8">
              <span className="auth-brand-icon"><FiFeather size={22} /></span>
              <span className="text-white font-black text-xl">{t("appName")}</span>
            </div>
            <h1 className="text-4xl font-black text-white leading-tight mb-4">
              AI-Powered<br />
              <span className="text-emerald-300">Crop Yield</span><br />
              Prediction
            </h1>
            <p className="text-white/70 text-base leading-relaxed max-w-xs">
              Smart farming advisory for Tamil Nadu farmers. Predict yield, monitor weather, and manage IoT sensors.
            </p>

            <div className="mt-10 space-y-4">
              {["District-level yield prediction", "Live weather integration", "ESP32 IoT sensor monitoring", "Multilingual support"].map((feat, i) => (
                <motion.div
                  key={feat}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-center gap-3 text-sm text-white/80"
                >
                  <FiCheckCircle size={16} className="text-emerald-400 shrink-0" />
                  {feat}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="auth-right">
        <div className="auth-form-wrapper">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-sm"
          >
            {/* Language selector */}
            <div className="flex justify-end mb-6">
              <LanguageSelector />
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-black text-white">{t("login")}</h2>
              <p className="text-white/50 text-sm mt-1">{t("loginGateHelper")}</p>
            </div>

            {/* Success message */}
            {authSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="auth-alert auth-alert-success mb-4"
              >
                <FiCheckCircle size={15} />
                {authSuccess}
              </motion.div>
            )}

            {/* Error message */}
            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="auth-alert auth-alert-error mb-4"
              >
                <FiAlertCircle size={15} />
                {authError}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Email */}
              <div className="auth-field-group">
                <label className="auth-label">{t("email")}</label>
                <div className="auth-input-wrap">
                  <FiMail size={16} className="auth-input-icon" />
                  <input
                    id="login-email"
                    className="auth-input"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setAuthError(""); }}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="auth-field-group">
                <label className="auth-label">{t("password")}</label>
                <div className="auth-input-wrap">
                  <FiLock size={16} className="auth-input-icon" />
                  <input
                    id="login-password"
                    className="auth-input auth-input-padded"
                    type={showPass ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setAuthError(""); }}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="auth-toggle-eye"
                    tabIndex={-1}
                  >
                    {showPass ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div className="auth-field-group">
                <label className="auth-label">{t("role")}</label>
                <select
                  id="login-role"
                  className="auth-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="farmer">{t("farmer")}</option>
                  <option value="officer">{t("agricultureOfficer")}</option>
                  <option value="admin">{t("admin")}</option>
                </select>
              </div>

              <button
                id="login-submit"
                type="submit"
                disabled={authLoading}
                className="auth-submit-btn"
              >
                {authLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t("authWorking")}
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <FiLogIn size={16} />
                    {t("login")}
                  </span>
                )}
              </button>

              <p className="text-center text-sm text-white/50 pt-1">
                {t("register")}?{" "}
                <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-semibold transition">
                  {t("register")} here
                </Link>
              </p>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
