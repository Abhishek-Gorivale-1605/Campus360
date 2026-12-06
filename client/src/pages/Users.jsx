import { useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  role: "student",
  profile: "",
};

function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadUsersAndStudents() {
      setIsLoading(true);
      setError("");
      try {
        const [usersRes, studentsRes, facultyRes] = await Promise.all([
          api.get("/auth/users"),
          api.get("/students"),
          api.get("/faculty"),
        ]);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
        setStudents(Array.isArray(studentsRes.data) ? studentsRes.data : []);
        setFacultyList(Array.isArray(facultyRes.data) ? facultyRes.data : []);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load user accounts."));
      } finally {
        setIsLoading(false);
      }
    }

    loadUsersAndStudents();
  }, []);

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
      nextErrors.name = "Enter the account holder's full name.";
    }
    if (!formData.email.trim()) {
      nextErrors.email = "Enter an institutional email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email =
        "Enter a valid email address, such as name@campus360.edu.";
    }
    if (!formData.password) {
      nextErrors.password = "Enter an initial password.";
    } else if (formData.password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }
    if (formData.role === "student" && !formData.profile) {
      nextErrors.profile = "Link a student record for student accounts.";
    }
    if (formData.role === "faculty" && !formData.profile) {
      nextErrors.profile = "Link a faculty record for faculty accounts.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        profile: formData.role === "admin" ? null : formData.profile,
      };
      const res = await api.post("/auth/users", payload);
      setUsers((prev) => [res.data, ...prev]);
      setFormData(EMPTY_FORM);
      setShowForm(false);
      setSuccess(`User account saved (${res.data.email}).`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create user account."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(targetUser) {
    const confirmed = window.confirm(
      `Delete user account "${targetUser.email}"?`
    );
    if (!confirmed) return;

    setDeletingId(targetUser._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/auth/users/${targetUser._id}`);
      setUsers((prev) => prev.filter((u) => u._id !== targetUser._id));
      setSuccess("User account deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete user."));
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>User accounts</h1>
          <p>
            Create and manage Admin, Faculty, and Student portal credentials.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setFormData(EMPTY_FORM);
              setErrors({});
              setShowForm(true);
              setError("");
            }}
          >
            + Create user
          </button>
        )}
      </div>

      {isLoading && <div className="alert alert-info">Loading users...</div>}
      {isSubmitting && (
        <div className="alert alert-info">Creating user account...</div>
      )}
      {deletingId && <div className="alert alert-info">Deleting user...</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="sheet-header">
            <h2>Create user account</h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={() => setShowForm(false)}
              disabled={isSubmitting}
            >
              Close
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="user-name">Full name</label>
              <input
                id="user-name"
                name="name"
                type="text"
                className={errors.name ? "input-invalid" : ""}
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Dr. Meera Nair"
              />
              {errors.name && (
                <span className="field-error">{errors.name}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="user-email">Email address</label>
              <input
                id="user-email"
                name="email"
                type="email"
                className={errors.email ? "input-invalid" : ""}
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. meera@campus360.edu"
              />
              {errors.email && (
                <span className="field-error">{errors.email}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="user-password">Password (min 6 chars)</label>
              <input
                id="user-password"
                name="password"
                type="password"
                className={errors.password ? "input-invalid" : ""}
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
              />
              {errors.password && (
                <span className="field-error">{errors.password}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="user-role">Role</label>
              <select
                id="user-role"
                name="role"
                className="filter-select"
                value={formData.role}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    role: e.target.value,
                    profile: "",
                  }));
                  setErrors((prev) => ({ ...prev, profile: "" }));
                }}
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {formData.role === "student" && (
              <div className="form-group">
                <label htmlFor="user-student">Linked student profile</label>
                <select
                  id="user-student"
                  name="profile"
                  className={
                    errors.profile
                      ? "filter-select input-invalid"
                      : "filter-select"
                  }
                  value={formData.profile}
                  onChange={handleChange}
                >
                  <option value="">Select student</option>
                  {students.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.rollNo} — {st.name}
                    </option>
                  ))}
                </select>
                {errors.profile && (
                  <span className="field-error">{errors.profile}</span>
                )}
              </div>
            )}

            {formData.role === "faculty" && (
              <div className="form-group">
                <label htmlFor="user-faculty">Linked faculty profile</label>
                <select
                  id="user-faculty"
                  name="profile"
                  className={
                    errors.profile
                      ? "filter-select input-invalid"
                      : "filter-select"
                  }
                  value={formData.profile}
                  onChange={handleChange}
                >
                  <option value="">Select faculty</option>
                  {facultyList.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} ({f.department})
                    </option>
                  ))}
                </select>
                {errors.profile && (
                  <span className="field-error">{errors.profile}</span>
                )}
              </div>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowForm(false)}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="sheet">
        <div className="table-toolbar">
          <h2>Registered accounts ({users.length})</h2>
        </div>

        {users.length === 0 ? (
          <EmptyState
            title="No user accounts found"
            description="Admin, faculty, and student login credentials appear here once created by an administrator or via student registration."
            actionLabel="+ Create user"
            onAction={() => {
              setFormData(EMPTY_FORM);
              setErrors({});
              setShowForm(true);
              setError("");
            }}
          />
        ) : (
          <div className="table-wrapper">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th className="col-mono">Linked profile</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUser?._id === u._id;
                  const isDeleting = deletingId === u._id;
                  return (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.role === "admin"
                              ? "tone-violet"
                              : u.role === "faculty"
                                ? "tone-teal"
                                : "tone-sky"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="col-mono">
                        {u.profile ? String(u.profile) : "—"}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(u)}
                          disabled={isSelf || isDeleting}
                        >
                          {isSelf
                            ? "Current session"
                            : isDeleting
                              ? "Deleting..."
                              : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Users;
