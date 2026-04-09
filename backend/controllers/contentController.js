const Content = require("../models/Content");
const Course = require("../models/Course");
const { createAuditLog } = require("../services/auditService");
const {
  storeEncryptedFile,
  decryptContentFile,
  verifyContentIntegrity,
  issueSignedAccessToken,
  validateSignedAccessToken,
} = require("../services/contentSecurityService");

const canAccessCourse = (user, course) => {
  if (user.role === "admin") return true;
  if (user.role === "instructor") {
    return course.instructors.some((id) => id.toString() === user._id.toString());
  }
  return user.enrolledCourses.some((id) => id.toString() === course._id.toString());
};

exports.uploadContent = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "A file upload is required" });
  }

  const { title, description, contentType, courseId } = req.body;
  if (!title || !contentType || !courseId) {
    return res.status(400).json({ message: "Title, type, and course are required" });
  }

  const course = await Course.findById(courseId);

  if (!course) {
    return res.status(404).json({ message: "Course not found" });
  }

  if (!canAccessCourse(req.user, course) && req.user.role !== "admin") {
    return res.status(403).json({ message: "You cannot upload into this course" });
  }

  const storedFile = await storeEncryptedFile(req.file);
  const content = await Content.create({
    title,
    description,
    contentType,
    course: course._id,
    uploadedBy: req.user._id,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    encryptedPath: storedFile.encryptedPath,
    encryption: {
      iv: storedFile.iv,
      authTag: storedFile.authTag,
    },
    integrityHash: storedFile.integrityHash,
    watermarkText: req.user.email,
  });

  await createAuditLog({
    user: req.user._id,
    action: "Encrypted content uploaded",
    category: "content",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { contentId: content._id, courseId: course._id, type: contentType },
  });

  res.status(201).json({ content });
};

exports.listAccessibleContent = async (req, res) => {
  let courses = req.user.enrolledCourses;
  if (req.user.role === "admin") {
    courses = undefined;
  } else if (req.user.role === "instructor") {
    const ownedCourses = await Course.find({ instructors: req.user._id }).select("_id");
    courses = ownedCourses.map((course) => course._id);
  }

  const query = courses ? { course: { $in: courses } } : {};
  const contentItems = await Content.find(query)
    .populate("course", "title description")
    .populate("uploadedBy", "name email role")
    .sort({ createdAt: -1 });

  res.json({ contentItems });
};

exports.generateAccessToken = async (req, res) => {
  const content = await Content.findById(req.params.contentId).populate("course");
  if (!content) {
    return res.status(404).json({ message: "Content not found" });
  }

  if (!canAccessCourse(req.user, content.course)) {
    await createAuditLog({
      user: req.user._id,
      action: "Unauthorized content access blocked",
      category: "security",
      severity: "warning",
      ip: req.requestContext.ip,
      deviceFingerprint: req.requestContext.deviceFingerprint,
      suspicious: true,
      details: { contentId: content._id },
    });
    return res.status(403).json({ message: "Access denied for this content" });
  }

  const accessToken = issueSignedAccessToken({
    content,
    user: req.user,
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
  });

  await createAuditLog({
    user: req.user._id,
    action: "Signed content URL issued",
    category: "streaming",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { contentId: content._id, ttl: content.signedUrlTtlSeconds },
  });

  res.json({
    accessToken,
    streamUrl: `/api/content/${content._id}/stream?token=${accessToken}`,
    watermark: req.user.email,
    expiresInSeconds: content.signedUrlTtlSeconds,
  });
};

exports.streamContent = async (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.status(401).json({ message: "Signed token is required" });
  }

  const payload = validateSignedAccessToken(token);
  const content = await Content.findById(req.params.contentId);
  if (!content) {
    return res.status(404).json({ message: "Content not found" });
  }

  const requestIp = req.requestContext.ip;
  const requestDevice = req.requestContext.deviceFingerprint;
  const suspicious = payload.ip !== requestIp || payload.deviceFingerprint !== requestDevice;

  if (payload.contentId !== content._id.toString() || suspicious) {
    await createAuditLog({
      user: payload.userId,
      action: "Shared or replayed content token detected",
      category: "security",
      severity: "critical",
      ip: requestIp,
      deviceFingerprint: requestDevice,
      suspicious: true,
      details: { contentId: content._id, tokenUserId: payload.userId },
    });
    return res.status(403).json({ message: "Token replay detected" });
  }

  const verified = await verifyContentIntegrity(content);
  if (!verified) {
    await createAuditLog({
      user: payload.userId,
      action: "Tampered file detected",
      category: "security",
      severity: "critical",
      ip: requestIp,
      deviceFingerprint: requestDevice,
      suspicious: true,
      details: { contentId: content._id },
    });
    return res.status(409).json({ message: "Integrity check failed for this file" });
  }

  const fileBuffer = await decryptContentFile(content);
  const range = req.headers.range;
  const total = fileBuffer.length;
  const mimeType = content.mimeType || "application/octet-stream";

  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", mimeType);
  res.setHeader("X-Watermark-User", payload.watermark);

  if (range) {
    const [startPart, endPart] = range.replace(/bytes=/, "").split("-");
    const start = Number(startPart);
    const end = endPart ? Number(endPart) : Math.min(start + 1024 * 1024, total - 1);
    const chunk = fileBuffer.subarray(start, end + 1);

    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
    res.setHeader("Content-Length", chunk.length);
    return res.end(chunk);
  }

  res.setHeader("Content-Length", total);
  return res.end(fileBuffer);
};

exports.verifyIntegrity = async (req, res) => {
  const content = await Content.findById(req.params.contentId);
  if (!content) {
    return res.status(404).json({ message: "Content not found" });
  }

  const isValid = await verifyContentIntegrity(content);
  await createAuditLog({
    user: req.user._id,
    action: "Manual integrity verification executed",
    category: "security",
    ip: req.requestContext.ip,
    deviceFingerprint: req.requestContext.deviceFingerprint,
    details: { contentId: content._id, isValid },
    suspicious: !isValid,
    severity: isValid ? "info" : "critical",
  });

  res.json({ isValid });
};

