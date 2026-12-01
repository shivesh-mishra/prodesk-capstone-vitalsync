import { Router } from "express";
import mongoose from "mongoose";
 import Slot from "../models/Slot.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { asyncRoute, validId, addMinutes } from "../lib.js";

const router = Router();
router.use(authenticate);

router.get(
  "/",
  asyncRoute(async (req, res) => {
    const { doctorId } = req.query;
      if (!mongoose.isValidObjectId(doctorId)) return res.status(400).json({ message: "Valid doctorId is required" });
    const slots = await Slot.find({ doctorId, status: "available" }).sort("date startTime");
    res.json({ slots });
  })
);

router.get(
  "/mine",
  authorize("doctor"),
  asyncRoute(async (req, res) => {
    res.json({ slots: await Slot.find({ doctorId: req.user.id }).sort("date startTime") });
  })
);

router.post(
  "/",
  authorize("doctor"),
  asyncRoute(async (req, res) => {
    const { date, startTime } = req.body || {};
     if (!date || !startTime) return res.status(400).json({ message: "date and startTime are required" });
    try {
      const slot = await Slot.create({ doctorId: req.user.id, date, startTime, endTime: addMinutes(startTime) });
      res.status(201).json({ slot });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: "You already have this slot" });
      throw err;
    }
  })
);

router.delete(
  "/:id",
  authorize("doctor"),
  validId,
  asyncRoute(async (req, res) => {
    const slot = await Slot.findById(req.params.id);
   
    if (!slot) return res.status(404).json({ message: "Slot not found" });
    if (String(slot.doctorId) !== req.user.id) return res.status(403).json({ message: "Not your slot" });
    if (slot.status === "booked") return res.status(409).json({ message: "Slot is booked; cancel the appointment first" });
   await slot.deleteOne();
    res.json({ id: slot._id });
  })
);

export default router;
