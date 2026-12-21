import { Router } from "express";
import { getGuide, publicStations, publicStats } from "../controllers/safetyController.js";

const router = Router();
router.get("/:key", getGuide);
router.get("/:key/stations", publicStations);
router.get("/:key/stats", publicStats);
export default router;