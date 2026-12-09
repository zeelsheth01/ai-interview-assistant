import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";
import api from "../api/api";
import { GoogleLogin } from "@react-oauth/google";
import { APP_NAME } from "../constants/brand";
import BrandLogo from "../components/BrandLogo";

const DEMO_EMAIL = "demo@gmail.com";
const DEMO_PASSWORD = "12345";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copiedDemo, setCopiedDemo] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    if (!loginEmail || !loginPassword) {
      setError("Please provide both email and password.");
      return;
    }

    setError("");

    try {
      setLoading(true);
      const cleanEmail = loginEmail.trim();
      const isDemoCreds =
        cleanEmail.toLowerCase() === DEMO_EMAIL && loginPassword === DEMO_PASSWORD;

      let res;
      try {
        res = await api.post("/auth/login", {
          email: cleanEmail,
          password: loginPassword,
        });
      } catch (loginErr: unknown) {
        const statusCode =
          typeof loginErr === "object" && loginErr !== null && "response" in loginErr
            ? (loginErr as { response?: { status?: number } }).response?.status
            : undefined;

        // Fallback: if a backend instance hasn't seeded the demo user yet, register it via /auth/register and retry
        if (isDemoCreds && statusCode === 401) {
          try {
            await api.post("/auth/register", {
              email: DEMO_EMAIL,
              password: DEMO_PASSWORD,
            });
          } catch {
            // Ignore 409/etc. and let retry login report the exact server response
          }
          res = await api.post("/auth/login", {
            email: DEMO_EMAIL,
            password: DEMO_PASSWORD,
          });
        } else {
          throw loginErr;
        }
      }

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("loggedIn", "true");
      localStorage.setItem("userEmail", res.data.email || cleanEmail);
      if (res.data.name) {
        localStorage.setItem("userName", res.data.name);
      } else if (isDemoCreds) {
        localStorage.setItem("userName", "Demo Evaluator");
      } else {
        localStorage.removeItem("userName");
      }

      const returnTo = (location.state as { from?: string } | null)?.from;
      navigate(returnTo ?? "/dashboard");
    } catch (err: unknown) {
      console.log("LOGIN ERROR:", err);
      const errObj =
        typeof err === "object" && err !== null
          ? (err as { response?: { status?: number; data?: { detail?: string } } })
          : {};
      if (!errObj.response) {
        const apiTarget = api.defaults.baseURL || "http://localhost:8000";
        setError(`Cannot reach backend server (${apiTarget}). Make sure uvicorn is running.`);
      } else {
        const statusText = errObj.response.status ? ` (HTTP ${errObj.response.status})` : "";
        setError(
          (errObj.response.data?.detail || "Invalid email or password.") + statusText
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await performLogin(email, password);
  };

  const handleFillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
  };

  const handleDemoLogin = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await performLogin(DEMO_EMAIL, DEMO_PASSWORD);
  };

  const handleCopyDemo = () => {
    navigator.clipboard.writeText(`Email: ${DEMO_EMAIL}\nPassword: ${DEMO_PASSWORD}`);
    setCopiedDemo(true);
    setTimeout(() => setCopiedDemo(false), 1800);
  };

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    try {
      setLoading(true);
      setError("");

      const res = await api.post("/auth/google", {
        credential: credentialResponse.credential,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("loggedIn", "true");
      localStorage.setItem("userEmail", res.data.email);
      if (res.data.name) {
        localStorage.setItem("userName", res.data.name);
      }

      navigate("/dashboard");
    } catch (error) {
      console.error(error);
      setError("Google authentication failed. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased">
      <div className="max-w-md w-full mx-auto space-y-8">
        
        {/* Brand Header Lockup */}
        <div className="text-center space-y-3">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <BrandLogo size={30} />
            <span className="font-sans text-xl font-bold text-ink-primary tracking-tight">
              {APP_NAME}
            </span>
          </Link>
          <div className="pt-2">
            <span className="editorial-meta text-primary block mb-1">
              AUTHENTICATION PORTAL
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-ink-primary font-semibold tracking-tight">
              Welcome back to your preparation.
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary mt-1">
              Sign in to continue your personalized interview simulations.
            </p>
          </div>
        </div>

        {/* Swiss Auth Card */}
        <div className="card-swiss bg-surface p-8 sm:p-10 shadow-card space-y-6">
          
          {/* Error Banner */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-3.5 rounded bg-error-light border border-error/20 flex items-start gap-2.5 text-xs text-error font-medium"
              >
                <Icon icon="solar:danger-circle-bold-duotone" className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email Address */}
            <div>
              <label className="block text-xs font-sans font-semibold text-ink-secondary mb-1.5">
                Candidate Email
              </label>
              <div className="relative">
                <Icon icon="solar:letter-bold-duotone" className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                <input
                  type="email"
                  required
                  className="input-field pl-10"
                  placeholder="alex.mercer@engineering.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-sans font-semibold text-ink-secondary">
                  Password
                </label>
                <Link
                  to="/auth/forgot-password"
                  className="text-xs text-primary font-medium hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Icon icon="solar:lock-password-bold-duotone" className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <Icon icon="solar:eye-closed-bold-duotone" className="w-4 h-4" /> : <Icon icon="solar:eye-bold-duotone" className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2 text-base font-bold"
            >
              <span>{loading ? "Verifying Credentials..." : "Log In"}</span>
              {!loading && <Icon icon="solar:arrow-right-bold-duotone" className="w-4 h-4" />}
            </button>
          </form>

          {/* Recruiter / Evaluator Demo Credentials Box */}
          <div className="p-4 rounded-xl bg-primary-light/50 border border-primary-border space-y-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                <Icon icon="solar:user-rounded-bold-duotone" className="w-4 h-4" />
                <span>Demo Credentials</span>
              </div>
              <button
                type="button"
                onClick={handleCopyDemo}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-secondary hover:text-primary transition-colors"
                title="Copy demo credentials"
              >
                <Icon
                  icon={copiedDemo ? "solar:check-circle-bold-duotone" : "solar:copy-bold-duotone"}
                  className={`w-3.5 h-3.5 ${copiedDemo ? "text-success" : ""}`}
                />
                <span>{copiedDemo ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1 text-xs font-mono bg-surface p-2.5 rounded-lg border border-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Email:</span>
                <span className="text-ink-primary font-semibold select-all truncate">{DEMO_EMAIL}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Password:</span>
                <span className="text-ink-primary font-semibold select-all">{DEMO_PASSWORD}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleFillDemo}
                disabled={loading}
                className="btn-secondary flex-1 text-xs !min-h-[36px] !px-3"
              >
                Fill Credentials
              </button>
              <button
                type="button"
                onClick={() => void handleDemoLogin()}
                disabled={loading}
                className="btn-primary flex-1 text-xs !min-h-[36px] !px-3"
              >
                <span>Instant Demo Login</span>
                <Icon icon="solar:arrow-right-bold-duotone" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 h-px bg-border" />
            <span className="font-sans text-xs text-ink-muted">
              Or continue with Google
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Google Login Trigger */}
          <div>
            <button
              type="button"
              onClick={() => {
                const googleButton = document.querySelector(
                  '[role="button"]'
                ) as HTMLElement;
                googleButton?.click();
              }}
              className="w-full min-h-[46px] rounded border border-border bg-surface hover:bg-surface-subtle text-ink-primary text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-3 transition-colors shadow-subtle"
            >
              <Icon icon="logos:google-icon" className="text-lg" />
              <span>Continue with Google</span>
            </button>

            <div style={{ display: "none" }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => {
                  setError("Google sign-in attempt was rejected.");
                }}
              />
            </div>
          </div>

          {/* Registration Link */}
          <div className="pt-4 border-t border-border text-center text-xs text-ink-secondary">
            <span>New candidate? </span>
            <Link
              to="/register"
              className="font-semibold text-primary hover:underline"
            >
              Register here
            </Link>
          </div>
        </div>

        {/* Security Meta Footnote */}
        <div className="flex items-center justify-center gap-2 text-xs font-sans text-ink-muted">
          <Icon icon="solar:shield-check-bold-duotone" className="w-3.5 h-3.5 text-primary" />
          <span>AES-256 Encrypted Session &bull; Token Persistence</span>
        </div>

      </div>
    </div>
  );
}
