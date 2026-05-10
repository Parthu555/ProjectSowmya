import crypto from "crypto";

const sessions = new Map();

export const createAdminSession = () => {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now());
  return token;
};

export const verifyAdminSession = (req, res, next) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

  if (!token || !sessions.has(token)) {
    return res.status(401).json({ message: "Unauthorized admin request." });
  }
  next();
};
