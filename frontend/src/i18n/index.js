import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import ta from "./locales/ta.json";
import hi from "./locales/hi.json";
import ml from "./locales/ml.json";
import te from "./locales/te.json";
import kn from "./locales/kn.json";

const STORAGE_KEY = "smartCropLang";

// Read the persisted language from localStorage (falls back to "en")
const savedLang = (() => {
  try {
    const lang = localStorage.getItem(STORAGE_KEY);
    const supported = ["en", "ta", "hi", "ml", "te", "kn"];
    return lang && supported.includes(lang) ? lang : "en";
  } catch {
    return "en";
  }
})();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ta: { translation: ta },
    hi: { translation: hi },
    ml: { translation: ml },
    te: { translation: te },
    kn: { translation: kn },
  },
  lng: savedLang,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

// Persist every language change to localStorage
i18n.on("languageChanged", (lng) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    // localStorage unavailable — silently ignore
  }
});

export default i18n;
