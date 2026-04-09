import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

const isLikelyJwt = (token) => {
  if (!token || token === "null" || token === "undefined") {
    return false;
  }

  return token.split(".").length === 3;
};

const getDeviceFingerprint = () => {
  let fingerprint = localStorage.getItem("deviceFingerprint");
  if (!fingerprint) {
    fingerprint = `device-${crypto.randomUUID()}`;
    localStorage.setItem("deviceFingerprint", fingerprint);
  }
  return fingerprint;
};

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (isLikelyJwt(token)) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (token) {
    localStorage.removeItem("token");
  }

  config.headers["x-device-fingerprint"] = getDeviceFingerprint();
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
    }
    return Promise.reject(error);
  }
);

export default API;
