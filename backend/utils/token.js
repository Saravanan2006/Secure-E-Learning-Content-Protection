const jwt = require("jsonwebtoken");

const authSecret = process.env.JWT_SECRET || process.env.SECRET_KEY || "change-me";
const signedUrlSecret = process.env.SIGNED_URL_SECRET || `${authSecret}-signed`;

exports.createAuthToken = (user) =>
  jwt.sign({ id: user._id, role: user.role, email: user.email }, authSecret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
  });

exports.verifyAuthToken = (token) => jwt.verify(token, authSecret);

exports.createAccessToken = (payload, expiresIn = "5m") =>
  jwt.sign(payload, signedUrlSecret, { expiresIn });

exports.verifyAccessToken = (token) => jwt.verify(token, signedUrlSecret);

