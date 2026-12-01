 import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

export default function Book() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [slots, setSlots] = useState([]);
  const [slotId, setSlotId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/api/doctors").then((d) => setDoctors(d.doctors)).catch((e) => setError(e.message));
  }, []);

  const pickDoctor = async (id) => {
   setDoctorId(id);
    setSlotId("");
    setSlots([]);
    if (!id) return;
    try {

      setSlots((await api(`/api/slots?doctorId=${id}`)).slots);
    } catch (e) {
         setError(e.message);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/api/appointments", { method: "POST", body: { slotId, reason } });
      navigate("/appointments");
    } catch (err) {
      setError(err.message);
      if (doctorId) pickDoctor(doctorId);
    } finally {
      
      setBusy(false);
    }
  };

  const doctor = doctors.find((d) => d._id === doctorId);

  return (
    <Layout title="Book an appointment">
      <form onSubmit={onSubmit}>
        <p>
          <label>
            Doctor{" "}
      <select value={doctorId} onChange={(e) => pickDoctor(e.target.value)} required>
              <option value="">-- choose --</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  Dr. {d.name} - {d.specialization || "General"} - INR {d.consultationFee}
                </option>
              ))}
            </select>
          </label>
        </p>
        {doctor && slots.length === 0 && <p>No free slots for Dr. {doctor.name} right now.</p>}
        {slots.length > 0 && (
          <p>
            <label>
         Time slot{" "}
              <select value={slotId} onChange={(e) => setSlotId(e.target.value)} required>
                <option value="">-- choose --</option>
                {slots.map((s) => (
                  <option key={s._id} value={s._id}>{s.date} {s.startTime}-{s.endTime}</option>
                ))}
              </select>
            </label>
          </p>
        )}
        <p>
          <label>
       Reason <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
          </label>
        </p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy || !slotId}>{busy ? "Booking..." : "Book appointment"}</button>
      </form>
    </Layout>
  );
}
