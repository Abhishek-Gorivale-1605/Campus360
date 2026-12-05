import { useEffect, useState } from "react";
import api from "../api/axios";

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
  department: "",
  designation: "",
  phone: "",
};

function Faculty() {
  const [facultyList, setFacultyList] = useState([]);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [editingMember, setEditingMember] = useState(null);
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
        setSuccess(`Loaded ${list.length} faculty member(s).`);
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
    setFormData({
      name: member.name || "",
      email: member.email || "",
      department: member.department || "",
      designation: member.designation || "",
      phone: member.phone || "",
    });
    setErrors({});
  }

  function cancelEdit() {
    setEditingMember(null);
    setFormData(EMPTY_FORM);
    setErrors({});
  }

  function validate() {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Name is required.";
    }
    if (!formData.email.trim()) {
      nextErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!formData.department.trim()) {
      nextErrors.department = "Department is required.";
    }
    if (!formData.designation.trim()) {
      nextErrors.designation = "Designation is required.";
    }
    if (!formData.phone.trim()) {
      nextErrors.phone = "Phone number is required.";
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      nextErrors.phone = "Phone number must be exactly 10 digits.";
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
        setSuccess("Faculty member updated successfully.");
      } else {
        const res = await api.post("/faculty", payload);
        setFacultyList((prev) => [res.data, ...prev]);
        setFormData(EMPTY_FORM);
        setSuccess("Faculty member added successfully.");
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
      setSuccess("Faculty member deleted successfully.");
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
    <div className="students-page">
      <div className="page-header">
        <h1>Faculty</h1>
        <p>Manage teaching staff profiles, departments, and designations.</p>
      </div>

      {isLoading && <div className="alert alert-info">Loading faculty...</div>}
      {isSubmitting && (
        <div className="alert alert-info">
          {editingMember ? "Updating faculty..." : "Adding faculty..."}
        </div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting faculty...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form className="card form-card" onSubmit={handleSubmit} noValidate>
        <div className="card-header">
          <h2>{editingMember ? "Edit Faculty" : "Add Faculty"}</h2>
          {editingMember && (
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
            <label htmlFor="faculty-name">Name</label>
            <input
              id="faculty-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Dr. Meera Nair"
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="faculty-email">Email</label>
            <input
              id="faculty-email"
              name="email"
              type="email"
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
                ? "Updating..."
                : "Adding..."
              : editingMember
                ? "Update Faculty"
                : "Add Faculty"}
          </button>
        </div>
      </form>

      <section className="card">
        <div className="table-toolbar">
          <h2>Faculty List ({filtered.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter faculty by department"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="search-input"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search faculty by name or email"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="empty-state">No faculty members found.</p>
        ) : (
          <div className="table-wrapper">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((member) => {
                  const isDeleting = deletingId === member._id;
                  return (
                    <tr key={member._id}>
                      <td>{member.name}</td>
                      <td>{member.email}</td>
                      <td>{member.department}</td>
                      <td>{member.designation}</td>
                      <td>{member.phone}</td>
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
