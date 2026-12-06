import { useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

const AVATAR_TONES = [
  "tone-indigo",
  "tone-teal",
  "tone-amber",
  "tone-sky",
];

function getAvatarTone(name) {
  let sum = 0;
  for (const ch of String(name || "")) {
    sum += ch.charCodeAt(0);
  }
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const EMPTY_FORM = {
  name: "",
  email: "",
  department: "",
  designation: "",
  phone: "",
};

function Faculty() {
  const [facultyList, setFacultyList] = useState([]);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [editingMember, setEditingMember] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function fetchFaculty() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const res = await api.get("/faculty");
        const list = Array.isArray(res.data) ? res.data : [];
        setFacultyList(list);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load faculty."));
      } finally {
        setIsLoading(false);
      }
    }

    fetchFaculty();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function startEdit(member) {
    setEditingMember(member);
    setShowForm(true);
    setFormData({
      name: member.name || "",
      email: member.email || "",
      department: member.department || "",
      designation: member.designation || "",
      phone: member.phone || "",
    });
    setErrors({});
    setError("");
  }

  function cancelEdit() {
    setEditingMember(null);
    setShowForm(false);
    setFormData(EMPTY_FORM);
    setErrors({});
  }

  function validate() {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Enter the faculty member's full name.";
    }
    if (!formData.email.trim()) {
      nextErrors.email = "Enter an institutional email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email =
        "Enter a valid email address, such as name@campus360.edu.";
    }
    if (!formData.department.trim()) {
      nextErrors.department = "Enter the department name.";
    }
    if (!formData.designation.trim()) {
      nextErrors.designation = "Enter the faculty designation.";
    }
    if (!formData.phone.trim()) {
      nextErrors.phone = "Enter a 10-digit phone number.";
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      nextErrors.phone = "Phone number must contain exactly 10 digits.";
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
      email: formData.email.trim(),
      department: formData.department.trim(),
      designation: formData.designation.trim(),
      phone: formData.phone.trim(),
    };

    try {
      if (editingMember) {
        const res = await api.put(`/faculty/${editingMember._id}`, payload);
        setFacultyList((prev) =>
          prev.map((m) => (m._id === editingMember._id ? res.data : m))
        );
        cancelEdit();
        setSuccess("Faculty member saved.");
      } else {
        const res = await api.post("/faculty", payload);
        setFacultyList((prev) => [res.data, ...prev]);
        cancelEdit();
        setSuccess("Faculty member saved.");
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingMember ? "Failed to update faculty." : "Failed to add faculty."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(member) {
    const confirmed = window.confirm(
      `Delete faculty member "${member.name}" (${member.email})?`
    );
    if (!confirmed) return;

    setDeletingId(member._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/faculty/${member._id}`);
      setFacultyList((prev) => prev.filter((m) => m._id !== member._id));
      if (editingMember && editingMember._id === member._id) {
        cancelEdit();
      }
      setSuccess("Faculty member deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete faculty member."));
    } finally {
      setDeletingId("");
    }
  }

  const departments = Array.from(
    new Set(facultyList.map((m) => m.department).filter(Boolean))
  ).sort();

  const query = search.trim().toLowerCase();
  const filtered = facultyList.filter((m) => {
    const matchesSearch =
      !query ||
      (m.name || "").toLowerCase().includes(query) ||
      (m.email || "").toLowerCase().includes(query);
    const matchesDept = !departmentFilter || m.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Faculty</h1>
          <p>Manage teaching staff profiles, departments, and designations.</p>
        </div>
        {!showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingMember(null);
              setFormData(EMPTY_FORM);
              setErrors({});
              setShowForm(true);
              setError("");
            }}
          >
            + Add faculty
          </button>
        )}
      </div>

      {isLoading && <div className="alert alert-info">Loading faculty...</div>}
      {isSubmitting && (
        <div className="alert alert-info">Saving faculty profile...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting faculty profile...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="sheet-header">
            <h2>{editingMember ? "Edit faculty profile" : "Add new faculty"}</h2>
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
              <label htmlFor="faculty-name">Full name</label>
              <input
                id="faculty-name"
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
              <label htmlFor="faculty-email">Email address</label>
              <input
                id="faculty-email"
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
              <label htmlFor="faculty-department">Department</label>
              <input
                id="faculty-department"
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
              <label htmlFor="faculty-designation">Designation</label>
              <input
                id="faculty-designation"
                name="designation"
                type="text"
                className={errors.designation ? "input-invalid" : ""}
                value={formData.designation}
                onChange={handleChange}
                placeholder="e.g. Assistant Professor"
              />
              {errors.designation && (
                <span className="field-error">{errors.designation}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="faculty-phone">Phone (10 digits)</label>
              <input
                id="faculty-phone"
                name="phone"
                type="tel"
                maxLength="10"
                className={errors.phone ? "input-invalid" : ""}
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g. 9876543210"
              />
              {errors.phone && (
                <span className="field-error">{errors.phone}</span>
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
                ? editingMember
                  ? "Saving changes..."
                  : "Saving faculty..."
                : editingMember
                  ? "Save changes"
                  : "Save faculty"}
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
          <h2>Faculty directory ({filtered.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter faculty by department"
            >
              <option value="">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="search-input"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search faculty by name or email"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          search.trim() || departmentFilter ? (
            <EmptyState
              title="No faculty members match your filters"
              description="Clear your department filter or search text to view all teaching staff."
              actionLabel="Clear filters"
              onAction={() => {
                setSearch("");
                setDepartmentFilter("");
              }}
            />
          ) : (
            <EmptyState
              title="No faculty records yet"
              description="Faculty members appear here once added by an administrator so they can be assigned to subjects."
              actionLabel="+ Add faculty"
              onAction={() => {
                setEditingMember(null);
                setFormData(EMPTY_FORM);
                setErrors({});
                setShowForm(true);
                setError("");
              }}
            />
          )
        ) : (
          <div className="table-wrapper">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th className="col-mono">Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((member) => {
                  const isDeleting = deletingId === member._id;
                  return (
                    <tr key={member._id}>
                      <td>
                        <div className="person-cell">
                          <span
                            className={`monogram ${getAvatarTone(member.name)}`}
                            aria-hidden="true"
                          >
                            {getInitials(member.name)}
                          </span>
                          <span>{member.name}</span>
                        </div>
                      </td>
                      <td>{member.email}</td>
                      <td>{member.department}</td>
                      <td>{member.designation}</td>
                      <td className="col-mono">{member.phone}</td>
                      <td className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => startEdit(member)}
                          disabled={isDeleting}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(member)}
                          disabled={isDeleting}
                        >
                          {isDeleting ? "Deleting..." : "Delete"}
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

export default Faculty;
