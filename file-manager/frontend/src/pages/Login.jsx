import { useState } from "react";
import { Terminal, Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from "lucide-react";

const API_URL = import.meta.env?.VITE_API_URL || "http://localhost:5000";
const ACCENT = "#34d399";
const ACCENT_DIM = "rgba(52, 211, 153, 0.12)";
const ACCENT_BORDER = "rgba(52, 211, 153, 0.25)";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const body = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || (isRegister ? "Registration failed" : "Invalid credentials"));
      }

      // Expected shape: { token, user: { id, name, email, ... } }
      if (data.token) {
        localStorage.setItem("token", data.token);
      }
      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      // Redirect to the file manager
      window.location.href = "/";
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0f12] text-[#e2e8f0] flex flex-col">
      {/* Subtle top bar */}
      <div className="border-b border-[#1e2530] bg-[#11151b] px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: ACCENT_DIM }}
          >
            <Terminal size={16} style={{ color: ACCENT }} />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">
            File Manager
          </span>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px]">
          {/* Header */}
          <div className="mb-8 text-center">
            <div
              className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{ backgroundColor: ACCENT_DIM, border: `1px solid ${ACCENT_BORDER}` }}
            >
              <Terminal size={26} style={{ color: ACCENT }} strokeWidth={1.75} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {isRegister ? "Create an account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-[#64748b]">
              {isRegister
                ? "Sign up to start managing your files"
                : "Sign in to access your files"}
            </p>
          </div>

          {/* Card */}
          <div className="rounded-2xl border border-[#1e2530] bg-[#161b22] p-6 shadow-xl shadow-black/30">
            {error && (
              <div className="mb-5 rounded-xl border border-[#7f1d1d]/40 bg-[#1c1214] px-4 py-3 text-sm text-[#fca5a5]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#94a3b8]">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    required={isRegister}
                    autoComplete="name"
                    className="w-full rounded-xl border border-[#1e2530] bg-[#0c0f12] px-3.5 py-2.5 text-sm text-[#e2e8f0] outline-none placeholder:text-[#64748b] transition focus:border-[#34d399]/40 focus:ring-2 focus:ring-[#34d399]/15"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#94a3b8]">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    className="w-full rounded-xl border border-[#1e2530] bg-[#0c0f12] py-2.5 pl-10 pr-3.5 text-sm text-[#e2e8f0] outline-none placeholder:text-[#64748b] transition focus:border-[#34d399]/40 focus:ring-2 focus:ring-[#34d399]/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#94a3b8]">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    minLength={6}
                    className="w-full rounded-xl border border-[#1e2530] bg-[#0c0f12] py-2.5 pl-10 pr-11 text-sm text-[#e2e8f0] outline-none placeholder:text-[#64748b] transition focus:border-[#34d399]/40 focus:ring-2 focus:ring-[#34d399]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748b] transition hover:text-[#e2e8f0]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {!isRegister && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="text-xs font-medium transition hover:underline"
                    style={{ color: ACCENT }}
                    onClick={() => {
                      // Optional: wire up forgot-password later
                      setError("Password reset is not available yet.");
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-[#0c0f12] transition hover:brightness-110 disabled:opacity-50"
                style={{ backgroundColor: ACCENT }}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {isRegister ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  <>
                    {isRegister ? "Create account" : "Sign in"}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Toggle */}
            <div className="mt-6 border-t border-[#1e2530] pt-5 text-center">
              <p className="text-sm text-[#64748b]">
                {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister((v) => !v);
                    setError("");
                  }}
                  className="font-medium transition hover:underline"
                  style={{ color: ACCENT }}
                >
                  {isRegister ? "Sign in" : "Sign up"}
                </button>
              </p>
            </div>
          </div>

          {/* Footer note */}
          <p className="mt-8 text-center text-xs text-[#3f4b5a]">
            Secure file storage · Protected by authentication
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;