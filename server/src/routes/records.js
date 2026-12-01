import { Router } from "express";
import mongoose from "mongoose";
import MedicalRecord from "../models/MedicalRecord.js";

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
    const { appointmentId, type, title, description } = req.body || {};
    if (!mongoose.isValidObjectId(appointmentId) || !title) {
      return res.status(400).json({ message: "appointmentId and title are required" });
    }
    const appt = await Appointment.findOne({ _id: appointmentId, isDeleted: false });
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
    if (String(appt.doctorId) !== req.user.id) return res.status(403).json({ message: "Not your appointment" });
    if (!["confirmed", "completed"].includes(appt.status)) {
      return res.status(409).json({ message: "Confirm the appointment before adding records" });
    }
    const record = await MedicalRecord.create({
    patientId: appt.patientId, doctorId: req.user.id, appointmentId, type, title, description,
    });
    res.status(201).json({ record });
  })
);

router.get(
  "/",
    asyncRoute(async (req, res) => {
    res.json({ records: await populate(MedicalRecord.find(mine(req.user)).sort("-recordedAt")) });
  })
);

router.get(
  "/:id",
  validId,
  asyncRoute(async (req, res) => {
    const record = await MedicalRecord.findById(req.params.id);
   if (!record) return res.status(404).json({ message: "Record not found" });
    const key = req.user.role === "doctor" ? "doctorId" : "patientId";
    if (String(record[key]) !== req.user.id) return res.status(403).json({ message: "You do not own this record" });
    res.json({ record });
  })
);

export default router;
