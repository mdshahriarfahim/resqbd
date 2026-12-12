// Decides which frontend origins may call the API / open the socket.
export const isOriginAllowed = (origin) => {
  if (!origin) return true; // Postman, curl, server-to-server
  const clean = origin.replace(/\/$/, "");
  const list = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (list.includes(clean)) return true;
  // In development, allow any localhost port so the frontend port never causes CORS trouble.
  if (process.env.NODE_ENV !== "production" && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(clean)) {
    return true;
  }
  return false;
};