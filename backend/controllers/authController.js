const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const User = require("../models/User");
const Otp = require("../models/Otp");
const { createAuthToken } = require("../utils/token");
const { createAuditLog } = require("../services/auditService");
const { sendSecurityAlert } = require("../services/emailService");
const { sendEmailOtp } = require("../utils/email");
const { sendPhoneOtp } = require("../utils/sms");
const {
  validateEmailAddress,
  validatePhoneNumber,
  normalizeEmail,
  normalizePhoneNumber,
} = require("../services/contactValidationService");

const REGISTRATION = "registration";
const PASSWORD_RESET = "password_reset";
const OTP_TTL_MS = 5 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
const verificationSessions = new Map();
const passwordResetSessions = new Map();

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const generateSessionToken = () => crypto.randomBytes(24).toString("hex");

const buildSafeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber,
  isEmailVerified: user.isEmailVerified,
  isPhoneVerified: user.isPhoneVerified,
  role: user.role,
  isBlocked: user.isBlocked,
  enrolledCourses: user.enrolledCourses,
  trustedDevices: user.trustedDevices,
  deviceLimit: user.deviceLimit,
});

const getStoreForPurpose = (purpose) => (purpose === REGISTRATION ? verificationSessions : passwordResetSessions);

const setVerificationSession = ({ identifier, channel, purpose }) => {
  const token = generateSessionToken();
  getStoreForPurpose(purpose).set(token, {
    identifier,
    channel,
    purpose,
    expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
  });
  return token;
};

const getSessionTokenPayload = ({ token, purpose }) => {
  const session = getStoreForPurpose(purpose).get(token);
  if (!session) {
    return null;
  }

  if (session.expiresAt < Date.now()) {
    getStoreForPurpose(purpose).delete(token);
    return null;
  }

  return session;
};

const consumeSessionToken = ({ token, purpose }) => {
  const store = getStoreForPurpose(purpose);
  const session = getSessionTokenPayload({ token, purpose });
  if (session) {
    store.delete(token);
  }
  return session;
};

