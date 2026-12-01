import { Router } from "express";
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";

import Slot from "../models/Slot.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { asyncRoute, validId } from "../lib.js";

const router = Router();
router.use(authenticate);

const populate = (q) =>
  q
   
.populate("doctorId", "name specialization consultationFee")
    .populate("patientId", "name email")
    .populate("slotId", "date startTime endTime");

const release = (slotId) => Slot.updateOne({ _id: slotId }, { status: "available" });

async function loadOwned(req, res, next) {
  const appt = await Appointment.findOne({ _id: req.params.id, isDeleted: false });
  if (!appt) return res.status(404).json({ message: "Appointment not found" });
  const isPatient = req.user.role === "patient" && String(appt.patientId) === req.user.id;
  const isDoctor = req.user.role === "doctor" && String(appt.doctorId) === req.user.id;
  if (!isPatient && !isDoctor) return res.status(403).json({ message: "You do not own this appointment" });
  req.appt = appt;
   req.isPatientOwner = isPatient;
  next();
}
const owned = [validId, asyncRoute(loadOwned)];

router.post(
  "/",
  authorize("patient"),
  asyncRoute(async (req, res) => {
    const { slotId, reason = "" } = req.body || {};
   if (!mongoose.isValidObjectId(slotId)) return res.status(400).json({ message: "Valid slotId is required" });
    const slot = await Slot.findOneAndUpdate({ _id: slotId, status: "available" }, { status: "booked" }, { new: true });
    if (!slot) return res.status(409).json({ message: "Slot is no longer available" });
    try {
      const appt = await Appointment.create({ patientId: req.user.id, doctorId: slot.doctorId, slotId: slot._id, reason });
      res.status(201).json({ appointment: await populate(Appointment.findById(appt._id)) });
    } catch (err) {
      await release(slot._id); // never leave a slot stuck as "booked"
     throw err;
    }
  })
);
router.get(
  "/",
  asyncRoute(async (req, res) => {
    const filter = { isDeleted: false, [req.user.role === "doctor" ? "doctorId" : "patientId"]: req.user.id };
   
    const appointments = await populate(Appointment.find(filter).sort("-createdAt"));
    res.json({ appointments });
  })
);

router.get(
  "/:id",
  owned,
  asyncRoute(async (req, res) => {
    res.json({ appointment: await populate(Appointment.findById(req.appt._id)) });
  })
);

router.put(
  "/:id",
  owned,
  asyncRoute(async (req, res) => {
    if (!req.isPatientOwner) return res.status(403).json({ message: "Only the patient can edit an appointment" });
    const { reason, slotId } = req.body || {};
    if (typeof reason !== "string" || !mongoose.isValidObjectId(slotId)) {
      return res.status(400).json({ message: "PUT requires both reason and slotId" });
    }



    const appt = req.appt;
    if (!["pending", "confirmed"].includes(appt.status)) {
      return res.status(409).json({ message: `A ${appt.status} appointment cannot be edited` });
    }
    if (String(appt.slotId) !== slotId) {
      const claimed = await Slot.findOneAndUpdate(
        { _id: slotId, status: "available", doctorId: appt.doctorId },
        { status: "booked" }
      );
      if (!claimed) return res.status(409).json({ message: "That slot is not available for this doctor" });
      await release(appt.slotId);
      appt.slotId = slotId;
      appt.status = "pending"; // doctor must re-confirm the new time
    }
    appt.reason = reason;
    await appt.save();
    res.json({ appointment: await populate(Appointment.findById(appt._id)) });
  })
);

const DOCTOR_FLOW = { pending: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"] };
const PATIENT_FLOW = { pending: ["cancelled"], confirmed: ["cancelled"] };

router.patch(
  "/:id/status",
  owned,
  asyncRoute(async (req, res) => {
    const { status, cancelReason } = req.body || {};
    const flow = req.isPatientOwner ? PATIENT_FLOW : DOCTOR_FLOW;
    const appt = req.appt;
    if (!flow[appt.status]?.includes(status)) {
      return res.status(409).json({ message: `Cannot change status from ${appt.status} to ${status}` });
    }
    appt.status = status;
    if (status === "cancelled") {
  
  
      appt.cancelReason = cancelReason;
      await release(appt.slotId);
    }
    await appt.save();
    res.json({ appointment: await populate(Appointment.findById(appt._id)) });
  })
);

router.delete(
  "/:id",
  owned,
  asyncRoute(async (req, res) => {
    if (!req.isPatientOwner) return res.status(403).json({ message: "Only the patient can delete an appointment" });
    const appt = req.appt;
    if (!["completed", "cancelled"].includes(appt.status)) {
      await release(appt.slotId);
      appt.status = "cancelled";
    }
   
    appt.isDeleted = true;
    await appt.save();
    res.json({ id: appt._id });
  })
);

export default router;
