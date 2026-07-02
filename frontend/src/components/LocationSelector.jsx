import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiLoader, FiAlertCircle } from "react-icons/fi";
import {
  districts,
  getTaluks,
  getVillages,
  officialLocationDataAvailable,
  officialTalukDataAvailable,
} from "../data/tamilNaduLocations.js";
import { getDistrictLabel } from "../districtLabels.js";
import { getTalukLabel } from "../data/tamilNaduLocations.js";

export default function LocationSelector({ value, onChange, disabled = false }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;

  const [district, setDistrict] = useState(value?.district || districts[0] || "");
  const [taluk, setTaluk] = useState(value?.taluk || "");
  const [village, setVillage] = useState(value?.village || "");

  const taluks = useMemo(() => getTaluks(district), [district]);
  const villages = useMemo(() => getVillages(district, taluk), [district, taluk]);
  const villagesAvailable = officialLocationDataAvailable && villages.length > 0;

  // Sync upward
  useEffect(() => {
    onChange?.({ district, taluk, village });
  }, [district, taluk, village]);

  // Cascade reset on district change
  function handleDistrictChange(d) {
    const firstTaluk = getTaluks(d)[0] || "";
    const firstVillage = getVillages(d, firstTaluk)[0] || "";
    setDistrict(d);
    setTaluk(firstTaluk);
    setVillage(firstVillage);
  }

  function handleTalukChange(tk) {
    const firstVillage = getVillages(district, tk)[0] || "";
    setTaluk(tk);
    setVillage(firstVillage);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {/* District */}
      <div className="form-group">
        <label className="form-label">{t("district")}</label>
        <select
          className="form-field"
          value={district}
          onChange={(e) => handleDistrictChange(e.target.value)}
          disabled={disabled}
        >
          {districts.map((d) => (
            <option key={d} value={d}>
              {getDistrictLabel(d, lang)}
            </option>
          ))}
        </select>
        <span className="form-hint">{t("selectDistrict")}</span>
      </div>

      {/* Taluk */}
      <div className="form-group">
        <label className="form-label">{t("taluk")}</label>
        <select
          className="form-field"
          value={taluk}
          onChange={(e) => handleTalukChange(e.target.value)}
          disabled={disabled || !officialTalukDataAvailable || taluks.length === 0}
        >
          {!officialTalukDataAvailable || taluks.length === 0 ? (
            <option value="">{t("officialDataNeeded")}</option>
          ) : (
            taluks.map((tk) => (
              <option key={tk} value={tk}>
                {getTalukLabel(district, tk)}
              </option>
            ))
          )}
        </select>
        <span className="form-hint">{t("selectTaluk")}</span>
      </div>

      {/* Village */}
      <div className="form-group">
        <label className="form-label">{t("village")}</label>
        {villagesAvailable ? (
          <select
            className="form-field"
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            disabled={disabled}
          >
            <option value="">{t("selectVillage")}</option>
            {villages.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        ) : (
          <div className="form-field flex items-center gap-2 text-xs text-amber-600 dark:text-amber-300 cursor-not-allowed bg-amber-50 dark:bg-amber-400/10 border-amber-200">
            <FiAlertCircle size={14} />
            {t("officialVillageDatasetMissing")}
          </div>
        )}
        <span className="form-hint">{t("selectVillage")}</span>
      </div>
    </div>
  );
}
