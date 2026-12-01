
import "dotenv/config";
import mongoose from "mongoose";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret";
process.env.CLIENT_URL = "http://localhost:5173";
delete process.env.STRIPE_SECRET_KEY;

 const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
if (!uri) { console.log("SKIP crud.test: set TEST_MONGODB_URI or MONGODB_URI"); process.exit(0); }

await mongoose.connect(uri, { dbName: "vitalsync_test" });
await mongoose.connection.dropDatabase();
const { default: app } = await import("./src/app.js");
const { default: User } = await import("./src/models/User.js");
const { default: Slot } = await import("./src/models/Slot.js");
const { default: Appointment } = await import("./src/models/Appointment.js");
await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));

const server = app.listen(0);
const base = `http://localhost:${server.address().port}`;
const call = async (method, path, token, body) => {
  const r = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return [r.status, await r.json().catch(() => ({}))];
};
let pass = 0, fail = 0;
const check = (name, ok) => { ok ? pass++ : fail++; console.log(ok ? "PASS" : "FAIL", name); };
const reg = async (name, role, extra = {}) => {
  const [s, b] = await call("POST", "/api/auth/register", null, { name, email: `${name}@t.com`, password: "password123", role, ...extra });
  return { token: b.token, id: b.user?.id, status: s };
};

const A = await reg("alice", "patient");
const B = await reg("bob", "patient");
    const D = await reg("drdee", "doctor", { specialization: "Cardiology", consultationFee: 600 });
const D2 = await reg("drtwo", "doctor");
check("register patient/doctor -> 201", [A, B, D, D2].every((u) => u.status === 201 && u.token));
const dbUser = await User.findOne({ email: "alice@t.com" }).select("+password");
check("password stored as bcrypt hash", dbUser.password.startsWith("$2") && dbUser.password !== "password123");
check("login ok", (await call("POST", "/api/auth/login", null, { email: "alice@t.com", password: "password123" }))[0] === 200);
check("wrong password -> 401", (await call("POST", "/api/auth/login", null, { email: "alice@t.com", password: "nope-nope" }))[0] === 401);
check("duplicate email -> 409", (await reg("alice", "patient")).status === 409);

const mkSlot = (tok, t, date = "2030-01-15") => call("POST", "/api/slots", tok, { date, startTime: t });
const [, s1] = await mkSlot(D.token, "09:00");
const [, s2] = await mkSlot(D.token, "09:30");
const [, s3] = await mkSlot(D.token, "10:00");
const [, o1] = await mkSlot(D2.token, "09:00");
check("doctor creates slot, endTime computed", s1.slot?.endTime === "09:30");
check("duplicate slot -> 409", (await mkSlot(D.token, "09:00"))[0] === 409);
  check("patient cannot create slot -> 403", (await mkSlot(A.token, "11:00"))[0] === 403);
const [, docs] = await call("GET", "/api/doctors", A.token);
check("doctor directory lists fee", docs.doctors.find((d) => d.name === "drdee")?.consultationFee === 600);
check("available slots listed", (await call("GET", `/api/slots?doctorId=${D.id}`, A.token))[1].slots.length === 3);
check("slots without doctorId -> 400", (await call("GET", "/api/slots", A.token))[0] === 400);

const [c1, a1] = await call("POST", "/api/appointments", A.token, { slotId: s1.slot._id, reason: "chest pain" });
const apptId = a1.appointment?._id;
check("patient books slot -> 201", c1 === 201 && a1.appointment.status === "pending");
check("slot is now booked", (await Slot.findById(s1.slot._id)).status === "booked");
check("double booking prevented -> 409", (await call("POST", "/api/appointments", B.token, { slotId: s1.slot._id }))[0] === 409);
check("doctor cannot book -> 403", (await call("POST", "/api/appointments", D.token, { slotId: s2.slot._id }))[0] === 403);
check("bad slotId -> 400", (await call("POST", "/api/appointments", A.token, { slotId: "undefined" }))[0] === 400);

check("patient A sees 1", (await call("GET", "/api/appointments", A.token))[1].appointments.length === 1);
  check("patient B sees 0", (await call("GET", "/api/appointments", B.token))[1].appointments.length === 0);
