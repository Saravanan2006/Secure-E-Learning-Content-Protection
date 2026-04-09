const nodemailer = require("nodemailer");

const createEmailTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const sendEmailOtp = async ({ to, otp, purpose }) => {
  const transporter = createEmailTransporter();

  if (!transporter) {
    throw new Error("Email OTP is not configured. Set EMAIL_USER and EMAIL_PASS in backend/.env.");
  }

  const subject = purpose === "password_reset" ? "Your password reset OTP" : "Your registration OTP";
  const text = `Your OTP is ${otp}. It expires in 5 minutes.`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    text,
    html: `<p>Your OTP is <strong>${otp}</strong>.</p><p>It expires in 5 minutes.</p>`,
  });
};

module.exports = { sendEmailOtp };
