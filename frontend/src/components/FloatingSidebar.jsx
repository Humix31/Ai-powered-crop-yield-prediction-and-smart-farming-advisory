import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  FiGrid, FiActivity, FiCloudRain, FiCpu, FiClock,
  FiUser, FiLogOut, FiChevronRight, FiFeather, FiSun, FiMoon
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const NAV_ITEMS = [
  { key: "dashboard", path: "/dashboard", icon: FiGrid, labelKey: "dashboard" },
  { key: "predict", path: "/predict", icon: FiFeather, labelKey: "predictYield" },
  { key: "weather", path: "/weather", icon: FiCloudRain, labelKey: "weather" },
  { key: "sensors", path: "/sensors", icon: FiCpu, labelKey: "iotSensors" },
  { key: "history", path: "/history", icon: FiClock, labelKey: "history" },
  { key: "profile", path: "/profile", icon: FiUser, labelKey: "profile" },
];

export default function FloatingSidebar() {
  const { t } = useTranslation();
  const { logout, session } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className={`hidden md:flex flex-col fixed left-4 top-4 bottom-4 z-40 
        ${collapsed ? "w-[64px]" : "w-[220px]"}
        transition-all duration-300`}
    >
      <div className="glass-sidebar flex flex-col h-full py-4 px-2 overflow-hidden">
        {/* Brand */}
        <div
          className={`flex items-center gap-3 px-2 pb-3 mb-2 border-b ${collapsed ? "justify-center" : ""}`}
          style={{ borderColor: "var(--c-border)" }}
        >
          <span className="sidebar-brand-icon shrink-0">
            <FiActivity size={18} />
          </span>
          {!collapsed && (
            <span className="text-sm font-extrabold truncate leading-none" style={{ color: "var(--c-text)" }}>
              Smart Farming
            </span>
          )}
        </div>

        {/* Nav Items — grow to fill space */}
        <nav className="flex flex-col gap-0.5 flex-1 overflow-y-auto overflow-x-hidden">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
            return (
              <Link
                key={item.key}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? "sidebar-nav-active" : ""} ${collapsed ? "justify-center" : ""}`}
                title={collapsed ? t(item.labelKey, item.key) : undefined}
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && (
                  <span className="text-sm font-semibold truncate leading-none">{t(item.labelKey, item.key)}</span>
                )}
                {!collapsed && isActive && (
                  <FiChevronRight size={14} className="ml-auto opacity-60 shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section: theme + user + logout + collapse */}
        <div className="flex flex-col gap-0.5 mt-2 pt-2 border-t" style={{ borderColor: "var(--c-border)" }}>
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`sidebar-nav-item ${collapsed ? "justify-center" : ""}`}
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            id="theme-toggle-sidebar"
          >
            {theme === "dark"
              ? <FiSun size={18} className="shrink-0 text-amber-400" />
              : <FiMoon size={18} className="shrink-0 text-sky-400" />}
            {!collapsed && (
              <span className="text-sm font-semibold leading-none">
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </span>
            )}
          </button>

          {/* User Info */}
          {session && !collapsed && (
            <div className="px-3 py-1.5">
              <p className="text-xs font-semibold truncate" style={{ color: "var(--c-text-muted)" }}>{session.name}</p>
              <p className="text-[11px] capitalize truncate" style={{ color: "var(--c-text-faint)" }}>{session.role}</p>
            </div>
          )}

          {/* Logout */}
          {session && (
            <button
              onClick={handleLogout}
              className={`sidebar-nav-item sidebar-logout ${collapsed ? "justify-center" : ""}`}
              title={collapsed ? t("logout") : undefined}
            >
              <FiLogOut size={18} className="shrink-0" />
              {!collapsed && <span className="text-sm font-semibold leading-none">{t("logout")}</span>}
            </button>
          )}

          {/* Collapse Toggle */}
          <button
            onClick={() => setCollapsed(c => !c)}
            className={`sidebar-nav-item mt-0.5 ${collapsed ? "justify-center" : ""}`}
            title="Toggle sidebar"
          >
            <FiChevronRight size={18} className={`shrink-0 transition-transform ${collapsed ? "rotate-0" : "rotate-180"}`} />
            {!collapsed && <span className="text-xs" style={{ color: "var(--c-text-faint)" }}>Collapse</span>}
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
