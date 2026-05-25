import { useState, FormEvent, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "./useAdminAuth";
import { showToast } from "../components/Toast";

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, login } = useAdminAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate("/admin/dashboard");
    }
  }, [user, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast("Please enter both email and password.", "error");
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      showToast("Successfully logged in to Admin Panel");
      navigate("/admin/dashboard");
    } catch (err: any) {
      console.error("Login component error:", err);
      showToast(err?.message || "Invalid credentials. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="admin-login-page" className="min-h-screen bg-[#090705] flex items-center justify-center p-4">
      <div 
        id="login-card" 
        className="w-full max-w-md bg-[#160E08] border border-[#5A4A3A] rounded-xl p-8 shadow-2xl relative overflow-hidden"
      >
        {/* Subtle top ambient banner */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8860A] to-transparent" />

        <div className="text-center mb-8">
          <h1 className="font-cinzel text-3xl font-medium tracking-widest text-[#C8860A] mb-2 uppercase">
            Pyramid Villa
          </h1>
          <p className="font-cormorant italic text-lg text-[#A89880]">
            by AuraStays
          </p>
          <div className="h-[1px] w-20 bg-[#5A4A3A] mx-auto my-4" />
          <h2 className="font-sans text-xs uppercase tracking-widest text-[#A89880] font-semibold">
            Admin Portal Secure Access
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#A89880] font-medium mb-2 font-sans">
              Email Address / Username
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@pyramidvilla.com"
              required
              className="w-full bg-[#090705] text-[#F0E8D8] text-sm rounded-lg border border-[#5A4A3A] px-4 py-3 placeholder-[#5A4A3A] focus:border-[#C8860A] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#A89880] font-medium mb-2 font-sans">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full bg-[#090705] text-[#F0E8D8] text-sm rounded-lg border border-[#5A4A3A] px-4 py-3 placeholder-[#5A4A3A] focus:border-[#C8860A] focus:outline-none transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#7A1C1C] hover:bg-[#A82828] text-[#F0E8D8] py-3 rounded-lg font-sans text-xs uppercase tracking-widest font-semibold transition-all shadow-md active:translate-y-[1px] disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Login"}
          </button>
        </form>

        <p className="text-center text-[11px] text-[#5A4A3A] font-sans mt-8 uppercase tracking-widest">
          Authorized Admin Use Only
        </p>
      </div>
    </div>
  );
}
export default AdminLogin;