check("doctor D sees 1", (await call("GET", "/api/appointments", D.token))[1].appointments.length === 1);
check("owner reads own -> 200", (await call("GET", `/api/appointments/${apptId}`, A.token))[0] === 200);
check("assigned doctor reads -> 200", (await call("GET", `/api/appointments/${apptId}`, D.token))[0] === 200);
check("OTHER patient GET -> 403", (await call("GET", `/api/appointments/${apptId}`, B.token))[0] === 403);
check("OTHER doctor GET -> 403", (await call("GET", `/api/appointments/${apptId}`, D2.token))[0] === 403);
check("OTHER patient PUT -> 403", (await call("PUT", `/api/appointments/${apptId}`, B.token, { reason: "x", slotId: s2.slot._id }))[0] === 403);
check("OTHER patient DELETE -> 403", (await call("DELETE", `/api/appointments/${apptId}`, B.token))[0] === 403);
check("OTHER patient PATCH status -> 403", (await call("PATCH", `/api/appointments/${apptId}/status`, B.token, { status: "cancelled" }))[0] === 403);
check("assigned doctor cannot PUT -> 403", (await call("PUT", `/api/appointments/${apptId}`, D.token, { reason: "x", slotId: s2.slot._id }))[0] === 403);
check("assigned doctor cannot DELETE -> 403", (await call("DELETE", `/api/appointments/${apptId}`, D.token))[0] === 403);
check("/appointments/undefined -> 400 (no CastError)", (await call("GET", "/api/appointments/undefined", A.token))[0] === 400);
check("unknown id -> 404", (await call("GET", `/api/appointments/${new mongoose.Types.ObjectId()}`, A.token))[0] === 404);

check("PUT without slotId -> 400", (await call("PUT", `/api/appointments/${apptId}`, A.token, { reason: "x" }))[0] === 400);
const [p1, u1] = await call("PUT", `/api/appointments/${apptId}`, A.token, { reason: "updated reason", slotId: s1.slot._id });
check("PUT reason only -> 200", p1 === 200 && u1.appointment.reason === "updated reason");
check("PUT to another doctor's slot -> 409", (await call("PUT", `/api/appointments/${apptId}`, A.token, { reason: "x", slotId: o1.slot._id }))[0] === 409);
const [p2, u2] = await call("PUT", `/api/appointments/${apptId}`, A.token, { reason: "moved", slotId: s2.slot._id });
  check("PUT reschedule -> 200", p2 === 200 && u2.appointment.slotId.startTime === "09:30");
check("old slot freed, new slot booked",
  (await Slot.findById(s1.slot._id)).status === "available" && (await Slot.findById(s2.slot._id)).status === "booked");

check("patient cannot mark completed -> 409", (await call("PATCH", `/api/appointments/${apptId}/status`, A.token, { status: "completed" }))[0] === 409);
check("cannot complete before confirm -> 409", (await call("PATCH", `/api/appointments/${apptId}/status`, D.token, { status: "completed" }))[0] === 409);
check("doctor confirms -> 200", (await call("PATCH", `/api/appointments/${apptId}/status`, D.token, { status: "confirmed" }))[0] === 200);

const rec = { appointmentId: apptId, type: "visit", title: "Cardiology visit", description: "ECG normal" };
check("patient cannot create record -> 403", (await call("POST", "/api/records", A.token, rec))[0] === 403);
check("other doctor cannot create record -> 403", (await call("POST", "/api/records", D2.token, rec))[0] === 403);
const [rc, r1] = await call("POST", "/api/records", D.token, rec);
check("assigned doctor creates record -> 201", rc === 201);
check("patient sees own record", (await call("GET", "/api/records", A.token))[1].records.length === 1);
check("other patient sees none", (await call("GET", "/api/records", B.token))[1].records.length === 0);
check("other patient GET record -> 403", (await call("GET", `/api/records/${r1.record._id}`, B.token))[0] === 403);
check("owner GET record -> 200", (await call("GET", `/api/records/${r1.record._id}`, A.token))[0] === 200);

const rx = { appointmentId: apptId, medications: [{ name: "Aspirin", dosage: "75mg", frequency: "1/day", durationDays: 30 }], instructions: "After food" };
check("empty medications -> 400", (await call("POST", "/api/prescriptions", D.token, { appointmentId: apptId, medications: [] }))[0] === 400);
check("patient cannot issue Rx -> 403", (await call("POST", "/api/prescriptions", A.token, rx))[0] === 403);
const [rxs, rx1] = await call("POST", "/api/prescriptions", D.token, rx);
check("doctor issues Rx -> 201", rxs === 201 && rx1.prescription.status === "active");
check("patient views Rx", (await call("GET", "/api/prescriptions", A.token))[1].prescriptions.length === 1);
check("other patient GET Rx -> 403", (await call("GET", `/api/prescriptions/${rx1.prescription._id}`, B.token))[0] === 403);
 check("patient cannot change Rx state -> 403", (await call("PATCH", `/api/prescriptions/${rx1.prescription._id}/status`, A.token, { status: "completed" }))[0] === 403);
