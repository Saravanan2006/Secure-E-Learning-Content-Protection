const multer = require("multer");

const allowedMimeTypes = [
  "video/mp4",
  "video/webm",
  "application/pdf",
  "text/plain",
  "application/json",
];

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024 * 80 },
  fileFilter: (req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return cb(new Error("Unsupported file type"));
    }

    cb(null, true);
  },
});