const createOrReplaceOtp = async ({ identifier, channel, purpose, otp }) => {
  const hashedOtp = await bcrypt.hash(otp, 10);
  await Otp.findOneAndUpdate(
    { identifier, channel, purpose },
    {
      identifier,
      channel,
      purpose,
      otp: hashedOtp,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
};

const validateRegistrationPayload = async ({ name, email, password, role, phoneNumber }) => {
  if (!name || !email || !password) {
    return "Name, email, and password are required";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }

  if (role && !["admin", "instructor", "student"].includes(role)) {
    return "Invalid role";
  }

  const emailValidation = await validateEmailAddress(email);
  if (!emailValidation.valid) {
    return emailValidation.reason;
  }

  if (phoneNumber) {
    const phoneValidation = validatePhoneNumber(phoneNumber);
    if (!phoneValidation.valid) {
      return phoneValidation.reason;
    }
  }

  return null;
};

const sendOtpByChannel = async ({ identifier, channel, otp, purpose }) => {
  if (channel === "email") {
    await sendEmailOtp({ to: identifier, otp, purpose });
    return { destinationHint: identifier.replace(/(^..).+(@.*$)/, "$1***$2") };
  }

  await sendPhoneOtp({ to: identifier, otp, purpose });
  return { destinationHint: `${"*".repeat(Math.max(identifier.length - 4, 1))}${identifier.slice(-4)}` };
};

exports.sendEmailOtp = async (req, res) => {
  const purpose = req.body.purpose || REGISTRATION;
  const emailValidation = await validateEmailAddress(req.body.email);

  if (!emailValidation.valid) {
    return res.status(400).json({ message: emailValidation.reason });
  }

  if (purpose === REGISTRATION) {
    const exists = await User.findOne({ email: emailValidation.normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: "Email is already registered" });
    }
  } else if (purpose === PASSWORD_RESET) {
    const exists = await User.findOne({ email: emailValidation.normalizedEmail });
    if (!exists) {
      return res.status(404).json({ message: "No account found for this email" });
    }
  }

  const otp = generateOtp();
  await createOrReplaceOtp({ identifier: emailValidation.normalizedEmail, channel: "email", purpose, otp });
  const delivery = await sendOtpByChannel({ identifier: emailValidation.normalizedEmail, channel: "email", otp, purpose });

  await createAuditLog({
    action: "Email OTP sent",
    category: "auth",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { purpose, identifier: emailValidation.normalizedEmail },
  });

  res.json({ success: true, channel: "email", identifier: emailValidation.normalizedEmail, destinationHint: delivery.destinationHint, message: "OTP sent to email" });
};

exports.sendPhoneOtp = async (req, res) => {
  const purpose = req.body.purpose || REGISTRATION;
  const phoneValidation = validatePhoneNumber(req.body.phoneNumber);

  if (!phoneValidation.valid) {
    return res.status(400).json({ message: phoneValidation.reason });
  }

  if (purpose === REGISTRATION) {
    const exists = await User.findOne({ phoneNumber: phoneValidation.normalizedPhoneNumber });
    if (exists) {
      return res.status(409).json({ message: "Phone number is already registered" });
    }
  } else if (purpose === PASSWORD_RESET) {
    const exists = await User.findOne({ phoneNumber: phoneValidation.normalizedPhoneNumber });
    if (!exists) {
      return res.status(404).json({ message: "No account found for this phone number" });
    }
  }

  const otp = generateOtp();
  await createOrReplaceOtp({ identifier: phoneValidation.normalizedPhoneNumber, channel: "phone", purpose, otp });
  const delivery = await sendOtpByChannel({ identifier: phoneValidation.normalizedPhoneNumber, channel: "phone", otp, purpose });

  await createAuditLog({
    action: "Phone OTP sent",
    category: "auth",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { purpose, identifier: phoneValidation.normalizedPhoneNumber },
  });

  res.json({ success: true, channel: "phone", identifier: phoneValidation.normalizedPhoneNumber, destinationHint: delivery.destinationHint, message: "OTP sent to phone" });
};

exports.verifyOtp = async (req, res) => {
  const purpose = req.body.purpose || REGISTRATION;
  const channel = req.body.channel === "phone" ? "phone" : "email";
  const identifier = channel === "phone" ? normalizePhoneNumber(req.body.identifier) : normalizeEmail(req.body.identifier);
  const otpCode = String(req.body.otp || "").trim();

  const otpRecord = await Otp.findOne({ identifier, channel, purpose });
  if (!otpRecord) {
    return res.status(404).json({ message: "OTP request not found" });
  }

  if (otpRecord.expiresAt < new Date()) {
    await Otp.deleteOne({ _id: otpRecord._id });
    return res.status(400).json({ message: "OTP has expired" });
  }

  if (otpRecord.attempts >= 3) {
    await Otp.deleteOne({ _id: otpRecord._id });
    return res.status(429).json({ message: "Maximum OTP attempts exceeded" });
  }

  const isValid = await bcrypt.compare(otpCode, otpRecord.otp);
  if (!isValid) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    return res.status(401).json({ message: "Invalid OTP" });
  }

  await Otp.deleteOne({ _id: otpRecord._id });
  const verificationToken = setVerificationSession({ identifier, channel, purpose });

  await createAuditLog({
    action: "OTP verified",
    category: "auth",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { purpose, identifier, channel },
  });

  res.json({ success: true, verificationToken, purpose, channel, identifier });
};

