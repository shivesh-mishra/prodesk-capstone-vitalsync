import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
const ROLES = ["patient", "doctor"];

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  ...(u.role === "doctor" && { specialization: u.specialization, consultationFee: u.consultationFee }),
});

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, role = "patient", specialization, consultationFee } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: "Role must be patient or doctor" });
    }
    if (await User.findOne({ email: String(email).toLowerCase() })) {
      return res.status(409).json({ message: "Email is already registered" });
    }
    const doc = { name, email, password, role };
    if (role === "doctor") {
      doc.specialization = specialization || "General";
      if (consultationFee) doc.consultationFee = Number(consultationFee);
    }
   
    const user = await User.create(doc);
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
     
      return res.status(400).json({ message: "Email and password are required" });
    }
    const user = await User.findOne({ email: String(email).toLowerCase() }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});


router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: "User no longer exists", code: "INVALID_TOKEN" });
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}
);

export default router;
