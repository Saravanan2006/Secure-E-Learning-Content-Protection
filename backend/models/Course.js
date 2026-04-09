const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    instructors: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
    enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
    tags: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);

