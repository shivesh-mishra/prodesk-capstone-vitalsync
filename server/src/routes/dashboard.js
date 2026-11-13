import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/summary", (req, res) => {
  res.json({
    message: `Protected data for ${req.user.role} ${req.user.id}`,
  role: req.user.role,
  
  servedAt: new Date().toISOString(),
  });
});


router.get("/doctor-only", authorize("doctor"), (req, res) => {
  res.json({ message: "Doctor-only data" });
}
);

export default router;
