import { Router } from "express";
import User from "../models/User.js";
 import { authenticate } from "../middleware/auth.js";
import { asyncRoute } from "../lib.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  asyncRoute(async (_req, res) => {
    const doctors = await User.find({ role: "doctor" }).select("name specialization consultationFee").sort("name");
    res.json({ doctors });
  })
);

export default router;
