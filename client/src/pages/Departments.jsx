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

const EMPTY_FORM = { name: "", code: "" };

function Departments() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [showForm, setShowForm] = useState(false);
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
    setShowForm(true);
    setFormData({ name: dept.name || "", code: dept.code || "" });
    setErrors({});
    setError("");
  }

  function cancelEdit() {
    setEditingDepartment(null);
    setShowForm(false);
    setFormData(EMPTY_FORM);
    setErrors({});
  }

  function validate() {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Enter the department name.";
    }
    if (!formData.code.trim()) {
      nextErrors.code = "Enter a short department code, such as CSE.";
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
        setSuccess("Department saved.");
      } else {
        const res = await api.post("/departments", payload);
        setDepartments((prev) =>
          [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name))
        );
        cancelEdit();
        setSuccess("Department saved.");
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
      setSuccess("Department deleted.");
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
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Departments</h1>
          <p>
            {isAdmin
              ? "Manage academic departments and official department codes."
              : "Browse recognized academic departments."}
          </p>
        </div>
        {isAdmin && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingDepartment(null);
              setFormData(EMPTY_FORM);
              setErrors({});
              setShowForm(true);
              setError("");
            }}
          >
            + Add department
          </button>
        )}
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading departments...</div>
      )}
      {isSubmitting && (
        <div className="alert alert-info">Saving department...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting department...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="sheet-header">
            <h2>
              {editingDepartment ? "Edit department" : "Add new department"}
            </h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={cancelEdit}
              disabled={isSubmitting}
            >
              Close
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="dept-name">Department name</label>
              <input
                id="dept-name"
                name="name"
                type="text"
                className={errors.name ? "input-invalid" : ""}
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
              />
              {errors.name && (
                <span className="field-error">{errors.name}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="dept-code">Department code</label>
              <input
                id="dept-code"
                name="code"
                type="text"
                className={errors.code ? "input-invalid" : ""}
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
                  ? "Saving changes..."
                  : "Saving department..."
                : editingDepartment
                  ? "Save changes"
                  : "Save department"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={cancelEdit}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="sheet">
        <div className="table-toolbar">
          <h2>Department directory ({filtered.length})</h2>
          <input
            type="text"
            className="search-input"
            placeholder="Search name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search departments by name or code"
          />
        </div>

        {filtered.length === 0 ? (
          search.trim() ? (
            <EmptyState
              title="No departments match your search"
              description="Clear the search input to view all academic departments."
              actionLabel="Clear search"
              onAction={() => setSearch("")}
            />
          ) : (
            <EmptyState
              title="No departments added yet"
              description="Academic departments and codes appear here once created by an administrator."
              actionLabel={isAdmin ? "+ Add department" : undefined}
              onAction={
                isAdmin
                  ? () => {
                      setEditingDepartment(null);
                      setFormData(EMPTY_FORM);
                      setErrors({});
                      setShowForm(true);
                      setError("");
                    }
                  : undefined
              }
            />
          )
        ) : (
          <div className="table-wrapper">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Department name</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((dept) => {
                  const isDeleting = deletingId === dept._id;
                  return (
                    <tr key={dept._id}>
                      <td className="col-mono">
                        <span className="badge tone-sky">{dept.code}</span>
                      </td>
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
