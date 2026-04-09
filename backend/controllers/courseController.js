const Course = require("../models/Course");
const User = require("../models/User");
const { createAuditLog } = require("../services/auditService");

exports.createCourse = async (req, res) => {
  const { title, description, tags = [] } = req.body;
  if (!title) {
    return res.status(400).json({ message: "Course title is required" });
  }

  const course = await Course.create({
    title,
    description,
    tags,
    createdBy: req.user._id,
    instructors: req.user.role === "instructor" ? [req.user._id] : [],
  });

  await createAuditLog({
    user: req.user._id,
    action: "Course created",
    category: "content",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { courseId: course._id, title },
  });

  res.status(201).json({ course });
};

exports.listCourses = async (req, res) => {
  let query = {};
  if (req.user.role === "student") {
    query = { _id: { $in: req.user.enrolledCourses } };
  } else if (req.user.role === "instructor") {
    query = { instructors: req.user._id };
  }

  const courses = await Course.find(query)
    .populate("createdBy", "name email role")
    .populate("enrolledStudents", "name email")
    .sort({ createdAt: -1 });

  res.json({ courses });
};

exports.enrollStudent = async (req, res) => {
  const { studentId } = req.body;
  const course = await Course.findById(req.params.courseId);
  const student = await User.findById(studentId);

  if (!course || !student || student.role !== "student") {
    return res.status(404).json({ message: "Course or student not found" });
  }

  if (!course.enrolledStudents.some((id) => id.toString() === studentId)) {
    course.enrolledStudents.push(student._id);
  }

  if (!student.enrolledCourses.some((id) => id.toString() === course._id.toString())) {
    student.enrolledCourses.push(course._id);
  }

  await course.save();
  await student.save();

  await createAuditLog({
    user: req.user._id,
    action: "Student enrolled",
    category: "content",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { courseId: course._id, studentId: student._id },
  });

  res.json({ message: "Student enrolled successfully" });
};

