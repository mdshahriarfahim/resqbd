import { Router } from "express";
import { register, login, me } from "../controllers/authController.js";
import { createLimiter } from "../middlewares/rateLimit.js";
import { protect } from "../middlewares/auth.js";

// 5 failed logins for one account from one address: wait 15 minutes
const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many failed logins.",
  keyFn: (req) => `${req.ip}|${String(req.body?.identifier || req.body?.phone || req.body?.email || "").trim().toLowerCase()}`,
});
const countFailures = (req, res, next) => {
  res.on("finish", () => { if (res.statusCode === 401) loginLimiter.record(req); });
  next();
};

const router = Router();
router.post("/register", register);
router.post("/login", loginLimiter.guard, countFailures, login);
router.get("/me", protect, me);
export default router;