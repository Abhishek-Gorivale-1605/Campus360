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

const TYPE_LABELS = {
  leave: "Leave application",
  reevaluation: "Exam re-evaluation",
  bonafide: "Bonafide certificate",
};

const EMPTY_FORM = {
  type: "leave",
  subject: "",
  fromDate: "",
  toDate: "",
  reason: "",
};

function Requests() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const canDecide = user?.role === "admin" || user?.role === "faculty";

  const [requests, setRequests] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");

  // Student form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  // Admin / Faculty decision state
  const [remarksMap, setRemarksMap] = useState({});
  const [decidingId, setDecidingId] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadRequests() {
      setIsLoading(true);
      setError("");
      try {
        const calls = [
          api.get(statusFilter ? `/requests?status=${statusFilter}` : "/requests"),
        ];
        if (isStudent && user?.profile) {
          calls.push(api.get("/subjects"), api.get(`/students/${user.profile}`));
        }

        const [reqRes, subjRes, stuRes] = await Promise.all(calls);
        if (cancelled) return;

        const list = Array.isArray(reqRes.data) ? reqRes.data : [];
        setRequests(list);

        if (isStudent && Array.isArray(subjRes?.data) && stuRes?.data) {
          const deptNorm = String(stuRes.data.department || "")
            .trim()
            .toLowerCase();
          const semNum = Number(stuRes.data.semester);
          setSubjects(
            subjRes.data.filter(
              (s) =>
                String(s.department || "")
                  .trim()
                  .toLowerCase() === deptNorm &&
                Number(s.semester) === semNum
            )
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load requests."));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadRequests();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, isStudent, user?.profile]);

  function validateStudentForm() {
    const next = {};
    if (!["leave", "reevaluation", "bonafide"].includes(formData.type)) {
      next.type = "Select a request type.";
    }
    if (formData.type === "reevaluation" && !formData.subject) {
      next.subject = "Select the subject for re-evaluation.";
    }
    if (formData.type === "leave") {
      if (!formData.fromDate) next.fromDate = "Select start date.";
      if (!formData.toDate) next.toDate = "Select end date.";
      if (formData.fromDate && formData.toDate && formData.toDate < formData.fromDate) {
        next.toDate = "End date cannot be earlier than start date.";
      }
    }
    if (!formData.reason.trim()) {
      next.reason = "Enter a clear reason for your request.";
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSaveRequest(event) {
    event.preventDefault();
    if (!validateStudentForm()) return;

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        type: formData.type,
        subject: formData.type === "reevaluation" ? formData.subject : null,
        fromDate: formData.type === "leave" ? formData.fromDate : "",
        toDate: formData.type === "leave" ? formData.toDate : "",
        reason: formData.reason.trim(),
      };

      if (editingId) {
        const res = await api.put(`/requests/${editingId}`, payload);
        setRequests((prev) =>
          prev.map((r) => (r._id === editingId ? res.data : r))
        );
        setSuccess("Request updated.");
      } else {
        const res = await api.post("/requests", payload);
        setRequests((prev) => [res.data, ...prev]);
        setSuccess("Request submitted.");
      }

      setShowForm(false);
      setEditingId("");
      setFormData(EMPTY_FORM);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to submit request."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancelRequest(reqItem) {
    const ok = window.confirm(
      `Cancel your pending ${TYPE_LABELS[reqItem.type] || reqItem.type}?`
    );
    if (!ok) return;

    setDeletingId(reqItem._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/requests/${reqItem._id}`);
      setRequests((prev) => prev.filter((r) => r._id !== reqItem._id));
      setSuccess("Request cancelled.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to cancel request."));
    } finally {
      setDeletingId("");
    }
  }

  async function handleDecide(reqItem, decision) {
    const remarks = String(remarksMap[reqItem._id] || "").trim();
    if (decision === "rejected" && !remarks) {
      setError("Enter remarks explaining why this request is rejected.");
      return;
    }

    const ok = window.confirm(
      `${decision === "approved" ? "Approve" : "Reject"} ${reqItem.type} request from ${reqItem.student?.name || "student"}?`
    );
    if (!ok) return;

    setDecidingId(reqItem._id);
    setError("");
    setSuccess("");

    try {
      const res = await api.put(`/requests/${reqItem._id}/decide`, {
        status: decision,
        remarks,
      });
      setRequests((prev) => {
        if (statusFilter && res.data.status !== statusFilter) {
          return prev.filter((r) => r._id !== reqItem._id);
        }
        return prev.map((r) => (r._id === reqItem._id ? res.data : r));
      });
      setSuccess(`Request ${decision}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update request decision."));
    } finally {
      setDecidingId("");
    }
  }

  function renderDetails(item) {
    if (item.type === "leave") {
      return `${item.fromDate} to ${item.toDate}`;
    }
    if (item.type === "reevaluation") {
      return item.subject
        ? `${item.subject.code} — ${item.subject.name}`
        : "Subject re-evaluation";
    }
    return "Official bonafide certificate";
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>{isStudent ? "My requests" : "Requests inbox"}</h1>
          <p>
            {isStudent
              ? "Submit leave, exam re-evaluation, and bonafide certificate requests and track their status."
              : user?.role === "faculty"
                ? "Review and decide exam re-evaluation requests for subjects assigned to you."
                : "Review and decide student leave, re-evaluation, and bonafide certificate requests."}
          </p>
        </div>

        {isStudent && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingId("");
              setFormData({
                ...EMPTY_FORM,
                subject: subjects[0]?._id || "",
              });
              setFormErrors({});
              setShowForm(true);
              setError("");
              setSuccess("");
            }}
          >
            + New request
          </button>
        )}
      </div>

      {isLoading && <div className="alert alert-info">Loading requests...</div>}
      {isSubmitting && (
        <div className="alert alert-info">Submitting request...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Cancelling request...</div>
      )}
      {decidingId && (
        <div className="alert alert-info">Saving decision...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isStudent && showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSaveRequest}
          noValidate
        >
          <div className="sheet-header">
            <h2>{editingId ? "Edit pending request" : "Submit new request"}</h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId("");
              }}
              disabled={isSubmitting}
            >
              Close
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="req-type">Request type</label>
              <select
                id="req-type"
                className="filter-select"
                value={formData.type}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    type: e.target.value,
                    subject: subjects[0]?._id || "",
                  }));
                  setFormErrors({});
                }}
              >
                <option value="leave">Leave application</option>
                <option value="reevaluation">Exam re-evaluation</option>
                <option value="bonafide">Bonafide certificate</option>
              </select>
            </div>

            {formData.type === "reevaluation" && (
              <div className="form-group">
                <label htmlFor="req-subject">Subject</label>
                <select
                  id="req-subject"
                  className={
                    formErrors.subject
                      ? "filter-select input-invalid"
                      : "filter-select"
                  }
                  value={formData.subject}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      subject: e.target.value,
                    }));
                    if (formErrors.subject) {
                      setFormErrors((prev) => ({ ...prev, subject: "" }));
                    }
                  }}
                >
                  <option value="">Select subject</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                {formErrors.subject && (
                  <span className="field-error">{formErrors.subject}</span>
                )}
              </div>
            )}

            {formData.type === "leave" && (
              <>
                <div className="form-group">
                  <label htmlFor="req-from">From date</label>
                  <input
                    id="req-from"
                    type="date"
                    className={formErrors.fromDate ? "input-invalid" : ""}
                    value={formData.fromDate}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        fromDate: e.target.value,
                      }));
                      if (formErrors.fromDate) {
                        setFormErrors((prev) => ({ ...prev, fromDate: "" }));
                      }
                    }}
                  />
                  {formErrors.fromDate && (
                    <span className="field-error">{formErrors.fromDate}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="req-to">To date</label>
                  <input
                    id="req-to"
                    type="date"
                    className={formErrors.toDate ? "input-invalid" : ""}
                    value={formData.toDate}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        toDate: e.target.value,
                      }));
                      if (formErrors.toDate) {
                        setFormErrors((prev) => ({ ...prev, toDate: "" }));
                      }
                    }}
                  />
                  {formErrors.toDate && (
                    <span className="field-error">{formErrors.toDate}</span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="form-group" style={{ marginTop: "0.85rem" }}>
            <label htmlFor="req-reason">Reason</label>
            <textarea
              id="req-reason"
              rows="3"
              className={formErrors.reason ? "input-invalid" : ""}
              value={formData.reason}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, reason: e.target.value }));
                if (formErrors.reason) {
                  setFormErrors((prev) => ({ ...prev, reason: "" }));
                }
              }}
              placeholder="Explain your request clearly..."
            />
            {formErrors.reason && (
              <span className="field-error">{formErrors.reason}</span>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Submitting..."
                : editingId
                  ? "Save changes"
                  : "Submit request"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId("");
              }}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="sheet">
        <div className="table-toolbar">
          <h2>
            {isStudent ? "Submitted requests" : "Incoming requests"} (
            {requests.length})
          </h2>

          <div className="filter-controls">
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter requests by status"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {requests.length === 0 ? (
          statusFilter ? (
            <EmptyState
              title="No requests match this status"
              description="Clear the status filter to view all requests."
              actionLabel="Show all statuses"
              onAction={() => setStatusFilter("")}
            />
          ) : (
            <EmptyState
              title="No requests yet"
              description={
                isStudent
                  ? "Leave applications, exam re-evaluations, and bonafide certificate requests you submit appear here."
                  : user?.role === "faculty"
                    ? "Student re-evaluation requests for subjects assigned to you appear here once submitted."
                    : "Student leave, re-evaluation, and bonafide requests appear here once submitted."
              }
              actionLabel={isStudent ? "+ New request" : undefined}
              onAction={
                isStudent
                  ? () => {
                      setEditingId("");
                      setFormData({
                        ...EMPTY_FORM,
                        subject: subjects[0]?._id || "",
                      });
                      setShowForm(true);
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
                  {canDecide && <th>Student</th>}
                  <th>Type</th>
                  <th>Details</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => {
                  const isPending = item.status === "pending";
                  const statusClass =
                    item.status === "approved"
                      ? "badge-success"
                      : item.status === "rejected"
                        ? "badge-danger"
                        : "badge-warning";

                  return (
                    <tr key={item._id}>
                      {canDecide && (
                        <td>
                          <div>{item.student?.name || "—"}</div>
                          <span className="muted-text col-mono">
                            {item.student?.rollNo || ""}
                          </span>
                        </td>
                      )}
                      <td>{TYPE_LABELS[item.type] || item.type}</td>
                      <td>{renderDetails(item)}</td>
                      <td>{item.reason}</td>
                      <td>
                        <span className={`badge ${statusClass}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        {canDecide && isPending ? (
                          <input
                            type="text"
                            aria-label={`Remarks for ${item.student?.name || "request"}`}
                            value={remarksMap[item._id] ?? ""}
                            onChange={(e) =>
                              setRemarksMap((prev) => ({
                                ...prev,
                                [item._id]: e.target.value,
                              }))
                            }
                            placeholder="Remarks (required to reject)"
                            style={{ minWidth: "160px" }}
                          />
                        ) : (
                          <span>{item.remarks || "—"}</span>
                        )}
                      </td>
                      <td>
                        {isStudent ? (
                          isPending ? (
                            <div className="actions-cell">
                              <button
                                type="button"
                                className="btn btn-small btn-secondary"
                                onClick={() => {
                                  setEditingId(item._id);
                                  setFormData({
                                    type: item.type,
                                    subject: item.subject?._id || "",
                                    fromDate: item.fromDate || "",
                                    toDate: item.toDate || "",
                                    reason: item.reason || "",
                                  });
                                  setFormErrors({});
                                  setShowForm(true);
                                  setError("");
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-small btn-danger"
                                onClick={() => handleCancelRequest(item)}
                                disabled={deletingId === item._id}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <span className="muted-text">Decided</span>
                          )
                        ) : isPending ? (
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-small btn-primary"
                              onClick={() => handleDecide(item, "approved")}
                              disabled={decidingId === item._id}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-small btn-danger"
                              onClick={() => handleDecide(item, "rejected")}
                              disabled={decidingId === item._id}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="muted-text">
                            {item.decidedBy?.name || "Decided"}
                          </span>
                        )}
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

export default Requests;
