import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

export default function Prescriptions() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const isDoctor = user.role === "doctor";

  useEffect(() => {
    api("/api/prescriptions").then((d) => setItems(d.prescriptions)).catch((e) => setError(e.message));
  }, []);

  const setStatus = async (id, status) => {
    setError("");
    try {
      const { prescription } = await api(`/api/prescriptions/${id}/status`, { method: "PATCH", body: { status } });
     
      setItems((prev) => prev.map((p) => (p._id === id ? { ...p, status: prescription.status } : p)));
    } catch (err) {
      setError(err.message);
   
    }
  };

  return (
    <Layout title={isDoctor ? "Prescriptions I issued" : "My prescriptions"}>
      {error && <p role="alert">{error}</p>}
      {!items ? <p>Loading...</p> : items.length === 0 ? <p>No prescriptions yet.</p> : (
        <ul>
       
          {items.map((p) => (
            <li key={p._id}>
              <strong>{new Date(p.issuedAt).toLocaleDateString()}</strong> [{p.status}]{" "}
              {isDoctor ? `patient ${p.patientId?.name}` : `Dr. ${p.doctorId?.name}`}
              <ul>
           {p.medications.map((m, i) => (
                  <li key={i}>{m.name} {m.dosage} {m.frequency} {m.durationDays ? `for ${m.durationDays} days` : ""}</li>
                ))}
              </ul>
              {p.instructions && <div>Instructions: {p.instructions}</div>}
              {isDoctor && (
                <label>
            State{" "}
                  <select value={p.status} onChange={(e) => setStatus(p._id, e.target.value)}>
                    <option value="active">active</option>
                   
                    <option value="completed">completed</option>
                    <option value="expired">expired</option>
                  </select>
                </label>
              )}
            </li>
      
      ))}
        </ul>
      )}
    </Layout>
  );
}
