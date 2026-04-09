const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const contentRoutes = require("./routes/contentRoutes");
const courseRoutes = require("./routes/courseRoutes");
const adminRoutes = require("./routes/adminRoutes");
const {
  attachRequestContext,
  applySecurityHeaders,
  rateLimiter,
  sanitizeBody,
  notFoundHandler,
  errorHandler,
} = require("./middleware/securityMiddleware");

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(attachRequestContext);
app.use(applySecurityHeaders);
app.use(rateLimiter({ windowMs: 60 * 1000, max: 140 }));
app.use(sanitizeBody);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "Secure E-Learning API is healthy" });
});

app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

