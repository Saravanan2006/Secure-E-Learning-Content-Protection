const mongoose = require("mongoose");

const logSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    category: {
      type: String,
      enum: ["auth", "content", "admin", "security", "streaming", "system"],
      default: "system",
    },
    severity: {
      type: String,
      enum: ["info", "warning", "critical"],
      default: "info",
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    ip: { type: String, default: "" },
    deviceFingerprint: { type: String, default: "" },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    suspicious: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Log", logSchema);

