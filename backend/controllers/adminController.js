const User = require("../models/User");
const Course = require("../models/Course");
const Content = require("../models/Content");
const Log = require("../models/Log");
const { createAuditLog } = require("../services/auditService");

exports.getOverview = async (req, res) => {
  const [users, courses, content, suspiciousCount, recentLogs] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Content.countDocuments(),
    Log.countDocuments({ suspicious: true }),
    Log.find().sort({ createdAt: -1 }).limit(12).populate("user", "name email role"),
  ]);

  res.json({
    metrics: { users, courses, content, suspiciousCount },
    recentLogs,
  });
};

exports.listUsers = async (req, res) => {
  const users = await User.find()
    .select("-password -otpCodeHash")
    .populate("enrolledCourses", "title")
    .sort({ createdAt: -1 });
  res.json({ users });
};

exports.toggleUserBlock = async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  user.isBlocked = !user.isBlocked;
  await user.save();

  await createAuditLog({
    user: req.user._id,
    action: user.isBlocked ? "User blocked" : "User restored",
    category: "admin",
    severity: "warning",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { targetUserId: user._id, blocked: user.isBlocked },
  });

  res.json({ message: user.isBlocked ? "User blocked" : "User access restored" });
};

exports.getLogs = async (req, res) => {
  const logs = await Log.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "name email role");
  res.json({ logs });
};

exports.getSuspiciousActivity = async (req, res) => {
  const suspiciousEvents = await Log.find({ suspicious: true })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "name email role");
  res.json({ suspiciousEvents });
};

exports.getMyLogs = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { user: req.user._id };
  const logs = await Log.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("user", "name email role");
  res.json({ logs });
};

