import { Routes, Route, Navigate, Link } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Book from "./pages/Book.jsx";
import Appointments from "./pages/Appointments.jsx";
import Availability from "./pages/Availability.jsx";
import Timeline from "./pages/Timeline.jsx";
import Prescriptions from "./pages/Prescriptions.jsx";
import PaymentSuccess from "./pages/PaymentSuccess.jsx";

const guard = (el, roles) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
   <Route path="/dashboard" element={guard(<Dashboard />)} />
      <Route path="/book" element={guard(<Book />, ["patient"])} />
      <Route path="/appointments" element={guard(<Appointments />)} />
      <Route path="/availability" element={guard(<Availability />, ["doctor"])} />
      <Route path="/timeline" element={guard(<Timeline />)} />
    
      <Route path="/prescriptions" element={guard(<Prescriptions />)} />
      <Route path="/payment/success" element={guard(<PaymentSuccess />, ["patient"])} />
      <Route
        path="/payment/cancel"
        element={guard(<main><h1>Payment cancelled</h1><p>No money was charged.</p><Link to="/appointments">Back to appointments</Link></main>)}
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
