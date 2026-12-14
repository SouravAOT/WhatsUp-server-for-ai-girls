function requireAppToken(req, res, next) {
  const expected = process.env.APP_API_TOKEN;
  if (!expected) return res.status(503).json({ error: "Server authentication is not configured." });
  const header = req.get("authorization") || "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!supplied || supplied !== expected) return res.status(401).json({ error: "Unauthorized" });
  next();
}
module.exports = { requireAppToken };
