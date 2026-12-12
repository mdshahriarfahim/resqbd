import { Router } from "express";
import {
  getMyProfile, setAvailability, updateLocation, listVolunteers, updateVolunteer,
} from "../controllers/volunteerController.js";
import { protect, requireRole } from "../middlewares/auth.js";

const router = Router();
router.use(protect);
router.get("/me", requireRole("VOLUNTEER"), getMyProfile);
router.patch("/me/availability", requireRole("VOLUNTEER"), setAvailability);
router.patch("/me/location", requireRole("VOLUNTEER"), updateLocation);
router.get("/", requireRole("ADMIN"), listVolunteers);
router.patch("/:userId", requireRole("ADMIN"), updateVolunteer);
export default router;