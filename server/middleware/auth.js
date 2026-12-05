const jwt = require("jsonwebtoken");
const User = require("../models/User");

if (!process.env.JWT_SECRET) {
  console.warn(
    "Warning: JWT_SECRET is not set in server/.env; using development fallback secret."
  );
}

const JWT_SECRET =
  process.env.JWT_SECRET || "campus360_dev_secret_change_in_env";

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

module.exports = {
  JWT_SECRET,
  protect,
  authorize,
};
