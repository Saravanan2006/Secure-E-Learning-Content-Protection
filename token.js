const jwt = require("jsonwebtoken");

// Secret key (use .env in real projects)
const SECRET = "KEY";

// ✅ Generate Token
exports.generateToken = (payload, expires = "1h") => {
  return jwt.sign(payload, SECRET, { expiresIn: expires });
};

// ✅ Verify Token
exports.verifyToken = (token) => {
  try {
    return jwt.verify(token, SECRET);
  } catch (err) {
    return null;
  }
};

// ✅ Decode Token (without verifying - optional)
exports.decodeToken = (token) => {
  return jwt.decode(token);
};
