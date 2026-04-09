const express = require("express");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const {
  createCourse,
  listCourses,
  enrollStudent,
} = require("../controllers/courseController");

const router = express.Router();

router.get("/", auth, listCourses);
router.post("/", auth, allowRoles("admin", "instructor"), createCourse);
router.post("/:courseId/enroll", auth, allowRoles("admin", "instructor"), enrollStudent);

module.exports = router;

