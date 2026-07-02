import React from "react";
import { useTranslation } from "react-i18next";
import { FiGlobe } from "react-icons/fi";

const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिंदी" },
  { code: "ml", label: "മലയാളം" },
  { code: "te", label: "తెలుగు" },
  { code: "kn", label: "ಕನ್ನಡ" },
];

export default function LanguageSelector({ className = "" }) {
  const { i18n } = useTranslation();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <FiGlobe className="text-white/60 shrink-0" size={16} />
      <select
        className="lang-select"
        value={i18n.language}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        aria-label="Select language"
      >
        {LANGUAGE_OPTIONS.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
}
