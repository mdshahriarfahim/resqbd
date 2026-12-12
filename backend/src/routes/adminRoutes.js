import { Router } from "express";
import {
  dashboard, mapIncidents, mapVolunteers, scoringConfig, saveSiteContent, uploadSiteMedia,
} from "../controllers/adminController.js";
import { protect, requireRole } from "../middlewares/auth.js";
import { siteUpload } from "../middlewares/upload.js";

const router = Router();
router.use(protect, requireRole("ADMIN"));
router.get("/dashboard", dashboard);
router.get("/map/incidents", mapIncidents);
router.get("/map/volunteers", mapVolunteers);
router.get("/config/scoring", scoringConfig);
router.put("/site-content", saveSiteContent);
router.post("/site-content/media", siteUpload.single("file"), uploadSiteMedia);
export default router;