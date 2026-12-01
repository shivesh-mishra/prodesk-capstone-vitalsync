import { Router } from "express";
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";

import { authenticate, authorize } from "../middleware/auth.js";
import { getStripe } from "../stripe.js";
import { asyncRoute } from "../lib.js";

 const router = Router();
router.use(authenticate);

const stripeFor = (req) => req.app.locals.stripe || getStripe();
const frontendUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");

router.post(
  "/checkout",
  authorize("patient"),
  asyncRoute(async (req, res) => {
    const { appointmentId } = req.body || {};
    if (!mongoose.isValidObjectId(appointmentId)) return res.status(400).json({ message: "Valid appointmentId is required" });

   const appt = await Appointment.findOne({ _id: appointmentId, isDeleted: false }).populate("doctorId", "name consultationFee");
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
    if (String(appt.patientId) !== req.user.id) return res.status(403).json({ message: "You do not own this appointment" });
    if (appt.status === "cancelled") return res.status(409).json({ message: "Cancelled appointments cannot be paid" });
    if (appt.paymentStatus === "paid") return res.status(409).json({ message: "Already paid" });

    const fee = appt.doctorId.consultationFee || 500;
    const session = await stripeFor(req).checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
        quantity: 1,
          price_data: {
            currency: process.env.STRIPE_CURRENCY || "inr",
            unit_amount: Math.round(fee * 100),
              product_data: { name: `Consultation with Dr. ${appt.doctorId.name}` },
          },
        },
      ],
      success_url: `${frontendUrl()}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl()}/payment/cancel`,
 client_reference_id: String(appt._id),
      metadata: { appointmentId: String(appt._id), userId: req.user.id },
    });
    res.json({ url: session.url });
  })
);

router.get(
  "/verify",
  asyncRoute(async (req, res) => {
    const { session_id } = req.query;
    if (!session_id || typeof session_id !== "string") return res.status(400).json({ message: "session_id is required" });

    const session = await stripeFor(req).checkout.sessions.retrieve(session_id);
      if (session.metadata?.userId !== req.user.id) return res.status(403).json({ message: "This payment is not yours" });
    if (session.payment_status !== "paid") return res.json({ paid: false });

    await Appointment.updateOne(
      { _id: session.metadata.appointmentId, patientId: req.user.id },
  { paymentStatus: "paid", stripeSessionId: session.id }
    );
    res.json({ paid: true, appointmentId: session.metadata.appointmentId, amount: session.amount_total, currency: session.currency });
  })
);

export default router;
