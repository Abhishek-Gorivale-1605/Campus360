const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Require JWT_SECRET at startup instead of falling back to a hardcoded string
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is missing.");
  process.exit(1);
}

// Verify JWT from Authorization: Bearer <token> and attach req.user
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select("-passwordHash");

    if (!user) {
      return res
        .status(401)
        .json({ message: "Not authorized, user no longer exists" });
    }

    const status = user.status || "approved";
    if (status === "pending") {
      return res
        .status(403)
        .json({ message: "Your registration is pending approval" });
    }
    if (status === "rejected") {
      return res
        .status(403)
        .json({ message: "Your registration was rejected" });
    }

    req.user = user;
    return next();
  } catch {
    return res
      .status(401)
      .json({ message: "Not authorized, invalid or expired token" });
  }
};

// Restrict access to specific user roles (e.g. authorize("admin", "faculty"))
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Forbidden: insufficient permissions" });
    }
    return next();
  };
};

// Check whether a faculty user is assigned to a given Subject document
function isFacultyAssignedToSubject(user, subject) {
  if (!user || user.role !== "faculty") return true;
  if (!subject) return false;

  if (user.profile && subject.faculty) {
    const subjectFacultyId = subject.faculty._id || subject.faculty;
    if (String(subjectFacultyId) === String(user.profile)) {
      return true;
    }
  }

  return (
    Boolean(subject.facultyName) &&
    subject.facultyName.trim().toLowerCase() ===
      String(user.name || "")
        .trim()
        .toLowerCase()
  );
}

module.exports = {
  JWT_SECRET,
  protect,
  authorize,
  isFacultyAssignedToSubject,
};
