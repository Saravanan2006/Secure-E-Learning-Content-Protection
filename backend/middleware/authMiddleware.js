const User = require("../models/User");
const { verifyAuthToken } = require("../utils/token");

const extractToken = (authorizationHeader = "") => {
  if (!authorizationHeader || typeof authorizationHeader !== "string") {
    return null;
  }

  const rawValue = authorizationHeader.trim();
  if (!rawValue) {
    return null;
  }

  const token = rawValue.startsWith("Bearer ") ? rawValue.slice(7).trim() : rawValue;

  if (!token || token === "null" || token === "undefined") {
    return null;
  }

  if (token.split(".").length !== 3) {
    return null;
  }

  return token;
};

module.exports = async (req, res, next) => {
  try {
    const token = extractToken(req.headers.authorization);

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = verifyAuthToken(token);
    const user = await User.findById(decoded.id).select("-password -otpCodeHash");

    if (!user || user.isBlocked) {
      return res.status(401).json({ message: "Account is unavailable" });
    }

    req.user = user;
    req.authToken = token;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
