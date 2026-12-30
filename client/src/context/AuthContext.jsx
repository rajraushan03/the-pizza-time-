import { createContext, useContext, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const token = localStorage.getItem("tpt_token");
    const rawUser = localStorage.getItem("tpt_user");
    if (!token || !rawUser) return null;
    return JSON.parse(rawUser);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);

  const persistSession = (data) => {
    const nextUser = data?.user ?? null;
    if (data?.token) {
      localStorage.setItem("tpt_token", data.token);
    } else {
      localStorage.removeItem("tpt_token");
    }

    if (nextUser) {
      localStorage.setItem("tpt_user", JSON.stringify(nextUser));
    } else {
      localStorage.removeItem("tpt_user");
    }

    setUser(nextUser);
    return nextUser;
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