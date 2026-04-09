const dns = require("node:dns").promises;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[1-9]\d{9,14}$/;
const disposableDomains = new Set([
  "10minutemail.com",
  "discard.email",
  "example.com",
  "fakeinbox.com",
  "guerrillamail.com",
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
]);

const normalizeEmail = (email = "") => String(email).trim().toLowerCase();
const normalizePhoneNumber = (phoneNumber = "") => String(phoneNumber).replace(/[\s()-]/g, "").trim();

const validatePhoneNumber = (phoneNumber) => {
  const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);

  if (!normalizedPhoneNumber) {
    return { valid: false, normalizedPhoneNumber, reason: "Phone number is required" };
  }

  if (!phoneRegex.test(normalizedPhoneNumber)) {
    return {
      valid: false,
      normalizedPhoneNumber,
      reason: "Enter a valid phone number in international format, for example +919876543210",
    };
  }

  return { valid: true, normalizedPhoneNumber, reason: null };
};

const validateEmailAddress = async (email) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return { valid: false, normalizedEmail, reason: "Email is required" };
  }

  if (!emailRegex.test(normalizedEmail)) {
    return { valid: false, normalizedEmail, reason: "Enter a valid email address" };
  }

  const [, domain = ""] = normalizedEmail.split("@");

  if (disposableDomains.has(domain)) {
    return {
      valid: false,
      normalizedEmail,
      reason: "Disposable or placeholder email addresses are not allowed",
    };
  }

  try {
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords.length) {
      return {
        valid: false,
        normalizedEmail,
        reason: "This email domain cannot receive mail",
      };
    }
  } catch (error) {
    if (["ENOTFOUND", "ENODATA", "ESERVFAIL", "ETIMEOUT", "ECONNREFUSED"].includes(error.code)) {
      return {
        valid: false,
        normalizedEmail,
        reason: "This email domain could not be verified",
      };
    }

    throw error;
  }

  return { valid: true, normalizedEmail, reason: null };
};

module.exports = {
  normalizeEmail,
  normalizePhoneNumber,
  validateEmailAddress,
  validatePhoneNumber,
};
