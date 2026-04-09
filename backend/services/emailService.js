const nodemailer = require("nodemailer");
const twilio = require("twilio");
const { createAuditLog } = require("./auditService");

const createTransporter = () => {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || "false") === "true";

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
};

const createTwilioClient = () => {
  const sid = process.env.TWILIO_SID || process.env.TWILIO_ACCOUNT_SID;
  const auth = process.env.TWILIO_AUTH || process.env.TWILIO_AUTH_TOKEN;
  const phone = process.env.TWILIO_PHONE || process.env.TWILIO_PHONE_NUMBER;

  if (!sid || !auth || !phone) {
    return null;
  }

  return {
    client: twilio(sid, auth),
    fromPhone: phone,
  };
};

const maskEmail = (email = "") => {
  const [name, domain] = email.split("@");
  if (!name || !domain) {
    return "hidden";
  }
  const visible = name.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(name.length - 2, 1))}@${domain}`;
};

const maskPhone = (phoneNumber = "") => {
  if (!phoneNumber) {
    return "hidden";
  }
  const last4 = phoneNumber.slice(-4);
  return `${"*".repeat(Math.max(phoneNumber.length - 4, 1))}${last4}`;
};

const buildDeliveryResult = ({ channel, destinationHint, delivered, provider, message, debugOtpCode }) => ({
  channel,
  destinationHint,
  delivered,
  provider,
  message,
  ...(debugOtpCode ? { debugOtpCode } : {}),
});

const sendOtpBySms = async ({ user, otpCode }) => {
  const twilioConfig = createTwilioClient();

  if (!user.phoneNumber) {
    return buildDeliveryResult({
      channel: "sms",
      destinationHint: "hidden",
      delivered: false,
      provider: "sms-missing-phone",
      message: "No phone number is saved on this account.",
    });
  }

  if (!twilioConfig) {
    await createAuditLog({
      user: user._id,
      action: "SMS OTP provider not configured",
      category: "auth",
      severity: "warning",
      details: {
        channel: "sms",
        destination: maskPhone(user.phoneNumber),
        deliveredBy: "missing-twilio-config",
      },
    });

    return buildDeliveryResult({
      channel: "sms",
      destinationHint: maskPhone(user.phoneNumber),
      delivered: false,
      provider: "twilio-not-configured",
      message: "SMS provider is not configured. Add Twilio credentials in backend/.env.",
      debugOtpCode: process.env.NODE_ENV !== "production" ? otpCode : undefined,
    });
  }

  try {
    await twilioConfig.client.messages.create({
      body: `Your ShieldStream Academy OTP is ${otpCode}. It expires in 5 minutes.`,
      from: twilioConfig.fromPhone,
      to: user.phoneNumber,
    });

    await createAuditLog({
      user: user._id,
      action: "OTP sent by SMS",
      category: "auth",
      details: {
        channel: "sms",
        destination: maskPhone(user.phoneNumber),
        deliveredBy: "twilio",
      },
    });

    return buildDeliveryResult({
      channel: "sms",
      destinationHint: maskPhone(user.phoneNumber),
      delivered: true,
      provider: "twilio",
      message: "OTP sent to your phone number.",
    });
  } catch (error) {
    await createAuditLog({
      user: user._id,
      action: "SMS OTP delivery failed",
      category: "auth",
      severity: "warning",
      details: {
        channel: "sms",
        destination: maskPhone(user.phoneNumber),
        deliveredBy: "twilio",
        error: error.message,
      },
    });

    return buildDeliveryResult({
      channel: "sms",
      destinationHint: maskPhone(user.phoneNumber),
      delivered: false,
      provider: "twilio-error",
      message: `SMS delivery failed: ${error.message}`,
      debugOtpCode: process.env.NODE_ENV !== "production" ? otpCode : undefined,
    });
  }
};

const sendOtpByEmail = async ({ user, otpCode }) => {
  const transporter = createTransporter();
  const fromAddress = process.env.SMTP_FROM || process.env.EMAIL_USER || process.env.SMTP_USER;

  if (!transporter) {
    await createAuditLog({
      user: user._id,
      action: "Email OTP provider not configured",
      category: "auth",
      severity: "warning",
      details: {
        channel: "email",
        destination: maskEmail(user.email),
        deliveredBy: "missing-email-config",
      },
    });

    return buildDeliveryResult({
      channel: "email",
      destinationHint: maskEmail(user.email),
      delivered: false,
      provider: "email-not-configured",
      message: "Email provider is not configured. Add Gmail SMTP credentials in backend/.env.",
      debugOtpCode: process.env.NODE_ENV !== "production" ? otpCode : undefined,
    });
  }

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: user.email,
      subject: "Your ShieldStream Academy OTP",
      text: `Your one-time password is ${otpCode}. It expires in 5 minutes.`,
      html: `<p>Your one-time password is <strong>${otpCode}</strong>.</p><p>It expires in 5 minutes.</p>`,
    });

    await createAuditLog({
      user: user._id,
      action: "OTP sent by email",
      category: "auth",
      details: {
        channel: "email",
        destination: maskEmail(user.email),
        deliveredBy: "smtp",
      },
    });

    return buildDeliveryResult({
      channel: "email",
      destinationHint: maskEmail(user.email),
      delivered: true,
      provider: "smtp",
      message: "OTP sent to your email address.",
    });
  } catch (error) {
    await createAuditLog({
      user: user._id,
      action: "Email OTP delivery failed",
      category: "auth",
      severity: "warning",
      details: {
        channel: "email",
        destination: maskEmail(user.email),
        deliveredBy: "smtp",
        error: error.message,
      },
    });

    return buildDeliveryResult({
      channel: "email",
      destinationHint: maskEmail(user.email),
      delivered: false,
      provider: "smtp-error",
      message: `Email delivery failed: ${error.message}`,
      debugOtpCode: process.env.NODE_ENV !== "production" ? otpCode : undefined,
    });
  }
};

const sendOtpCode = async ({ user, otpCode }) => {
  const channel = user.otpDeliveryChannel || "sms";
  return channel === "sms" ? sendOtpBySms({ user, otpCode }) : sendOtpByEmail({ user, otpCode });
};

const sendSecurityAlert = async ({ user, action, ip, deviceFingerprint, message }) => {
  console.log(`[SECURITY ALERT] ${message}`);
  await createAuditLog({
    user,
    action,
    category: "security",
    severity: "warning",
    ip,
    deviceFingerprint,
    details: { message, deliveredBy: "console-alert" },
    suspicious: true,
  });
};

module.exports = { sendOtpCode, sendSecurityAlert };
