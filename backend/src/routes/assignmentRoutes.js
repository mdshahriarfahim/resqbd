import { Router } from "express";
import {
  myAssignments, acceptAssignment, declineAssignment, updateAssignmentStatus,
} from "../controllers/assignmentController.js";
import { protect, requireRole } from "../middlewares/auth.js";

const router = Router();
router.use(protect, requireRole("VOLUNTEER"));
router.get("/my", myAssignments);
router.post("/:id/accept", acceptAssignment);
router.post("/:id/decline", declineAssignment);
router.patch("/:id/status", updateAssignmentStatus);
export default router;