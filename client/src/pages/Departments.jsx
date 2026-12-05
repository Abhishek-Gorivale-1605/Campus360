import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

const EMPTY_FORM = { name: "", code: "" };

function Departments() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function fetchDepartments() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const res = await api.get("/departments");
        const list = Array.isArray(res.data) ? res.data : [];
        setDepartments(list);
        setSuccess(`Loaded ${list.length} department(s).`);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load departments."));
      } finally {
        setIsLoading(false);
      }
    }

    fetchDepartments();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function startEdit(dept) {
    setEditingDepartment(dept);
    setFormData({ name: dept.name || "", code: dept.code || "" });
    setErrors({});
  }

  function cancelEdit() {
    setEditingDepartment(null);
    setFormData(EMPTY_FORM);
    setErrors({});
  }

  function validate() {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Department name is required.";
    }
    if (!formData.code.trim()) {
      nextErrors.code = "Department code is required.";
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

    const payload = {
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
    };

    try {
      if (editingDepartment) {
        const res = await api.put(
          `/departments/${editingDepartment._id}`,
          payload
        );
        setDepartments((prev) =>
          prev.map((d) => (d._id === editingDepartment._id ? res.data : d))
        );
        cancelEdit();
        setSuccess("Department updated successfully.");
      } else {
        const res = await api.post("/departments", payload);
        setDepartments((prev) =>
          [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name))
        );
        setFormData(EMPTY_FORM);
        setSuccess("Department added successfully.");
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingDepartment
            ? "Failed to update department."
            : "Failed to add department."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(dept) {
    const confirmed = window.confirm(
      `Delete department "${dept.name}" (${dept.code})?`
    );
    if (!confirmed) return;

    setDeletingId(dept._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/departments/${dept._id}`);
      setDepartments((prev) => prev.filter((d) => d._id !== dept._id));
      if (editingDepartment && editingDepartment._id === dept._id) {
        cancelEdit();
      }
      setSuccess("Department deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete department."));
    } finally {
      setDeletingId("");
    }
  }

  const query = search.trim().toLowerCase();
  const filtered = departments.filter((dept) => {
    if (!query) return true;
    return (
      (dept.name || "").toLowerCase().includes(query) ||
      (dept.code || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>Departments</h1>
        <p>Manage academic departments and department codes.</p>
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading departments...</div>
      )}
      {isSubmitting && (
        <div className="alert alert-info">
          {editingDepartment ? "Updating department..." : "Adding department..."}
        </div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting department...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && (
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <div className="card-header">
            <h2>{editingDepartment ? "Edit Department" : "Add Department"}</h2>
            {editingDepartment && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={cancelEdit}
                disabled={isSubmitting}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="dept-name">Department Name</label>
              <input
                id="dept-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
              />
              {errors.name && (
                <span className="field-error">{errors.name}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="dept-code">Department Code</label>
              <input
                id="dept-code"
                name="code"
                type="text"
                value={formData.code}
                onChange={handleChange}
                placeholder="e.g. CSE"
              />
              {errors.code && (
                <span className="field-error">{errors.code}</span>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? editingDepartment
                  ? "Updating..."
                  : "Adding..."
                : editingDepartment
                  ? "Update Department"
                  : "Add Department"}
            </button>
          </div>
        </form>
      )}

      <section className="card">
        <div className="table-toolbar">
          <h2>Department List ({filtered.length})</h2>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search departments by name or code"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="empty-state">No departments found.</p>
        ) : (
          <div className="table-wrapper">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Department Name</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((dept) => {
                  const isDeleting = deletingId === dept._id;
                  return (
                    <tr key={dept._id}>
                      <td>{dept.code}</td>
                      <td>{dept.name}</td>
                      {isAdmin && (
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => startEdit(dept)}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleDelete(dept)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? "Deleting..." : "Delete"}
                          </button>
                        </td>
                      )}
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

export default Departments;
