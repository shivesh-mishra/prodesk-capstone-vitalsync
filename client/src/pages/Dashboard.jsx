import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [appts, setAppts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/appointments").then((d) => setAppts(d.appointments)).catch((e) => setError(e.message));
  }, []);

  const count = (s) => (appts || []).filter((a) => a.status === s).length;
  const isDoctor = user.role === "doctor";

  return (
    <Layout title={`${isDoctor ? "Doctor" : "Patient"} Dashboard`}>
      <p>Welcome, {user.name} ({user.email})</p>
      {error && <p role="alert">{error}</p>}
      {appts && (
        <ul>
          <li>Pending: {count("pending")}</li>
          <li>Confirmed: {count("confirmed")}</li>
          <li>Completed: {count("completed")}</li>
        </ul>
      )}
      <p>
        {isDoctor ? <Link to="/availability">Manage availability</Link> : <Link to="/book">Book a new appointment</Link>}
      </p>
    </Layout>
  );
}
