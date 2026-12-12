import { Router } from "express";
import { listUsers, setUserStatus } from "../controllers/userController.js";
import { protect, requireRole } from "../middlewares/auth.js";

const router = Router();
router.use(protect, requireRole("ADMIN"));
router.get("/", listUsers);
router.patch("/:id/status", setUserStatus);
export default router;