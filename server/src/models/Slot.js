import mongoose from "mongoose";

const slotSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ }, // HH:mm
    endTime: { type: String, required: true },
    status: { type: String, enum: ["available", "booked"], default: "available" },
  },
  { timestamps: true }
);
slotSchema.index({ doctorId: 1, date: 1, startTime: 1 }, { unique: true });

export default mongoose.model("Slot", slotSchema);
