import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import doctorRoutes from "./routes/doctors.js";
import slotRoutes from "./routes/slots.js";
import appointmentRoutes from "./routes/appointments.js";
import recordRoutes from "./routes/records.js";
import prescriptionRoutes from "./routes/prescriptions.js";
import paymentRoutes from "./routes/payments.js";

const app = express();
app.set("trust proxy", 1); 

const allowed = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim());
app.use(helmet());
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowed.includes(origin)) return cb(null, true);
      cb(new Error(`CORS blocked: ${origin}`));
    },
  })
);
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false });
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/payments", paymentRoutes);

app.use("/api", (_req, res) => res.status(404).json({ message: "Route not found" }));


app.use((err, _req, res, _next) => {
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  }
  if (err.code === 11000) return res.status(409).json({ message: "Email is already registered" });
  if (String(err.message).startsWith("CORS blocked")) return res.status(403).json({ message: err.message });
  if (err.type?.startsWith?.("Stripe")) {
    console.error("Stripe error:", err.message);
    return res.status(502).json({ message: `Payment provider error: ${err.message}` });
  }
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server" });
});

export default app;
