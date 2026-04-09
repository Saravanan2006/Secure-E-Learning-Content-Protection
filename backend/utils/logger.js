const Log = require("../models/Log");

exports.logActivity = async (payload) => {
  try {
    await Log.create(payload);
  } catch (error) {
    console.error("Failed to persist audit log", error.message);
  }
};

exports.logError = (error) => {
  console.error("ERROR:", error.message);
};

