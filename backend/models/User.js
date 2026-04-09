const mongoose = require("mongoose");

const trustedDeviceSchema = new mongoose.Schema(
  {
    fingerprint: { type: String, required: true },
    userAgent: { type: String, default: "" },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    lastIp: { type: String, default: "" },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: { type: String, default: "", trim: true },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "instructor", "student"],
      default: "student",
    },
    isBlocked: { type: Boolean, default: false },
    enrolledCourses: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: [] },
    ],
    trustedDevices: [trustedDeviceSchema],
    deviceLimit: { type: Number, default: 2 },
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
