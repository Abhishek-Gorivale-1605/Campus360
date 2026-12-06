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
  title: "",
  body: "",
  audienceType: "all",
  department: "",
  semester: "",
};

function formatAudienceLabel(audience) {
  if (!audience || audience.type === "all") return "All users";
  if (audience.type === "department") {
    return `Department: ${audience.department}`;
  }
  if (audience.type === "semester") {
    return audience.department
      ? `${audience.department} · Sem ${audience.semester}`
      : `Semester ${audience.semester}`;
  }
  return "All users";
}

function Notices() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "faculty";

  const [notices, setNotices] = useState([]);
  const [search, setSearch] = useState("");
  const [editingNotice, setEditingNotice] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    // Automatically tick the student's onboarding checklist item when viewing Notices
    if (user?._id && user?.role === "student") {
      localStorage.setItem(`campus360_chk_notices_${user._id}`, "1");
    }
  }, [user?._id, user?.role]);

  useEffect(() => {
    async function fetchNotices() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const res = await api.get("/notices");
        const list = Array.isArray(res.data) ? res.data : [];
        setNotices(list);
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
    setShowForm(true);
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
    setError("");
  }

  function cancelEdit() {
    setEditingNotice(null);
    setShowForm(false);
    setFormData(EMPTY_FORM);
    setErrors({});
  }

  function validate() {
    const nextErrors = {};
    if (!formData.title.trim()) {
      nextErrors.title = "Enter a notice headline.";
    }
    if (!formData.body.trim()) {
      nextErrors.body = "Enter the announcement details.";
    }
    if (
      formData.audienceType === "department" &&
      !formData.department.trim()
    ) {
      nextErrors.department = "Enter the target department.";
    }
    if (formData.audienceType === "semester") {
      const sem = Number(formData.semester);
      if (!String(formData.semester).trim()) {
        nextErrors.semester = "Enter a semester from 1 to 8.";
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
        setSuccess("Notice saved.");
      } else {
        const res = await api.post("/notices", payload);
        setNotices((prev) => [res.data, ...prev]);
        cancelEdit();
        setSuccess("Notice published.");
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingNotice ? "Failed to update notice." : "Failed to publish notice."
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
      setSuccess("Notice deleted.");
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
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Notices</h1>
          <p>
            Official circulars and announcements from the academic office and
            faculty.
          </p>
        </div>
        {canManage && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingNotice(null);
              setFormData(EMPTY_FORM);
              setErrors({});
              setShowForm(true);
              setError("");
            }}
          >
            + Publish notice
          </button>
        )}
      </div>

      {isLoading && <div className="alert alert-info">Loading notices...</div>}
      {isSubmitting && (
        <div className="alert alert-info">Publishing notice...</div>
      )}
      {deletingId && <div className="alert alert-info">Deleting notice...</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {canManage && showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="sheet-header">
            <h2>{editingNotice ? "Edit notice" : "Publish new notice"}</h2>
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
              <label htmlFor="notice-title">Headline</label>
              <input
                id="notice-title"
                name="title"
                type="text"
                className={errors.title ? "input-invalid" : ""}
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Midterm timetable released"
              />
              {errors.title && (
                <span className="field-error">{errors.title}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="notice-audience">Target audience</label>
              <select
                id="notice-audience"
                name="audienceType"
                className="filter-select"
                value={formData.audienceType}
                onChange={handleChange}
              >
                <option value="all">All users</option>
                <option value="department">Specific department</option>
                <option value="semester">Specific semester</option>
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
                  className={errors.department ? "input-invalid" : ""}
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
                <label htmlFor="notice-semester">Semester (1–8)</label>
                <input
                  id="notice-semester"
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
            )}
          </div>

          <div className="form-group" style={{ marginTop: "0.9rem" }}>
            <label htmlFor="notice-body">Announcement details</label>
            <textarea
              id="notice-body"
              name="body"
              rows="3"
              className={
                errors.body
                  ? "notice-textarea input-invalid"
                  : "notice-textarea"
              }
              value={formData.body}
              onChange={handleChange}
              placeholder="Write the full circular text..."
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
                  ? "Saving changes..."
                  : "Publishing notice..."
                : editingNotice
                  ? "Save changes"
                  : "Publish notice"}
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
          <h2>Notice board ({filteredNotices.length})</h2>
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
          search.trim() ? (
            <EmptyState
              title="No notices match your search"
              description="No announcements match that keyword. Clear your search box to view all active notices."
              actionLabel="Clear search"
              onAction={() => setSearch("")}
            />
          ) : (
            <EmptyState
              title="No notices published yet"
              description="Campus-wide, department, and semester announcements posted by faculty or administrators will appear here."
              actionLabel={canManage ? "+ Post notice" : undefined}
              onAction={
                canManage
                  ? () => {
                      setEditingNotice(null);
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
          <div className="notices-list">
            {filteredNotices.map((notice) => {
              const isDeleting = deletingId === notice._id;
              const dateObj = notice.createdAt
                ? new Date(notice.createdAt)
                : null;
              const monthLabel = dateObj
                ? dateObj
                    .toLocaleDateString("en-US", { month: "short" })
                    .toUpperCase()
                : "—";
              const dayLabel = dateObj
                ? String(dateObj.getDate()).padStart(2, "0")
                : "—";
              const postedDate = dateObj ? dateObj.toLocaleDateString() : "";

              const audType = notice.audience?.type || "all";
              const audBadgeClass =
                audType === "department"
                  ? "badge tone-teal"
                  : audType === "semester"
                    ? "badge tone-amber"
                    : "badge tone-indigo";

              return (
                <article key={notice._id} className="notice-item">
                  <div
                    className={`notice-date-stub stub-${audType}`}
                    aria-hidden="true"
                  >
                    <span className="notice-date-month">{monthLabel}</span>
                    <span className="notice-date-day">{dayLabel}</span>
                  </div>
                  <div className="notice-content">
                    <div className="notice-top">
                      <div>
                        <h3 className="notice-title">{notice.title}</h3>
                        <p className="notice-meta">
                          Posted by{" "}
                          <strong>{notice.postedBy?.name || "Staff"}</strong> (
                          {notice.postedBy?.role || "admin"}) · {postedDate}
                        </p>
                      </div>
                      <span className={audBadgeClass}>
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
                  </div>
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
