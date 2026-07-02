import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiFeather,
  FiAlertCircle, FiCheckCircle, FiPhone, FiUserPlus
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import LanguageSelector from "../components/LanguageSelector";
import { districts, getTaluks } from "../data/tamilNaduLocations.js";
import { getDistrictLabel, } from "../districtLabels.js";

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const { register, authLoading, authError, authSuccess, setAuthError, session } = useAuth();
  const navigate = useNavigate();
  const lang = i18n.resolvedLanguage || i18n.language;

  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "", confirmPassword: "",
    role: "farmer", district: districts[0] || "", taluk: "", language: "en",
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState("");

  const taluks = getTaluks(form.district);

  useEffect(() => {
    if (session) navigate("/dashboard", { replace: true });
  }, [session]);

  useEffect(() => { return () => setAuthError(""); }, []);

  function handleChange(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setFormError("");
    setAuthError("");
  }

  function handleDistrictChange(d) {
    const firstTaluk = getTaluks(d)[0] || "";
    setForm((f) => ({ ...f, district: d, taluk: firstTaluk }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) { setFormError(t("nameRequired")); return; }
    if (!form.email.trim()) { setFormError(t("emailRequired")); return; }
    if (!form.password.trim()) { setFormError(t("passwordRequired")); return; }
    if (form.password !== form.confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    if (!form.role) { setFormError(t("roleRequired")); return; }

    const result = await register({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      password: form.password,
      role: form.role,
      district: form.district || null,
      taluk: form.taluk || null,
      language: form.language || i18n.language || "en",
    });

    if (result.ok) {
      navigate("/login", { replace: true });
    }
  }

  const displayError = formError || authError;

  return (
    <div className="auth-page">
      {/* Left: Branding */}
      <div className="auth-left">
        <div className="auth-left-overlay" />
        <div className="auth-left-content">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="flex items-center gap-3 mb-8">
              <span className="auth-brand-icon"><FiFeather size={22} /></span>
              <span className="text-white font-black text-xl">{t("appName")}</span>
            </div>
            <h1 className="text-4xl font-black text-white leading-tight mb-4">
              Join Tamil Nadu's<br />
              <span className="text-emerald-300">Smart Farming</span><br />
              Community
            </h1>
            <p className="text-white/70 text-base leading-relaxed max-w-xs">
              Register as a farmer, agriculture officer, student, or researcher to start using AI crop yield prediction.
            </p>
            <div className="mt-10 grid grid-cols-2 gap-3">
              {[
                { label: "Farmers", count: "2,400+" },
                { label: "Districts", count: "38" },
                { label: "Predictions", count: "12,000+" },
                { label: "Languages", count: "6" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-white/10 px-3 py-3 text-center backdrop-blur">
                  <p className="text-xl font-black text-emerald-300">{stat.count}</p>
                  <p className="text-xs text-white/60 font-medium">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right: Register Form */}
      <div className="auth-right overflow-y-auto">
        <div className="auth-form-wrapper py-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-sm"
          >
            <div className="flex justify-end mb-6">
              <LanguageSelector />
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-black text-white">{t("register")}</h2>
              <p className="text-white/50 text-sm mt-1">Create your farmer account</p>
            </div>

            {/* Success */}
            {authSuccess && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="auth-alert auth-alert-success mb-4">
                <FiCheckCircle size={15} />
                {authSuccess}
              </motion.div>
            )}

            {/* Error */}
            {displayError && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="auth-alert auth-alert-error mb-4">
                <FiAlertCircle size={15} />
                {displayError}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              {/* Name */}
              <div className="auth-field-group">
                <label className="auth-label">{t("name")}</label>
                <div className="auth-input-wrap">
                  <FiUser size={15} className="auth-input-icon" />
                  <input id="reg-name" className="auth-input" type="text" placeholder="Full name"
                    value={form.name} onChange={(e) => handleChange("name", e.target.value)} required />
                </div>
              </div>

              {/* Email */}
              <div className="auth-field-group">
                <label className="auth-label">{t("email")}</label>
                <div className="auth-input-wrap">
                  <FiMail size={15} className="auth-input-icon" />
                  <input id="reg-email" className="auth-input" type="email" placeholder="you@example.com"
                    value={form.email} onChange={(e) => handleChange("email", e.target.value)} required />
                </div>
              </div>

              {/* Phone */}
              <div className="auth-field-group">
                <label className="auth-label">{t("phone")} <span className="text-white/30">(optional)</span></label>
                <div className="auth-input-wrap">
                  <FiPhone size={15} className="auth-input-icon" />
                  <input id="reg-phone" className="auth-input" type="tel" placeholder="+91 98765 43210"
                    value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} />
                </div>
              </div>

              {/* Password */}
              <div className="auth-field-group">
                <label className="auth-label">{t("password")}</label>
                <div className="auth-input-wrap">
                  <FiLock size={15} className="auth-input-icon" />
                  <input id="reg-password" className="auth-input auth-input-padded" type={showPass ? "text" : "password"}
                    placeholder="Min. 6 characters" minLength={6}
                    value={form.password} onChange={(e) => handleChange("password", e.target.value)} required />
                  <button type="button" onClick={() => setShowPass(s => !s)} className="auth-toggle-eye" tabIndex={-1}>
                    {showPass ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="auth-field-group">
                <label className="auth-label">Confirm Password</label>
                <div className="auth-input-wrap">
                  <FiLock size={15} className="auth-input-icon" />
                  <input id="reg-confirm" className="auth-input auth-input-padded" type={showConfirm ? "text" : "password"}
                    placeholder="Repeat password"
                    value={form.confirmPassword} onChange={(e) => handleChange("confirmPassword", e.target.value)} required />
                  <button type="button" onClick={() => setShowConfirm(s => !s)} className="auth-toggle-eye" tabIndex={-1}>
                    {showConfirm ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div className="auth-field-group">
                <label className="auth-label">{t("role")}</label>
                <select id="reg-role" className="auth-select" value={form.role} onChange={(e) => handleChange("role", e.target.value)}>
                  <option value="farmer">{t("farmer")}</option>
                  <option value="officer">{t("agricultureOfficer")}</option>
                  <option value="admin">{t("admin")}</option>
                  <option value="student">Student</option>
                  <option value="researcher">Researcher</option>
                </select>
              </div>

              {/* District */}
              <div className="grid grid-cols-2 gap-3">
                <div className="auth-field-group">
                  <label className="auth-label">{t("district")}</label>
                  <select id="reg-district" className="auth-select" value={form.district} onChange={(e) => handleDistrictChange(e.target.value)}>
                    {districts.map((d) => (
                      <option key={d} value={d}>{getDistrictLabel(d, lang)}</option>
                    ))}
                  </select>
                </div>
                <div className="auth-field-group">
                  <label className="auth-label">{t("taluk")}</label>
                  <select id="reg-taluk" className="auth-select" value={form.taluk} onChange={(e) => handleChange("taluk", e.target.value)} disabled={taluks.length === 0}>
                    <option value="">Select</option>
                    {taluks.map((tk) => <option key={tk} value={tk}>{tk}</option>)}
                  </select>
                </div>
              </div>

              {/* Preferred Language */}
              <div className="auth-field-group">
                <label className="auth-label">Preferred Language</label>
                <select id="reg-language" className="auth-select" value={form.language} onChange={(e) => { handleChange("language", e.target.value); i18n.changeLanguage(e.target.value); }}>
                  <option value="en">English</option>
                  <option value="ta">தமிழ்</option>
                  <option value="hi">हिंदी</option>
                  <option value="ml">മലയാളം</option>
                  <option value="te">తెలుగు</option>
                  <option value="kn">ಕನ್ನಡ</option>
                </select>
              </div>

              <button id="register-submit" type="submit" disabled={authLoading} className="auth-submit-btn">
                {authLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t("authWorking")}
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <FiUserPlus size={16} /> {t("register")}
                  </span>
                )}
              </button>

              <p className="text-center text-sm text-white/50 pt-1">
                Already have an account?{" "}
                <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold transition">
                  {t("login")}
                </Link>
              </p>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
