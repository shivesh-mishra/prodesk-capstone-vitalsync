import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

export default function Timeline() {
  const { user } = useAuth();
  const [records, setRecords] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/records").then((d) => setRecords(d.records)).catch((e) => setError(e.message));
  }, []);

  const isDoctor = user.role === "doctor";
  return (
    <Layout title={isDoctor ? "Records I wrote" : "My medical history"}>
      {error && <p role="alert">{error}</p>}
      {!records ? <p>Loading...</p> : records.length === 0 ? (
        <p>{isDoctor ? "No records yet. Add one from an appointment." : "No records yet. They appear after your doctor adds visit notes."}</p>
      ) : (
        <ol>
          {records.map((r) => (
            <li key={r._id}>
              <strong>{new Date(r.recordedAt).toLocaleDateString()}</strong> [{r.type}] {r.title}
              {" - "}{isDoctor ? `patient ${r.patientId?.name}` : `Dr. ${r.doctorId?.name}`}
              {r.description && <div>{r.description}</div>}
            </li>
          ))}
        </ol>
      )}
    </Layout>
  );
}
