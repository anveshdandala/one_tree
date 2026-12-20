import { verifyToken } from "@clerk/backend";
export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : undefined;
  if (!token) {
    console.warn("Auth rejected: missing Bearer token", req.method, req.originalUrl);
    return res.status(401).json({ error: "No token" });
  }

  try {
    const payload = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
    });
    req.clerkUserId = payload.sub;
    console.log("Auth verified for Clerk subject:", payload.sub);
    next();
  } catch (e) {
    console.warn("Auth error:", e.message);
    res.status(401).json({ error: "Invalid token" });
  }
}
