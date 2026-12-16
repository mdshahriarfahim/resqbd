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
export default router;