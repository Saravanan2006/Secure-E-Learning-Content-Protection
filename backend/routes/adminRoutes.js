const express = require("express");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const {
  getOverview,
  listUsers,
  toggleUserBlock,
  getLogs,
  getSuspiciousActivity,
} = require("../controllers/adminController");

const router = express.Router();

router.use(auth, allowRoles("admin"));
router.get("/overview", getOverview);
router.get("/users", listUsers);
router.patch("/users/:userId/block", toggleUserBlock);
router.get("/logs", getLogs);
router.get("/suspicious", getSuspiciousActivity);

module.exports = router;

