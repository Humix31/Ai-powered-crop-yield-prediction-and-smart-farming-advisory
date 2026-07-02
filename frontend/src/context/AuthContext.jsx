import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getCurrentUser, loginUser, registerUser } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      const token = localStorage.getItem("smartCropToken");
      const stored = JSON.parse(localStorage.getItem("smartCropUser") || "null");
      return token && stored?.email ? { ...stored, token } : null;
    } catch {
      return null;
    }
  });

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  function clearAuth() {
    localStorage.removeItem("smartCropToken");
    localStorage.removeItem("smartCropUser");
    localStorage.removeItem("smartCropSession");
    setSession(null);
  }

  const logout = useCallback(() => {
    clearAuth();
    setAuthSuccess("");
    setAuthError("");
  }, []);

  async function register(payload) {
    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");
    try {
      await registerUser(payload);
      clearAuth();
      setAuthSuccess("Registration successful. Please login.");
      return { ok: true };
    } catch (err) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail || "";
      const detailLower = typeof detail === "string" ? detail.toLowerCase() : "";
      
      if (!err?.response) {
        setAuthError("Backend server is not running.");
      } else if (status === 409 || detailLower.includes("already") || detailLower.includes("email")) {
        setAuthError("This email is already registered. Please login instead.");
      } else if (status >= 500) {
        console.error("Server Crash details: ", err?.response?.data || err.message);
        setAuthError("Server error");
      } else {
        setAuthError(typeof detail === "string" ? detail : "Registration failed. Please try again.");
      }
      return { ok: false };
    } finally {
      setAuthLoading(false);
    }
  }

  async function login(payload) {
    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");
    try {
      localStorage.removeItem("smartCropToken");
      const data = await loginUser(payload);
      localStorage.setItem("smartCropToken", data.access_token);
      const me = await getCurrentUser().catch(() => data);
      const nextSession = {
        token: data.access_token,
        id: me.id || data.id,
        email: me.email || data.email,
        role: me.role || data.role,
        name: me.name || data.name,
        district: me.district || data.district || null,
        taluk: me.taluk || data.taluk || null,
        language: me.language || data.language || "en",
      };
      localStorage.setItem("smartCropUser", JSON.stringify(nextSession));
      setSession(nextSession);
      setAuthSuccess("");
      return { ok: true, session: nextSession };
    } catch (err) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail || "";
      if (!err?.response) {
        setAuthError("Backend server is not running.");
      } else if (status === 401 || status === 403 || status === 404) {
        setAuthError("Invalid email or password.");
      } else if (status >= 500) {
        console.error("Server Crash details: ", err?.response?.data || err.message);
        setAuthError("Server error");
      } else {
        setAuthError(typeof detail === "string" ? detail : "Login failed.");
      }
      return { ok: false };
    } finally {
      setAuthLoading(false);
    }
  }

  return (
    <AuthContext.Provider value={{ session, login, register, logout, authLoading, authError, authSuccess, setAuthError, setAuthSuccess }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
