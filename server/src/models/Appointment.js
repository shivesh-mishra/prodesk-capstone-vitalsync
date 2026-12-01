import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: "Slot", required: true },
    reason: { type: String, trim: true, maxlength: 300, default: "" },
    status: { type: String, enum: ["pending", "confirmed", "completed", "cancelled"], default: "pending" },
    cancelReason: { type: String, trim: true, maxlength: 300 },
    paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    stripeSessionId: { type: String },
    isDeleted: { type: Boolean, default: false }, // soft delete
  },
  { timestamps: true }
);

export default mongoose.model("Appointment", appointmentSchema);
