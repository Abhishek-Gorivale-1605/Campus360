import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const INITIAL_FORM = {
  name: "",
  rollNo: "",
  email: "",
  department: "",
  semester: "",
  phone: "",
  password: "",
};

function Register() {
  const { registerStudent, isAuthenticated } = useAuth();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validate() {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Enter your full name.";
    }
    if (!formData.rollNo.trim()) {
      nextErrors.rollNo = "Enter your college roll number.";
    }
    if (!formData.email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address, such as name@campus360.edu.";
    }
    if (!formData.department.trim()) {
      nextErrors.department = "Enter your department.";
    }

    const sem = Number(formData.semester);
    if (!String(formData.semester).trim()) {
      nextErrors.semester = "Enter your semester (1–8).";
    } else if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
      nextErrors.semester = "Semester must be a whole number from 1 to 8.";
    }

    if (!formData.phone.trim()) {
      nextErrors.phone = "Enter your 10-digit phone number.";
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      nextErrors.phone = "Phone number must contain exactly 10 digits.";
    }

    if (!formData.password) {
      nextErrors.password = "Create a password (min 6 characters).";
    } else if (formData.password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setApiError("");
    setSuccessMessage("");

    try {
      const result = await registerStudent({
        name: formData.name.trim(),
        rollNo: formData.rollNo.trim(),
        email: formData.email.trim(),
        department: formData.department.trim(),
        semester: Number(formData.semester),
        phone: formData.phone.trim(),
        password: formData.password,
      });
      setFormData(INITIAL_FORM);
      setErrors({});
      setSuccessMessage(
        result?.message ||
          "Registration submitted. Please wait for admin approval before signing in."
      );
    } catch (err) {
      setApiError(
        err?.response?.data?.message ||
          err?.message ||
          "Registration failed. Please verify your details."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="login-portal" aria-labelledby="register-heading">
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
                Student Portal Registration
              </div>
            </div>
          </div>

          <p className="login-aside-copy">
            Create your student account to track subject-wise attendance, view
            examination timetables, print hall tickets, and download your grade
            report card.
          </p>

          <div className="login-role-pills" aria-hidden="true">
            <span className="login-role-pill tone-sky">Student Self-Signup</span>
            <span className="login-role-pill tone-teal">Instant Access</span>
          </div>
        </div>

        <ul className="login-role-list">
          <li>
            <strong>Student accounts only</strong> — Faculty and administrator
            accounts are provisioned by the Academic Office.
          </li>
          <li>
            <strong>Already enrolled?</strong> Use the same roll number and
            email on file to link your profile.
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
          <path d="M44 56 L60 48 L76 56 L60 64 Z" />
          <path d="M49 60 v9 c6 5 16 5 22 0 v-9" />
        </svg>
      </div>

      <div className="login-form-panel">
        <h1 id="register-heading">Student registration</h1>
        <p className="login-subtitle">
          Enter your academic details to create a student account.
        </p>

        {isSubmitting && (
          <div className="alert alert-info">Submitting registration...</div>
        )}
        {apiError && <div className="alert alert-error">{apiError}</div>}
        {successMessage && (
          <div className="alert alert-success">
            {successMessage} <Link to="/login">Go to sign in</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid register-grid">
            <div className="form-group">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                name="name"
                type="text"
                className={errors.name ? "input-invalid" : ""}
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Ananya Rao"
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="reg-roll">Roll number</label>
              <input
                id="reg-roll"
                name="rollNo"
                type="text"
                className={errors.rollNo ? "input-invalid" : ""}
                value={formData.rollNo}
                onChange={handleChange}
                placeholder="e.g. CS2024010"
              />
              {errors.rollNo && (
                <span className="field-error">{errors.rollNo}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">Email address</label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className={errors.email ? "input-invalid" : ""}
                value={formData.email}
                onChange={handleChange}
                placeholder="name@campus360.edu"
              />
              {errors.email && (
                <span className="field-error">{errors.email}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-phone">Phone (10 digits)</label>
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                maxLength="10"
                className={errors.phone ? "input-invalid" : ""}
                value={formData.phone}
                onChange={handleChange}
                placeholder="9876543210"
              />
              {errors.phone && (
                <span className="field-error">{errors.phone}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-dept">Department</label>
              <input
                id="reg-dept"
                name="department"
                type="text"
                className={errors.department ? "input-invalid" : ""}
                value={formData.department}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
              />
              {errors.department && (
                <span className="field-error">{errors.department}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-sem">Semester (1–8)</label>
              <input
                id="reg-sem"
                name="semester"
                type="number"
                min="1"
                max="8"
                className={errors.semester ? "input-invalid" : ""}
                value={formData.semester}
                onChange={handleChange}
                placeholder="1 to 8"
              />
              {errors.semester && (
                <span className="field-error">{errors.semester}</span>
              )}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: "0.85rem" }}>
            <label htmlFor="reg-password">Password (min 6 characters)</label>
            <input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              className={errors.password ? "input-invalid" : ""}
              value={formData.password}
              onChange={handleChange}
              placeholder="Create a password"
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
              {isSubmitting ? "Creating account..." : "Register as student"}
            </button>
          </div>
        </form>

        <p className="auth-switch-copy">
          Already have an account? <Link to="/login">Sign in</Link>
          {" · "}
          <Link to="/">Back to home</Link>
        </p>
      </div>
    </section>
  );
}

export default Register;
