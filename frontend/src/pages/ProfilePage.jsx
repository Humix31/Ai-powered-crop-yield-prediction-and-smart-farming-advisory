import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiUser, FiMail, FiShield, FiMapPin, FiGlobe,
  FiLogOut, FiMoon, FiSun, FiChevronRight
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import LanguageSelector from "../components/LanguageSelector";
import { getDistrictLabel } from "../districtLabels.js";

function ProfileItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 py-3 last:border-0" style={{ borderBottom: "1px solid var(--c-border)" }}>
      <span className="p-2 rounded-lg" style={{ background: "var(--c-surface)", color: "var(--c-text-muted)" }}>
        <Icon size={15} />
      </span>
      <div>
        <p className="text-xs" style={{ color: "var(--c-text-faint)" }}>{label}</p>
        <p className="text-sm font-semibold" style={{ color: "var(--c-text)" }}>{value || "—"}</p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const lang = i18n.resolvedLanguage || i18n.language;
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("smartCropTheme", next ? "dark" : "light");
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="page-container max-w-xl">
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: "var(--c-text)" }}>Profile &amp; Settings</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--c-text-muted)" }}>Manage your account and preferences</p>
      </div>

      {/* Avatar */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-6 mb-5 flex items-center gap-5"
      >
        <div className="profile-avatar">
          {session?.name?.[0]?.toUpperCase() || "U"}
        </div>
        <div>
          <p className="text-xl font-black" style={{ color: "var(--c-text)" }}>{session?.name}</p>
          <span className="pill-badge mt-1 capitalize">{session?.role}</span>
        </div>
      </motion.div>

      {/* Profile Info */}
      <div className="glass-card p-5 mb-5">
        <h2 className="section-heading mb-3">Account Details</h2>
        <ProfileItem icon={FiUser} label={t("name")} value={session?.name} />
        <ProfileItem icon={FiMail} label={t("email")} value={session?.email} />
        <ProfileItem icon={FiShield} label={t("role")} value={session?.role} />
        <ProfileItem icon={FiMapPin} label={t("district")} value={session?.district ? getDistrictLabel(session.district, lang) : null} />
        <ProfileItem icon={FiMapPin} label={t("taluk")} value={session?.taluk} />
      </div>

      {/* Settings */}
      <div className="glass-card p-5 mb-5">
        <h2 className="section-heading mb-4">Settings</h2>

        {/* Language */}
        <div className="flex items-center justify-between py-3 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-white/8 text-white/50">
              <FiGlobe size={15} />
            </span>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--c-text)" }}>{t("language")}</p>
              <p className="text-xs" style={{ color: "var(--c-text-faint)" }}>Select your preferred language</p>
            </div>
          </div>
          <LanguageSelector />
        </div>

        {/* Dark Mode */}
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-white/8 text-white/50">
              {dark ? <FiMoon size={15} /> : <FiSun size={15} />}
            </span>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--c-text)" }}>{dark ? t("darkMode") : t("lightMode")}</p>
              <p className="text-xs" style={{ color: "var(--c-text-faint)" }}>Toggle appearance</p>
            </div>
          </div>
          <button
            onClick={toggleDark}
            className={`relative w-12 h-6 rounded-full transition-colors ${dark ? "bg-emerald-500" : "bg-white/20"}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${dark ? "translate-x-6" : "translate-x-0"}`} />
          </button>
        </div>
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="w-full glass-card p-4 flex items-center justify-between text-rose-400 hover:bg-rose-500/10 transition group"
      >
        <div className="flex items-center gap-3">
          <FiLogOut size={18} />
          <span className="font-semibold">{t("logout")}</span>
        </div>
        <FiChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition" />
      </button>
    </div>
  );
}
