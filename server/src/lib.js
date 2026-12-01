import mongoose from "mongoose";

 export const validId = (req, res, next) => {
  const bad = Object.values(req.params).find((v) => !mongoose.isValidObjectId(v));
  return bad !== undefined ? res.status(400).json({ message: "Invalid id" }) : next();
};

export const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);

     export function addMinutes(hhmm, mins = 30) {
  const [h, m] = hhmm.split(":").map(Number);
 const t = (h * 60 + m + mins) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
