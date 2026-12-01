import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

const when = (a) => `${a.slotId?.date} ${a.slotId?.startTime}-${a.slotId?.endTime}`;

export default function Appointments() {
  const { user } = useAuth();
  const isDoctor = user.role === "doctor";
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api("/api/appointments").then((d) => setItems(d.appointments)).catch((e) => setError(e.message));
  }, []);

  const replace = (appt) => setItems((prev) => prev.map((a) => (a._id === appt._id ? appt : a)));
  const fail = (e) => { setNotice(""); setError(e.message); };

  const remove = async (id) => {
    setError("");
    const snapshot = items;
    setItems((prev) => prev.filter((a) => a._id !== id));
    try {
      await api(`/api/appointments/${id}`, { method: "DELETE" });
    } catch (e) {
      setItems(snapshot);
      fail(new Error(`Delete failed, item restored: ${e.message}`));
    }
  };

  const setStatus = async (id, status) => {
    setError("");
    try {
      const { appointment } = await api(`/api/appointments/${id}/status`, { method: "PATCH", body: { status } });
      replace(appointment);
    } catch (e) {
      fail(e);
    }
  };

  const pay = async (id) => {
    setError("");
    try {
      const { url } = await api("/api/payments/checkout", { method: "POST", body: { appointmentId: id } });
      window.location.assign(url); // Stripe-hosted Checkout page
    } catch (e) {
      fail(e);
    }
  };

  return (
    <Layout title={isDoctor ? "Appointments" : "My appointments"}>
      {error && <p role="alert">{error}</p>}
      {notice && <p>{notice}</p>}
      {!items ? <p>Loading...</p> : items.length === 0 ? (
        <p>{isDoctor ? "No appointments yet." : "No appointments yet. Use Book to create one."}</p>
      ) : (
        <ul>
          {items.map((a) => (
            <Row key={a._id} a={a} isDoctor={isDoctor} onDelete={remove} onStatus={setStatus} onPay={pay}
                 onUpdated={replace} onError={fail} onNotice={setNotice} />
          ))}
        </ul>
      )}
    </Layout>
  );
}

function Row({ a, isDoctor, onDelete, onStatus, onPay, onUpdated, onError, onNotice }) {
  const [mode, setMode] = useState(null); // null | "edit" | "visit"
  const open = a.status === "pending" || a.status === "confirmed";

  return (
    <li>
      <strong>{when(a)}</strong> - {isDoctor ? `patient ${a.patientId?.name}` : `Dr. ${a.doctorId?.name} (${a.doctorId?.specialization || "General"})`}
      {" "}[{a.status}] [{a.paymentStatus}]
      {a.reason && <div>Reason: {a.reason}</div>}
      <div>
        {isDoctor ? (
          <>
            {a.status === "pending" && <button onClick={() => onStatus(a._id, "confirmed")}>Confirm</button>}
            {a.status === "confirmed" && <button onClick={() => onStatus(a._id, "completed")}>Mark completed</button>}
            {open && <button onClick={() => onStatus(a._id, "cancelled")}>Cancel</button>}
            {(a.status === "confirmed" || a.status === "completed") && (
              <button onClick={() => setMode(mode === "visit" ? null : "visit")}>Add note / prescription</button>
            )}
          </>
        ) : (
          <>
            {open && <button onClick={() => setMode(mode === "edit" ? null : "edit")}>Edit</button>}
            {a.status !== "cancelled" && a.paymentStatus === "unpaid" && (
              <button onClick={() => onPay(a._id)}>Pay INR {a.doctorId?.consultationFee}</button>
            )}
            {open && <button onClick={() => onStatus(a._id, "cancelled")}>Cancel</button>}
            <button onClick={() => onDelete(a._id)}>Delete</button>
          </>
        )}
      </div>
      {mode === "edit" && <EditForm a={a} onDone={(x) => { onUpdated(x); setMode(null); }} onError={onError} />}
      {mode === "visit" && <VisitForm a={a} onDone={(m) => { onNotice(m); setMode(null); }} onError={onError} />}
    </li>
  );
}

function EditForm({ a, onDone, onError }) {
  const [reason, setReason] = useState(a.reason || "");
  const [slotId, setSlotId] = useState(a.slotId._id);
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    api(`/api/slots?doctorId=${a.doctorId._id}`).then((d) => setSlots(d.slots)).catch(onError);
  }, [a.doctorId._id]);

  const save = async (e) => {
    e.preventDefault();
    try {
      const { appointment } = await api(`/api/appointments/${a._id}`, { method: "PUT", body: { reason, slotId } });
      onDone(appointment);
    } catch (err) {
      onError(err);
    }
  };

  return (
    <form onSubmit={save}>
      <p><label>Reason <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} /></label></p>
      <p>
        <label>
          Time{" "}
          <select value={slotId} onChange={(e) => setSlotId(e.target.value)}>
            <option value={a.slotId._id}>Keep current ({a.slotId.date} {a.slotId.startTime})</option>
            {slots.map((s) => <option key={s._id} value={s._id}>{s.date} {s.startTime}</option>)}
          </select>
        </label>
      </p>
      <button type="submit">Save changes</button>
    </form>
  );
}
function VisitForm({ a, onDone, onError }) {
  const [f, setF] = useState({ title: "", description: "", name: "", dosage: "", frequency: "", durationDays: "", instructions: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      await api("/api/records", { method: "POST", body: { appointmentId: a._id, type: "visit", title: f.title, description: f.description } });
      if (f.name.trim()) {
        await api("/api/prescriptions", {
          method: "POST",
          body: {
            appointmentId: a._id,
            instructions: f.instructions,
            medications: [{ name: f.name, dosage: f.dosage, frequency: f.frequency, ...(f.durationDays && { durationDays: Number(f.durationDays) }) }],
          },
        });
      }
      onDone(`Saved visit note${f.name.trim() ? " and prescription" : ""} for ${a.patientId?.name}.`);
    } catch (err) {
      onError(err);
    }
  };

  return (
    <form onSubmit={save}>
      <p><label>Note title <input value={f.title} onChange={set("title")} required maxLength={120} /></label></p>
      <p><label>Details <textarea value={f.description} onChange={set("description")} /></label></p>
      <p>Prescription (optional)</p>
      <p>
        <input placeholder="Medicine" value={f.name} onChange={set("name")} />{" "}
        <input placeholder="Dosage" value={f.dosage} onChange={set("dosage")} />{" "}
        <input placeholder="Frequency" value={f.frequency} onChange={set("frequency")} />{" "}
        <input placeholder="Days" type="number" min="1" max="365" value={f.durationDays} onChange={set("durationDays")} />
      </p>
      <p><input placeholder="Instructions" value={f.instructions} onChange={set("instructions")} /></p>
      <button type="submit">Save</button>
    </form>
  );
}
