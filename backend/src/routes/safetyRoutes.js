import { Router } from "express";
import { getGuide, publicStations } from "../controllers/safetyController.js";

const router = Router();
router.get("/:key", getGuide);
router.get("/:key/stations", publicStations);
export default router;