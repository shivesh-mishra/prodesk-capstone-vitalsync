import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

const LINKS = {
  patient: [["/dashboard", "Dashboard"], ["/book", "Book"], ["/appointments", "My Appointments"], ["/timeline", "Timeline"], ["/prescriptions", "Prescriptions"]],
  doctor: [["/dashboard", "Dashboard"], ["/availability", "Availability"], ["/appointments", "Appointments"], ["/timeline", "Records"], ["/prescriptions", "Prescriptions"]],
};

export default function Layout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const onLogout = () => {
    logout();

    navigate("/login", { replace: true });
  };
  return (
    <>
      <header>
        <strong>VitalSync</strong>{" "}
        <nav style={{ display: "inline" }}>
          {LINKS[user.role].map(([to, label]) => (
                   <span key={to}> | <NavLink to={to}>{label}</NavLink></span>
          ) 
            )}

        </nav>{" "}
        | {user.name} ({user.role}) <button onClick={onLogout}>Log out</button>
        <hr />
      </header>
      <main>
        <h1>{title}</h1>
       {children}
      </main>
    </>
  );
}
