const express = require("express");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
  uploadContent,
  listAccessibleContent,
  generateAccessToken,
  streamContent,
  verifyIntegrity,
} = require("../controllers/contentController");

const router = express.Router();

router.get("/", auth, listAccessibleContent);
router.post(
  "/upload",
  auth,
  allowRoles("admin", "instructor"),
  upload.single("file"),
  uploadContent
);
router.post("/:contentId/access-token", auth, generateAccessToken);
router.get("/:contentId/stream", streamContent);
router.get("/:contentId/verify", auth, allowRoles("admin", "instructor"), verifyIntegrity);

module.exports = router;

