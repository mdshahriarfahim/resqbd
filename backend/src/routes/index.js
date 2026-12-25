import { Router } from "express";
import authRoutes from "./authRoutes.js";
import incidentRoutes from "./incidentRoutes.js";
import volunteerRoutes from "./volunteerRoutes.js";
import assignmentRoutes from "./assignmentRoutes.js";
import userRoutes from "./userRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import adminRoutes from "./adminRoutes.js";
import safetyRoutes from "./safetyRoutes.js";
import { getSiteContent } from "../controllers/adminController.js";

import Incident from "../models/Incident.js";
import VolunteerProfile from "../models/VolunteerProfile.js";

const router = Router();
router.use("/auth", authRoutes);
router.use("/incidents", incidentRoutes);
router.use("/volunteers", volunteerRoutes);
router.use("/assignments", assignmentRoutes);
router.use("/users", userRoutes);
router.use("/notifications", notificationRoutes);
router.use("/admin", adminRoutes);
router.use("/safety", safetyRoutes); // public safety guides
router.get("/site-content", getSiteContent); // public
// public: counts only, no personal data
router.get("/stats", async (req, res, next) => {
  try {
    const [reports, resolved, volunteers] = await Promise.all([
      Incident.countDocuments(),
      Incident.countDocuments({ status: { $in: ["RESOLVED", "CLOSED"] } }),
      VolunteerProfile.countDocuments({ isVerified: true }),
    ]);
    res.json({ success: true, data: { reports, resolved, volunteers } });
  } catch (error) {
    next(error);
  }
});
export default router;