check("doctor changes Rx state -> 200", (await call("PATCH", `/api/prescriptions/${rx1.prescription._id}/status`, D.token, { status: "completed" }))[0] === 200);

check("no Stripe key -> 503", (await call("POST", "/api/payments/checkout", A.token, { appointmentId: apptId }))[0] === 503);
let captured;
const sessions = {};
app.locals.stripe = {
  checkout: {
    sessions: {
      create: async (args) => { captured = args; sessions["cs_paid"] = { id: "cs_paid", payment_status: "paid", metadata: args.metadata, amount_total: 60000, currency: "inr" }; return { url: "https://checkout.stripe.com/c/pay/cs_paid" }; },
      retrieve: async (id) => sessions[id] || { id, payment_status: "unpaid", metadata: { userId: A.id, appointmentId: apptId } },
    },
  },
};
const [ck, ckb] = await call("POST", "/api/payments/checkout", A.token, { appointmentId: apptId, amount: 1 });
check("checkout returns Stripe url", ck === 200 && ckb.url.startsWith("https://checkout.stripe.com"));
check("amount comes from DB fee (600 INR = 60000), not client", captured.line_items[0].price_data.unit_amount === 60000);
check("success_url has session id placeholder", captured.success_url === "http://localhost:5173/payment/success?session_id={CHECKOUT_SESSION_ID}");
check("other patient cannot pay -> 403", (await call("POST", "/api/payments/checkout", B.token, { appointmentId: apptId }))[0] === 403);
check("verify before payment -> paid:false", (await call("GET", "/api/payments/verify?session_id=cs_unpaid", A.token))[1].paid === false);
check("other patient cannot verify my session -> 403", (await call("GET", "/api/payments/verify?session_id=cs_paid", B.token))[0] === 403);
const [vf, vfb] = await call("GET", "/api/payments/verify?session_id=cs_paid", A.token);
check("verify paid -> paid:true", vf === 200 && vfb.paid === true);
 check("appointment marked paid in DB", (await Appointment.findById(apptId)).paymentStatus === "paid");
check("already paid -> 409", (await call("POST", "/api/payments/checkout", A.token, { appointmentId: apptId }))[0] === 409);

check("doctor completes -> 200", (await call("PATCH", `/api/appointments/${apptId}/status`, D.token, { status: "completed" }))[0] === 200);
check("completed cannot be edited -> 409", (await call("PUT", `/api/appointments/${apptId}`, A.token, { reason: "x", slotId: s2.slot._id }))[0] === 409);
const [d1] = await call("DELETE", `/api/appointments/${apptId}`, A.token);
check("owner DELETE -> 200", d1 === 200);
check("deleted is soft (still in DB)", (await Appointment.findById(apptId)).isDeleted === true);
check("deleted hidden from list", (await call("GET", "/api/appointments", A.token))[1].appointments.length === 0);
check("deleted -> 404", (await call("GET", `/api/appointments/${apptId}`, A.token))[0] === 404);

const [, a3] = await call("POST", "/api/appointments", A.token, { slotId: s3.slot._id });
await call("DELETE", `/api/appointments/${a3.appointment._id}`, A.token);
check("DELETE frees the slot", (await Slot.findById(s3.slot._id)).status === "available");
// doctor slot rules
check("other doctor cannot delete slot -> 403", (await call("DELETE", `/api/slots/${s3.slot._id}`, D2.token))[0] === 403);
check("booked slot cannot be deleted -> 409", (await call("DELETE", `/api/slots/${s2.slot._id}`, D.token))[0] === 409);
check("owner deletes free slot -> 200", (await call("DELETE", `/api/slots/${s3.slot._id}`, D.token))[0] === 200);

console.log(`\n${pass}/${pass + fail} passed`);
await mongoose.connection.dropDatabase();
 server.close(); await mongoose.disconnect();
process.exit(fail ? 1 : 0);
