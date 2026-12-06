import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import "./login.css";

// Demo accounts from the README. Delete this list (and the chips below) before a real deployment.
const DEMO_ACCOUNTS = [
  { role: "student", label: "Student", email: "aarav@campus360.edu", password: "password123" },
  { role: "faculty", label: "Faculty", email: "meera@campus360.edu", password: "password123" },
  { role: "admin", label: "Admin", email: "admin@campus360.edu", password: "admin123" },
];

function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState(""); // only changes the accent colour
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function validate() {
    const next = {};
    if (!email.trim()) {
      next.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "That doesn't look like an email. Try name@campus360.edu.";
    }
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  // Fills the form so a demo takes one click. The user still presses Sign in.
  function fillDemo(account) {
    setRole(account.role);
    setEmail(account.email);
    setPassword(account.password);
    setErrors({});
    setApiError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setApiError("");
    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setApiError(
        err?.response?.data?.message ||
          err?.message ||
          "We couldn't sign you in. Check your email and password."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="lg" data-role={role}>
      <section className="lg-stage" aria-label="About Campus360">
        <span className="lg-orb lg-orb-a" aria-hidden="true" />
        <span className="lg-orb lg-orb-b" aria-hidden="true" />
        <div className="lg-stage-inner">
          <Link to="/" className="lg-logo">
            <i aria-hidden="true">C3</i>Campus360
          </Link>
          <h2>Pick up where your semester left off.</h2>
          <p>
            Attendance, exam dates, marks and notices, all on one pass.
          </p>

          <div className="lg-demo">
            <span id="demo-label">Try a demo account</span>
            <div role="group" aria-labelledby="demo-label">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.role}
                  type="button"
                  className={`lg-chip lg-chip-${a.role}`}
                  aria-pressed={role === a.role}
                  onClick={() => fillDemo(a)}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <small>Fills the form for you. You still press Sign in.</small>
          </div>
        </div>
      </section>

      <section className="lg-panel" aria-labelledby="login-heading">
        <div className="lg-panel-top">
          <Link to="/" className="lg-back">← Back to home</Link>
          <ThemeToggle />
        </div>
        <div className="lg-form-wrap">
          <h1 id="login-heading">Sign in</h1>
          <p className="lg-sub">Use the email and password for your Campus360 account.</p>

          {apiError && (
            <div className="alert alert-error" role="alert">{apiError}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="lg-field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={errors.email ? "input-invalid" : ""}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                }}
                placeholder="name@campus360.edu"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="lg-field">
              <label htmlFor="login-password">Password</label>
              <div className="lg-pw">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className={errors.password ? "input-invalid" : ""}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: "" }));
                  }}
                  placeholder="Your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button type="submit" className="lg-submit" disabled={isSubmitting}>
              {isSubmitting ? "Signing you in..." : "Sign in"}
            </button>
          </form>

          <p className="lg-switch">
            New here? <Link to="/register">Create a student account</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default Login;
