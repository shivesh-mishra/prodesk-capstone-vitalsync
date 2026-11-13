import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
 import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api.js";

export default function Dashboard() {
  const { user, logout } = useAuth();
const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api("/api/dashboard/summary").then(setSummary).catch((e) => setError(e.message));
  }, []);
  const onLogout = () => {
    logout();
  
    navigate("/login", { replace: true });
  };

return (
    <main>
      <h1>{user.role === "doctor" ? "Doctor" : "Patient"} Dashboard</h1>
     <p>Welcome, {user.name} ({user.email})</p>
      <h2>Protected API response</h2>
      {error && <p role="alert">{error}</p>}
      <pre>{summary ? JSON.stringify(summary, null, 2) : "Loading..."}</pre>
      <button onClick={onLogout}>Log out</button>
    </main>
  
);
}
