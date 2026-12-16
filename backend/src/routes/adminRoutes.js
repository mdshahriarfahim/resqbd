import { Router } from "express";
import {
  dashboard, mapIncidents, mapVolunteers, scoringConfig, saveSiteContent, uploadSiteMedia,
} from "../controllers/adminController.js";
import {
  adminGetGuide, adminSaveGuide, adminResetGuide,
  adminListStations, adminCreateStation, adminUpdateStation, adminDeleteStation,
} from "../controllers/safetyController.js";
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

// safety guides (page content per emergency category) and the stations shown on their map
router.get("/safety/:key", adminGetGuide);
router.put("/safety/:key", adminSaveGuide);
router.delete("/safety/:key", adminResetGuide);
router.get("/stations", adminListStations);
router.post("/stations", adminCreateStation);
router.put("/stations/:id", adminUpdateStation);
router.delete("/stations/:id", adminDeleteStation);
export default router;