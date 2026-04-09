const stripDangerousKeys = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }

  if (value && typeof value === "object") {
    return Object.entries(value).reduce((acc, [key, innerValue]) => {
      if (key.startsWith("$") || key.includes(".")) {
        return acc;
      }

      acc[key] = stripDangerousKeys(innerValue);
      return acc;
    }, {});
  }

  if (typeof value === "string") {
    return value.replace(/<[^>]*>/g, "").trim();
  }

  return value;
};

const requestCounters = new Map();

const getClientIp = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  return forwarded ? String(forwarded).split(",")[0].trim() : req.socket.remoteAddress || req.ip || "unknown";
};

const attachRequestContext = (req, res, next) => {
  req.requestContext = {
    ip: getClientIp(req),
    deviceFingerprint: req.headers["x-device-fingerprint"] || "browser-unknown",
    userAgent: req.headers["user-agent"] || "",
  };
  next();
};

const applySecurityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' http://localhost:5000 http://localhost:5173"
  );
  next();
};

const rateLimiter = ({ windowMs, max }) => (req, res, next) => {
  const now = Date.now();
  const key = `${req.requestContext.ip}:${req.path}`;
  const current = requestCounters.get(key) || { count: 0, start: now };

  if (now - current.start > windowMs) {
    requestCounters.set(key, { count: 1, start: now });
    return next();
  }

  if (current.count >= max) {
    return res.status(429).json({
      message: "Too many requests. Slow down to protect the platform.",
    });
  }

  current.count += 1;
  requestCounters.set(key, current);
  next();
};

const sanitizeBody = (req, res, next) => {
  if (req.body) {
    req.body = stripDangerousKeys(req.body);
  }
  next();
};

const notFoundHandler = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode || 500;
  res.status(statusCode).json({
    message: error.message || "Unexpected server error",
  });
};

module.exports = {
  attachRequestContext,
  applySecurityHeaders,
  rateLimiter,
  sanitizeBody,
  notFoundHandler,
  errorHandler,
};

