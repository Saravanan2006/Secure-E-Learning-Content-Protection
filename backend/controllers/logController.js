const Log = require("../models/Log");

// ✅ Create Log (track activity)
exports.createLog = async (req, res) => {
  try {
    const log = new Log({
      user: req.user.id,
      action: req.body.action,
      ip: req.ip,
      time: new Date()
    });

    await log.save();

    res.json({ message: "Log saved" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Get All Logs (Admin use)
exports.getLogs = async (req, res) => {
  try {
    const logs = await Log.find().sort({ time: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Get Logs by User
exports.getUserLogs = async (req, res) => {
  try {
    const logs = await Log.find({ user: req.params.userId });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Delete Logs (optional)
exports.deleteLogs = async (req, res) => {
  try {
    await Log.deleteMany();
    res.json({ message: "All logs deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};