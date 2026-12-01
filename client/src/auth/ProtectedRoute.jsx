import { Navigate, useLocation } from "react-router-dom";
 import { useAuth } from "./AuthContext.jsx";
import { isTokenExpired, TOKEN_KEY } from "../api.js";

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p>Checking session...</p>;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!user || isTokenExpired(token)) {
    
    localStorage.removeItem(TOKEN_KEY);
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
 return children;
}
