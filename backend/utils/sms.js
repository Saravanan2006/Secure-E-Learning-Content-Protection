const twilio = require("twilio");

const createSmsClient = () => {
  if (!process.env.TWILIO_SID || !process.env.TWILIO_AUTH || !process.env.TWILIO_PHONE) {
    return null;
  }

  return {
    client: twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH),
    from: process.env.TWILIO_PHONE,
  };
};

const sendPhoneOtp = async ({ to, otp, purpose }) => {
  const smsConfig = createSmsClient();

  if (!smsConfig) {
    throw new Error("Phone OTP is not configured. Set TWILIO_SID, TWILIO_AUTH, and TWILIO_PHONE in backend/.env.");
  }

  const context = purpose === "password_reset" ? "password reset" : "registration";

  await smsConfig.client.messages.create({
    body: `Your ShieldStream ${context} OTP is ${otp}. It expires in 5 minutes.`,
    from: smsConfig.from,
    to,
  });
};

module.exports = { sendPhoneOtp };
