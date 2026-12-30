import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const switchMode = (nextIsLogin) => {
    setIsLogin(nextIsLogin);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const user = isLogin
        ? await login(form.phone.trim(), form.password)
        : await signup({ ...form, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() });

      if (!user) {
        setError("Session could not be saved. Please try again.");
        return;
      }
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="bg-white w-full max-w-md rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-extrabold text-center text-[#e31837]">
          {isLogin ? "Welcome Back!" : "Create Account"}
        </h2>
        <p className="text-center text-xs text-gray-500 mb-5">
          The Pizza Time • Basopatti, Madhubani
        </p>

        <div className="flex bg-gray-100 p-1 rounded-lg mb-4">
          <button
            type="button"
            onClick={() => switchMode(true)}
            className={`flex-1 py-2 rounded-md text-sm font-semibold ${
              isLogin ? "bg-white text-[#e31837] shadow" : "text-gray-600"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode(false)}
            className={`flex-1 py-2 rounded-md text-sm font-semibold ${
              !isLogin ? "bg-white text-[#e31837] shadow" : "text-gray-600"
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <p className="bg-red-50 text-red-700 text-xs p-2.5 rounded mb-3">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {!isLogin && (
            <>
              <input
                required
                value={form.name}
                placeholder="Full Name"
                className="w-full border rounded-lg px-3 py-2.5 text-sm"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                type="email"
                value={form.email}
                placeholder="Email (optional)"
                className="w-full border rounded-lg px-3 py-2.5 text-sm"
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </>
          )}
          <input
            required
            type="tel"
            maxLength={10}
            value={form.phone}
            placeholder="10-digit Mobile Number"
            className="w-full border rounded-lg px-3 py-2.5 text-sm"
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <input
            required
            type="password"
            value={form.password}
            placeholder="Password"
            className="w-full border rounded-lg px-3 py-2.5 text-sm"
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#e31837] hover:bg-[#b9122b] disabled:opacity-60 text-white font-bold py-2.5 rounded-lg"
          >
            {submitting ? "Please wait..." : isLogin ? "Login" : "Sign Up"}
          </button>
        </form>
      </div>
    </div>
  );
}