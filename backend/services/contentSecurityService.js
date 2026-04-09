const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { encryptBuffer, decryptBuffer } = require("../utils/encrypt");
const { createAccessToken, verifyAccessToken } = require("../utils/token");

const uploadsDir = path.join(__dirname, "..", "uploads");

const ensureUploadsDir = async () => {
  await fs.mkdir(uploadsDir, { recursive: true });
};

const sha256 = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");

const storeEncryptedFile = async (file) => {
  await ensureUploadsDir();
  const { encrypted, iv, authTag } = encryptBuffer(file.buffer);
  const filename = `${Date.now()}-${crypto.randomUUID()}.bin`;
  const encryptedPath = path.join(uploadsDir, filename);
  await fs.writeFile(encryptedPath, encrypted);

  return {
    encryptedPath,
    iv,
    authTag,
    integrityHash: sha256(file.buffer),
  };
};

const decryptContentFile = async (content) => {
  const encrypted = await fs.readFile(content.encryptedPath);
  return decryptBuffer({
    encrypted,
    iv: content.encryption.iv,
    authTag: content.encryption.authTag,
  });
};

const verifyContentIntegrity = async (content) => {
  const decrypted = await decryptContentFile(content);
  return sha256(decrypted) === content.integrityHash;
};

const issueSignedAccessToken = ({ content, user, ip, deviceFingerprint }) =>
  createAccessToken(
    {
      contentId: content._id.toString(),
      userId: user._id.toString(),
      ip,
      deviceFingerprint,
      watermark: user.email,
    },
    `${content.signedUrlTtlSeconds}s`
  );

const validateSignedAccessToken = (token) => verifyAccessToken(token);

module.exports = {
  sha256,
  storeEncryptedFile,
  decryptContentFile,
  verifyContentIntegrity,
  issueSignedAccessToken,
  validateSignedAccessToken,
};

