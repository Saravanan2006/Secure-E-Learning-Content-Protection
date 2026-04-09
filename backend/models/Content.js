const mongoose = require("mongoose");

const contentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    contentType: {
      type: String,
      enum: ["video", "pdf", "notes"],
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    encryptedPath: { type: String, required: true },
    encryption: {
      iv: { type: String, required: true },
      authTag: { type: String, required: true },
      algorithm: { type: String, default: "aes-256-gcm" },
    },
    integrityHash: { type: String, required: true },
    watermarkText: { type: String, default: "" },
    signedUrlTtlSeconds: { type: Number, default: 300 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Content", contentSchema);

