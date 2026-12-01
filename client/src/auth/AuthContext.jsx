import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, isTokenExpired, TOKEN_KEY } from "../api.js";

const AuthContext = createContext(null);
  export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); 

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || isTokenExpired(token)) {
      localStorage.removeItem(TOKEN_KEY);
      
      setLoading(false);
      return;
    }
    api("/api/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, 
  [logout]);

  const authenticate = async (path, payload) => {
   const data = await api(path, { method: "POST", body: payload, auth: false });
      localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
  };

  const login = (email, password) => authenticate("/api/auth/login", { email, password });
  const register = (name, email, password, role, extra = {}) =>
    authenticate("/api/auth/register", { name, email, password, role, ...extra });

  return (
         <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
      </AuthContext.Provider>
  );
}
