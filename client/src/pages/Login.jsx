import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [authStatus, setAuthStatus] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function validate() {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = "Enter your institutional email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email =
        "Enter a valid email address, such as name@campus360.edu.";
    }
    if (!password) {
      nextErrors.password = "Enter your password.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setApiError("");
    setAuthStatus("");

    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Sign-in failed. Check your email and password.";
      const lower = msg.toLowerCase();
      if (lower.includes("pending")) {
        setAuthStatus("pending");
      } else if (lower.includes("rejected")) {
        setAuthStatus("rejected");
      }
      setApiError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="login-portal" aria-labelledby="login-heading">
      <div className="login-aside">
        <div>
          <div className="login-crest-row">
            <div className="brand-crest" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
            <div>
              <div className="login-brand">Campus360</div>
              <div className="login-office-label">
                Academic &amp; Examination Office
              </div>
            </div>
          </div>

          <p className="login-aside-copy">
            Centralized portal for student enrollment, subject allocation,
            daily attendance registers, examination schedules, and academic
            transcripts.
          </p>

          <div className="login-role-pills" aria-hidden="true">
            <span className="login-role-pill tone-sky">Student Portal</span>
            <span className="login-role-pill tone-teal">Faculty Desk</span>
            <span className="login-role-pill tone-amber">Admin Office</span>
          </div>
        </div>

        <ul className="login-role-list">
          <li>
            <strong>Students</strong> — View attendance registers, exam
            timetables, hall tickets, and report cards.
          </li>
          <li>
            <strong>Faculty</strong> — Record class attendance, enter exam
            marks, and post announcements.
          </li>
          <li>
            <strong>Administrators</strong> — Manage academic records,
            departments, examinations, and user accounts.
          </li>
        </ul>

        <svg
          className="login-seal-watermark"
          width="190"
          height="190"
          viewBox="0 0 120 120"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="60" cy="60" r="54" />
          <circle cx="60" cy="60" r="46" strokeDasharray="3 3" />
          <circle cx="60" cy="60" r="28" />
          <path d="M60 20 L65 32 L55 32 Z" />
          <path d="M60 100 L65 88 L55 88 Z" />
          <path d="M20 60 L32 65 L32 55 Z" />
          <path d="M100 60 L88 65 L88 55 Z" />
          <path d="M44 56 L60 48 L76 56 L60 64 Z" />
          <path d="M49 60 v9 c6 5 16 5 22 0 v-9" />
        </svg>
      </div>

      <div className="login-form-panel">
        <h1 id="login-heading">Sign in</h1>
        <p className="login-subtitle">
          Use your institutional Campus360 email and password.
        </p>

        {isSubmitting && <div className="alert alert-info">Signing in...</div>}
        {apiError && (
          <div
            className={
              authStatus === "pending"
                ? "alert alert-warning"
                : "alert alert-error"
            }
            role="alert"
          >
            {authStatus === "pending" && <strong>Pending approval: </strong>}
            {authStatus === "rejected" && <strong>Access denied: </strong>}
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className={errors.email ? "input-invalid" : ""}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
              }}
              placeholder="name@campus360.edu"
            />
            {errors.email && (
              <span className="field-error">{errors.email}</span>
            )}
          </div>

          <div className="form-group" style={{ marginTop: "0.95rem" }}>
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className={errors.password ? "input-invalid" : ""}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password)
                  setErrors((prev) => ({ ...prev, password: "" }));
              }}
              placeholder="Enter your password"
            />
            {errors.password && (
              <span className="field-error">{errors.password}</span>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", padding: "0.6rem 1rem" }}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </div>
        </form>

        <p className="auth-switch-copy">
          New student? <Link to="/register">Create a student account</Link>
          {" · "}
          <Link to="/">Back to home</Link>
        </p>
      </div>
    </section>
  );
}

export default Login;