exports.register = async (req, res) => {
  const validationMessage = await validateRegistrationPayload(req.body);
  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const verification = getSessionTokenPayload({ token: req.body.verificationToken, purpose: REGISTRATION });
  if (!verification) {
    return res.status(401).json({ message: "Complete OTP verification before registration" });
  }

  const normalizedEmail = normalizeEmail(req.body.email);
  const normalizedPhoneNumber = normalizePhoneNumber(req.body.phoneNumber);

  if (
    (verification.channel === "email" && verification.identifier !== normalizedEmail) ||
    (verification.channel === "phone" && verification.identifier !== normalizedPhoneNumber)
  ) {
    return res.status(401).json({ message: "Verified OTP does not match the registration contact" });
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(409).json({ message: "Email is already registered" });
  }

  const password = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    name: req.body.name,
    email: normalizedEmail,
    phoneNumber: normalizedPhoneNumber,
    isEmailVerified: verification.channel === "email",
    isPhoneVerified: verification.channel === "phone",
    password,
    role: req.body.role || "student",
  });

  consumeSessionToken({ token: req.body.verificationToken, purpose: REGISTRATION });

  await createAuditLog({
    user: user._id,
    action: "User registered",
    category: "auth",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { role: user.role },
  });

  const token = createAuthToken(user);
  res.status(201).json({ token, user: buildSafeUser(user) });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: normalizeEmail(email) }).populate("enrolledCourses", "title");
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (user.isBlocked) {
    return res.status(403).json({ message: "This account has been blocked by an administrator" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    await createAuditLog({ user: user._id, action: "Failed login attempt", category: "auth", severity: "warning", ip: req.requestContext.ip, deviceFingerprint: req.requestContext.deviceFingerprint, suspicious: true, details: { reason: "Password mismatch" } });
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const existingDevice = user.trustedDevices.find((device) => device.fingerprint === req.requestContext.deviceFingerprint);
  if (!existingDevice && user.trustedDevices.length >= user.deviceLimit) {
    await sendSecurityAlert({ user: user._id, action: "Device limit exceeded", ip: req.requestContext.ip, deviceFingerprint: req.requestContext.deviceFingerprint, message: `Blocked login for ${user.email} because device binding limit was exceeded.` });
    return res.status(403).json({ message: "Device limit exceeded for this account" });
  }

  if (!existingDevice) {
    user.trustedDevices.push({ fingerprint: req.requestContext.deviceFingerprint, userAgent: req.requestContext.userAgent, lastIp: req.requestContext.ip });
  } else {
    existingDevice.lastSeenAt = new Date();
    existingDevice.lastIp = req.requestContext.ip;
    existingDevice.userAgent = req.requestContext.userAgent;
  }

  const ipChanged = user.lastLoginIp && user.lastLoginIp !== req.requestContext.ip;
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.requestContext.ip;
  await user.save();

  if (ipChanged) {
    await sendSecurityAlert({ user: user._id, action: "Login from new IP", ip: req.requestContext.ip, deviceFingerprint: req.requestContext.deviceFingerprint, message: `New IP login detected for ${user.email}.` });
  }

  await createAuditLog({ user: user._id, action: "User logged in", category: "auth", ip: req.requestContext.ip, deviceFingerprint: req.requestContext.deviceFingerprint, details: { role: user.role, ipChanged }, suspicious: Boolean(ipChanged) });

  const token = createAuthToken(user);
  res.json({ token, user: buildSafeUser(user) });
};

exports.resetPassword = async (req, res) => {
  const session = getSessionTokenPayload({ token: req.body.verificationToken, purpose: PASSWORD_RESET });
  if (!session) {
    return res.status(401).json({ message: "Verify OTP before resetting password" });
  }

  if (!req.body.password || req.body.password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }

  const query = session.channel === "email" ? { email: session.identifier } : { phoneNumber: session.identifier };
  const user = await User.findOne(query);
  if (!user) {
    return res.status(404).json({ message: "User not found for password reset" });
  }

  user.password = await bcrypt.hash(req.body.password, 12);
  await user.save();
  consumeSessionToken({ token: req.body.verificationToken, purpose: PASSWORD_RESET });

  await createAuditLog({ user: user._id, action: "Password reset completed", category: "auth", ip: req.requestContext.ip, deviceFingerprint: req.requestContext.deviceFingerprint });

  res.json({ success: true, message: "Password reset successful" });
};

exports.getProfile = async (req, res) => {
  const user = await User.findById(req.user._id).select("-password").populate("enrolledCourses", "title description");
  res.json({ user });
};

exports.validateContact = async (req, res) => {
  const emailValidation = await validateEmailAddress(req.body.email);
  const phoneValidation = req.body.phoneNumber ? validatePhoneNumber(req.body.phoneNumber) : { valid: true, normalizedPhoneNumber: "", reason: null };

  res.json({
    valid: emailValidation.valid && phoneValidation.valid,
    email: { valid: emailValidation.valid, normalized: emailValidation.normalizedEmail, reason: emailValidation.reason },
    phoneNumber: { valid: phoneValidation.valid, normalized: phoneValidation.normalizedPhoneNumber, reason: phoneValidation.reason },
  });
};

