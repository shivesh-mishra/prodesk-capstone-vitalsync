import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "./AuthContext.jsx";
import { isTokenExpired, TOKEN_KEY } from "../api.js";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p>Checking session...</p>;

  const token = localStorage.getItem(TOKEN_KEY);
  if (!user || isTokenExpired(token)) {
  
    localStorage.removeItem(TOKEN_KEY);
    return <Navigate to="/login" replace state={{ from: location }} />;
  } return children;
}
