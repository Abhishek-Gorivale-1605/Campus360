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

const EMPTY_FORM = {
  title: "",
  body: "",
  audienceType: "all",
  department: "",
  semester: "",
};

function formatAudienceLabel(audience) {
  if (!audience || audience.type === "all") return "All Users";
  if (audience.type === "department") {
    return `Department: ${audience.department}`;
  }
  if (audience.type === "semester") {
    return audience.department
      ? `${audience.department} - Semester ${audience.semester}`
      : `Semester ${audience.semester}`;
  }
  return "All Users";
}

function Notices() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "faculty";

  const [notices, setNotices] = useState([]);
  const [search, setSearch] = useState("");
  const [editingNotice, setEditingNotice] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function fetchNotices() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const res = await api.get("/notices");
        const list = Array.isArray(res.data) ? res.data : [];
        setNotices(list);
        setSuccess(`Loaded ${list.length} notice(s).`);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load notices."));
      } finally {
        setIsLoading(false);
      }
    }

    fetchNotices();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function startEdit(notice) {
    setEditingNotice(notice);
    setFormData({
      title: notice.title || "",
      body: notice.body || "",
      audienceType: notice.audience?.type || "all",
      department: notice.audience?.department || "",
      semester:
        notice.audience?.semester !== undefined &&
        notice.audience?.semester !== null
          ? String(notice.audience.semester)
          : "",
    });
    setErrors({});
  }

  function cancelEdit() {
    setEditingNotice(null);
    setFormData(EMPTY_FORM);
    setErrors({});
  }

  function validate() {
    const nextErrors = {};
    if (!formData.title.trim()) {
      nextErrors.title = "Title is required.";
    }
    if (!formData.body.trim()) {
      nextErrors.body = "Notice body is required.";
    }
    if (
      formData.audienceType === "department" &&
      !formData.department.trim()
    ) {
      nextErrors.department = "Department is required.";
    }
    if (formData.audienceType === "semester") {
      const sem = Number(formData.semester);
      if (!String(formData.semester).trim()) {
        nextErrors.semester = "Semester is required.";
      } else if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
        nextErrors.semester = "Semester must be a whole number from 1 to 8.";
      }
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
      title: formData.title.trim(),
      body: formData.body.trim(),
      audience: {
        type: formData.audienceType,
        department:
          formData.audienceType === "all" ? "" : formData.department.trim(),
        semester:
          formData.audienceType === "semester"
            ? Number(formData.semester)
            : null,
      },
    };

    try {
      if (editingNotice) {
        const res = await api.put(`/notices/${editingNotice._id}`, payload);
        setNotices((prev) =>
          prev.map((n) => (n._id === editingNotice._id ? res.data : n))
        );
        cancelEdit();
        setSuccess("Notice updated successfully.");
      } else {
        const res = await api.post("/notices", payload);
        setNotices((prev) => [res.data, ...prev]);
        setFormData(EMPTY_FORM);
        setSuccess("Notice published successfully.");
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingNotice ? "Failed to update notice." : "Failed to post notice."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(notice) {
    const confirmed = window.confirm(`Delete notice "${notice.title}"?`);
    if (!confirmed) return;

    setDeletingId(notice._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/notices/${notice._id}`);
      setNotices((prev) => prev.filter((n) => n._id !== notice._id));
      if (editingNotice && editingNotice._id === notice._id) {
        cancelEdit();
      }
      setSuccess("Notice deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete notice."));
    } finally {
      setDeletingId("");
    }
  }

  const query = search.trim().toLowerCase();
  const filteredNotices = notices.filter((n) => {
    if (!query) return true;
    return (
      (n.title || "").toLowerCase().includes(query) ||
      (n.body || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>Notices</h1>
        <p>Announcements and circulars from administration and faculty.</p>
      </div>

      {isLoading && <div className="alert alert-info">Loading notices...</div>}
      {isSubmitting && (
        <div className="alert alert-info">
          {editingNotice ? "Updating notice..." : "Publishing notice..."}
        </div>
      )}
      {deletingId && <div className="alert alert-info">Deleting notice...</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {canManage && (
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <div className="card-header">
            <h2>{editingNotice ? "Edit Notice" : "Post Notice"}</h2>
            {editingNotice && (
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
              <label htmlFor="notice-title">Title</label>
              <input
                id="notice-title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Midterm Timetable Released"
              />
              {errors.title && (
                <span className="field-error">{errors.title}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="notice-audience">Target Audience</label>
              <select
                id="notice-audience"
                name="audienceType"
                className="filter-select"
                value={formData.audienceType}
                onChange={handleChange}
              >
                <option value="all">All Users</option>
                <option value="department">Specific Department</option>
                <option value="semester">Specific Semester</option>
              </select>
            </div>

            {formData.audienceType !== "all" && (
              <div className="form-group">
                <label htmlFor="notice-department">
                  Department{" "}
                  {formData.audienceType === "semester" ? "(optional)" : ""}
                </label>
                <input
                  id="notice-department"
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
            )}

            {formData.audienceType === "semester" && (
              <div className="form-group">
                <label htmlFor="notice-semester">Semester (1-8)</label>
                <input
                  id="notice-semester"
                  name="semester"
                  type="number"
                  min="1"
                  max="8"
                  value={formData.semester}
                  onChange={handleChange}
                  placeholder="1 to 8"
                />
                {errors.semester && (
                  <span className="field-error">{errors.semester}</span>
                )}
              </div>
            )}
          </div>

          <div className="form-group" style={{ marginTop: "0.9rem" }}>
            <label htmlFor="notice-body">Notice Body</label>
            <textarea
              id="notice-body"
              name="body"
              rows="3"
              className="notice-textarea"
              value={formData.body}
              onChange={handleChange}
              placeholder="Write the announcement details..."
            />
            {errors.body && <span className="field-error">{errors.body}</span>}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? editingNotice
                  ? "Updating..."
                  : "Publishing..."
                : editingNotice
                  ? "Update Notice"
                  : "Publish Notice"}
            </button>
          </div>
        </form>
      )}

      <section className="card">
        <div className="table-toolbar">
          <h2>Notice Board ({filteredNotices.length})</h2>
          <input
            type="text"
            className="search-input"
            placeholder="Search notices..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search notices"
          />
        </div>

        {filteredNotices.length === 0 ? (
          <p className="empty-state">No notices available.</p>
        ) : (
          <div className="notices-list">
            {filteredNotices.map((notice) => {
              const isDeleting = deletingId === notice._id;
              const postedDate = notice.createdAt
                ? new Date(notice.createdAt).toLocaleDateString()
                : "";
              return (
                <article key={notice._id} className="notice-item">
                  <div className="notice-top">
                    <div>
                      <h3 className="notice-title">{notice.title}</h3>
                      <p className="notice-meta">
                        Posted by{" "}
                        <strong>{notice.postedBy?.name || "Staff"}</strong> (
                        {notice.postedBy?.role || "admin"}) • {postedDate}
                      </p>
                    </div>
                    <span className="badge badge-info">
                      {formatAudienceLabel(notice.audience)}
                    </span>
                  </div>

                  <p className="notice-body">{notice.body}</p>

                  {canManage && (
                    <div className="actions-cell">
                      <button
                        type="button"
                        className="btn btn-small btn-secondary"
                        onClick={() => startEdit(notice)}
                        disabled={isDeleting}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-small btn-danger"
                        onClick={() => handleDelete(notice)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default Notices;
