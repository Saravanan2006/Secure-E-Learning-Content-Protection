const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema(
  {
    identifier: { type: String, required: true, index: true },
    channel: { type: String, enum: ["email", "phone"], required: true },
    purpose: { type: String, enum: ["registration", "password_reset"], required: true },
    otp: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    attempts: { type: Number, default: 0, max: 3 },
  },
  { timestamps: true }
);

otpSchema.index({ identifier: 1, purpose: 1, channel: 1 }, { unique: true });

module.exports = mongoose.model("Otp", otpSchema);
