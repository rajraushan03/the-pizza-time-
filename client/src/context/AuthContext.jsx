import { createContext, useContext, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tpt_user") || "null");
    } catch {
      return null;
    }
  });

  const persistSession = (data) => {
    localStorage.setItem("tpt_token", data.token);
    localStorage.setItem("tpt_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const login = async (phone, password) => {
    const { data } = await api.post("/auth/login", { phone, password });
    return persistSession(data);
  };

  const signup = async (payload) => {
    const { data } = await api.post("/auth/signup", payload);
    return persistSession(data);
  };

  const logout = () => {
    localStorage.removeItem("tpt_token");
    localStorage.removeItem("tpt_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);