import { useCallback, useEffect, useMemo, useState } from "react";
import API from "../services/api";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("token")));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem("token", nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem("token")) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await API.get("/auth/me");
      setUser(data.user);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (payload) => {
    const { data } = await API.post("/auth/login", payload);
    persistSession(data.token, data.user);
    return data;
  }, [persistSession]);

  const register = useCallback(async (payload) => {
    const { data } = await API.post("/auth/register", payload);
    persistSession(data.token, data.user);
    return data;
  }, [persistSession]);

  const validateContact = useCallback(async (payload) => {
    const { data } = await API.post("/auth/validate-contact", payload);
    return data;
  }, []);

  const sendEmailOtp = useCallback(async (payload) => {
    const { data } = await API.post("/auth/send-email-otp", payload);
    return data;
  }, []);

  const sendPhoneOtp = useCallback(async (payload) => {
    const { data } = await API.post("/auth/send-phone-otp", payload);
    return data;
  }, []);

  const verifyOtp = useCallback(async (payload) => {
    const { data } = await API.post("/auth/verify-otp", payload);
    return data;
  }, []);

  const resetPassword = useCallback(async (payload) => {
    const { data } = await API.post("/auth/reset-password", payload);
    return data;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      register,
      validateContact,
      sendEmailOtp,
      sendPhoneOtp,
      verifyOtp,
      resetPassword,
      logout,
      refreshProfile,
    }),
    [token, user, loading, login, register, validateContact, sendEmailOtp, sendPhoneOtp, verifyOtp, resetPassword, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
