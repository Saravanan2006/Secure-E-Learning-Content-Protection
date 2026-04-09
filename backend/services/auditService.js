const Log = require("../models/Log");

const createAuditLog = async ({
  user = null,
  action,
  category = "system",
  severity = "info",
  ip = "",
  deviceFingerprint = "",
  details = {},
  suspicious = false,
}) => {
  await Log.create({
    user,
    action,
    category,
    severity,
    ip,
    deviceFingerprint,
    details,
    suspicious,
  });
};

module.exports = { createAuditLog };

