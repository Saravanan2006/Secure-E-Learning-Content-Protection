const crypto = require("crypto");

const algorithm = "aes-256-gcm";
const secret = crypto
  .createHash("sha256")
  .update(process.env.FILE_ENCRYPTION_KEY || process.env.SECRET_KEY || "secure-content-key")
  .digest();

exports.encryptBuffer = (buffer) => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, secret, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encrypted,
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
  };
};

exports.decryptBuffer = ({ encrypted, iv, authTag }) => {
  const decipher = crypto.createDecipheriv(
    algorithm,
    secret,
    Buffer.from(iv, "hex")
  );
  decipher.setAuthTag(Buffer.from(authTag, "hex"));
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
};

