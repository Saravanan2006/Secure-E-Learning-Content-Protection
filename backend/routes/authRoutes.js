const express = require("express");
const {
  register,
  login,
  getProfile,
  validateContact,
  sendEmailOtp,
  sendPhoneOtp,
  verifyOtp,
  resetPassword,
} = require("../controllers/authController");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/validate-contact", validateContact);
router.post("/send-email-otp", sendEmailOtp);
router.post("/send-phone-otp", sendPhoneOtp);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);
router.post("/login", login);
router.get("/me", auth, getProfile);

module.exports = router;
