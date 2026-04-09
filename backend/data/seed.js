require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");
const Course = require("../models/Course");

const seed = async () => {
  await connectDB();

  const password = await bcrypt.hash("Password@123", 12);
  const [admin, instructor, student] = await Promise.all([
    User.findOneAndUpdate(
      { email: "admin@securelearn.local" },
      { name: "Admin", email: "admin@securelearn.local", password, role: "admin" },
      { returnDocument: 'after', upsert: true }
    ),
    User.findOneAndUpdate(
      { email: "instructor@securelearn.local" },
      {
        name: "Instructor",
        email: "instructor@securelearn.local",
        password,
        role: "instructor",
      },
      { returnDocument: 'after', upsert: true }
    ),
    User.findOneAndUpdate(
      { email: "student@securelearn.local" },
      { name: "Student", email: "student@securelearn.local", password, role: "student" },
      { returnDocument: 'after', upsert: true }
    ),
  ]);

  const course = await Course.findOneAndUpdate(
    { title: "Zero Trust Foundations" },
    {
      title: "Zero Trust Foundations",
      description: "Secure content delivery principles for premium learning platforms.",
      createdBy: instructor._id,
      instructors: [instructor._id],
      enrolledStudents: [student._id],
    },
    { returnDocument: 'after', upsert: true }
  );

  student.enrolledCourses = [course._id];
  await student.save();

  console.log("Seeded demo users and course");
  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});


