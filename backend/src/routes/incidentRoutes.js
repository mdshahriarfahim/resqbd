import { Router } from "express";
import {
  createIncident, trackIncident, myIncidents, listIncidents, getIncident,
  cancelIncident, rematchIncident, closeIncident, markFalseReport, reportLimiter,
} from "../controllers/incidentController.js";
import { protect, optionalAuth, requireRole } from "../middlewares/auth.js";
import { incidentUpload } from "../middlewares/upload.js";

const router = Router();
router.post("/", optionalAuth, reportLimiter.guard, incidentUpload, createIncident);
router.get("/track/:trackingId", trackIncident);
router.get("/my", protect, myIncidents);
router.get("/", protect, requireRole("ADMIN"), listIncidents);
router.get("/:id", protect, getIncident);
router.patch("/:id/cancel", protect, cancelIncident);
router.post("/:id/rematch", protect, requireRole("ADMIN"), rematchIncident);
router.post("/:id/close", protect, requireRole("ADMIN"), closeIncident);
router.post("/:id/false-report", protect, requireRole("ADMIN"), markFalseReport);
export default router;