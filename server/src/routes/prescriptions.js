import { Router } from "express";
import mongoose from "mongoose";
 import Prescription from "../models/Prescription.js";
import Appointment from "../models/Appointment.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { asyncRoute, validId } from "../lib.js";

const router = Router();
 router.use(authenticate);

const mine = (user) => ({ [user.role === "doctor" ? "doctorId" : "patientId"]: user.id });
const populate = (q) => q.populate("doctorId", "name specialization").populate("patientId", "name");

router.post(
  "/",
  authorize("doctor"),
  asyncRoute(async (req, res) => {
    const { appointmentId, medications, instructions } = req.body || {};
   if (!mongoose.isValidObjectId(appointmentId)) return res.status(400).json({ message: "Valid appointmentId is required" });
    if (!Array.isArray(medications) || !medications.length || medications.some((m) => !m?.name)) {
      return res.status(400).json({ message: "At least one medication with a name is required" });
    }
    const appt = await Appointment.findOne({ _id: appointmentId, isDeleted: false });
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
      if (String(appt.doctorId) !== req.user.id) return res.status(403).json({ message: "Not your appointment" });
    if (!["confirmed", "completed"].includes(appt.status)) {
      return res.status(409).json({ message: "Confirm the appointment before issuing a prescription" });
    }
    const prescription = await Prescription.create({
      patientId: appt.patientId, doctorId: req.user.id, appointmentId, medications, instructions,
    });

    res.status(201).json({ prescription });
  })
);

router.get(
  "/",
  asyncRoute(async (req, res) => {
  res.json({ prescriptions: await populate(Prescription.find(mine(req.user)).sort("-issuedAt")) });
  })
);

router.get(
  "/:id",
  validId,
  asyncRoute(async (req, res) => {
    const rx = await Prescription.findById(req.params.id);
     if (!rx) return res.status(404).json({ message: "Prescription not found" });
    const key = req.user.role === "doctor" ? "doctorId" : "patientId";
    if (String(rx[key]) !== req.user.id) return res.status(403).json({ message: "You do not own this prescription" });
    res.json({ prescription: rx });
  })
);

router.patch(
  "/:id/status",
  authorize("doctor"),
  validId,
  asyncRoute(async (req, res) => {
    const { status } = req.body || {};
    if (!["active", "completed", "expired"].includes(status)) return res.status(400).json({ message: "Invalid status" });
   const rx = await Prescription.findById(req.params.id);
    
   if (!rx) return res.status(404).json({ message: "Prescription not found" });
    if (String(rx.doctorId) !== req.user.id) return res.status(403).json({ message: "You did not issue this prescription" });
    rx.status = status;
    await rx.save();
    res.json({ prescription: rx });
  })
);

export default router;
