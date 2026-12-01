import { useEffect, useState } from "react";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

export default function Availability() {
  const [slots, setSlots] = useState(null);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/slots/mine").then((d) => setSlots(d.slots)).catch((e) => setError(e.message));
  }, []);

  
  const add = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { slot } = await api("/api/slots", { method: "POST", body: { date, startTime } });
      setSlots((prev) => [...prev, slot].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    const snapshot = slots;
    setSlots((prev) => prev.filter((s) => s._id !== id));
    try {
   await api(`/api/slots/${id}`, { method: "DELETE" });
    } catch (err) {
      setSlots(snapshot);
      setError(`Could not delete slot: ${err.message}`);
    }
  };

  return (
    <Layout title="My availability (30-minute slots)">
      <form onSubmit={add}>
        <label>Date <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>{" "}
     <label>Start <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required /></label>{" "}
        <button type="submit">Add slot</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!slots ? <p>Loading...</p> : slots.length === 0 ? <p>No slots yet. Add one above.</p> : (
        <ul>
          {slots.map((s) => (
            <li key={s._id}>
              {s.date} {s.startTime}-{s.endTime} [{s.status}]{" "}
       
       
              {s.status === "available" && <button onClick={() => remove(s._id)}>Delete</button>}
            </li>
          ))}
     </ul>
      )}
    </Layout>
  );
}
