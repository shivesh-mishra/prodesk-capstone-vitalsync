import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "patient", specialization: "", consultationFee: "500" });
  const [error, setError] = useState("");
const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Password must be at least 8 characters");
      setBusy(true);
    try {
      await register(
        form.name,
        form.email,
        form.password,
    form.role,
        form.role === "doctor" ? { specialization: form.specialization, consultationFee: Number(form.consultationFee) } : {}
      );
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main>
      <h1>VitalSync - Create account</h1>
      <form onSubmit={onSubmit}>
     
     
        <p><label>Name <input value={form.name} onChange={set("name")} required /></label></p>
        <p><label>Email <input type="email" value={form.email} onChange={set("email")} required /></label></p>
        <p>
          <label>
            Password (min 8 characters){" "}
            <input type="password" value={form.password} onChange={set("password")} required minLength={8} />
          </label>
        </p>
        <p>
          <label>
            I am a{" "}
            <select value={form.role} onChange={set("role")}>
          <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
          </label>
        </p>
        {form.role === "doctor" && (
          <>
            <p><label>Specialization <input value={form.specialization} onChange={set("specialization")} placeholder="e.g. Cardiology" /></label></p>
       
       
            <p><label>Consultation fee (INR) <input type="number" min="1" value={form.consultationFee} onChange={set("consultationFee")} /></label></p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
     
     
      </form>
      <p>Already registered? <Link to="/login">Log in</Link></p>
   
    </main>
  );
}
