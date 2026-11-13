import jwt from "jsonwebtoken";
export function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
   
    return res.status(401).json({ message: "Authentication required", code: "NO_TOKEN" });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
  req.user = { id: payload.id, role: payload.role };
    next();
  } catch (err) {
    const expired = err.name === "TokenExpiredError";
    return res.status(401).json({
      message: expired ? "Session expired, please log in again" : "Invalid token",
   
      code: expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
    });
  }
}


export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role)
    ? next()
   : res.status(403).json({ message: "You do not have access to this resource", code: "FORBIDDEN" });
