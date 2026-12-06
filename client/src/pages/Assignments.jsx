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

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDueBadge(dueDate, today) {
  if (!dueDate) return null;
  if (dueDate < today) {
    return { label: "Past due", className: "badge badge-danger" };
  }
  const todayMs = new Date(`${today}T00:00:00`).getTime();
  const dueMs = new Date(`${dueDate}T00:00:00`).getTime();
  const daysLeft = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 3) {
    return {
      label: daysLeft === 0 ? "Due today" : `Due in ${daysLeft}d`,
      className: "badge badge-warning",
    };
  }
  return { label: `Due ${dueDate}`, className: "badge badge-neutral" };
}

function isSubjectAssignedToFaculty(subject, user) {
  if (!user || user.role !== "faculty") return false;
  if (!subject) return false;
  const facultyId = subject.faculty?._id || subject.faculty;
  if (user.profile && facultyId) {
    return String(facultyId) === String(user.profile);
  }
  return (
    Boolean(subject.facultyName) &&
    Boolean(user.name) &&
    subject.facultyName.trim().toLowerCase() === user.name.trim().toLowerCase()
  );
}

const EMPTY_FORM = {
  title: "",
  subject: "",
  dueDate: "",
  description: "",
};

function Assignments() {
  const { user } = useAuth();
  const isFaculty = user?.role === "faculty";
  const isStudent = user?.role === "student";
  const isAdmin = user?.role === "admin";
  const today = getTodayDateString();

  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState("");

  // Faculty create/edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  // Faculty / Admin submissions drawer state
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [isLoadingSubs, setIsLoadingSubs] = useState(false);
  const [remarkInputs, setRemarkInputs] = useState({});
  const [reviewingId, setReviewingId] = useState("");

  // Student submit form state (per assignment)
  const [openSubmitId, setOpenSubmitId] = useState("");
  const [submitForm, setSubmitForm] = useState({ answerText: "", link: "" });
  const [submitError, setSubmitError] = useState("");
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setIsLoading(true);
      setError("");
      try {
        const requests = [api.get("/assignments")];
        if (isFaculty || isAdmin) {
          requests.push(api.get("/subjects"));
        }
        const [assignRes, subjRes] = await Promise.all(requests);
        if (cancelled) return;

        setAssignments(Array.isArray(assignRes.data) ? assignRes.data : []);
        const rawSubjects = Array.isArray(subjRes?.data) ? subjRes.data : [];
        setSubjects(
          isFaculty
            ? rawSubjects.filter((s) => isSubjectAssignedToFaculty(s, user))
            : rawSubjects
        );
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load assignments."));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [isFaculty, isAdmin, user]);

  function validateAssignmentForm() {
    const next = {};
    if (!formData.title.trim()) next.title = "Enter an assignment title.";
    if (!formData.subject) next.subject = "Select one of your subjects.";
    if (!formData.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(formData.dueDate)) {
      next.dueDate = "Select a valid due date.";
    }
    if (!formData.description.trim()) {
      next.description = "Enter assignment instructions.";
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSaveAssignment(event) {
    event.preventDefault();
    if (!validateAssignmentForm()) return;

    setIsSubmittingForm(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        title: formData.title.trim(),
        subject: formData.subject,
        dueDate: formData.dueDate,
        description: formData.description.trim(),
      };

      if (editingId) {
        const res = await api.put(`/assignments/${editingId}`, payload);
        setAssignments((prev) =>
          prev.map((a) => (a._id === editingId ? res.data : a))
        );
        setSuccess("Assignment updated.");
      } else {
        const res = await api.post("/assignments", payload);
        setAssignments((prev) => [res.data, ...prev]);
        setSuccess("Assignment posted and students notified.");
      }

      setShowForm(false);
      setEditingId("");
      setFormData(EMPTY_FORM);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save assignment."));
    } finally {
      setIsSubmittingForm(false);
    }
  }

  async function handleDeleteAssignment(assignment) {
    const ok = window.confirm(
      `Delete assignment "${assignment.title}" and all its submissions?`
    );
    if (!ok) return;

    setDeletingId(assignment._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/assignments/${assignment._id}`);
      setAssignments((prev) => prev.filter((a) => a._id !== assignment._id));
      if (activeAssignment?._id === assignment._id) {
        setActiveAssignment(null);
        setSubmissions([]);
      }
      setSuccess("Assignment deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete assignment."));
    } finally {
      setDeletingId("");
    }
  }

  async function openSubmissions(assignment) {
    setActiveAssignment(assignment);
    setIsLoadingSubs(true);
    setError("");
    try {
      const res = await api.get(`/assignments/${assignment._id}/submissions`);
      const list = Array.isArray(res.data) ? res.data : [];
      setSubmissions(list);
      const nextRemarks = {};
      for (const s of list) {
        nextRemarks[s._id] = s.remarks || "";
      }
      setRemarkInputs(nextRemarks);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load submissions."));
      setSubmissions([]);
    } finally {
      setIsLoadingSubs(false);
    }
  }

  async function handleReviewSubmit(submission) {
    const remarks = String(remarkInputs[submission._id] || "").trim();
    if (!remarks) {
      setError("Enter review remarks before saving.");
      return;
    }

    setReviewingId(submission._id);
    setError("");
    setSuccess("");

    try {
      const res = await api.put(
        `/assignments/submissions/${submission._id}/review`,
        { remarks }
      );
      setSubmissions((prev) =>
        prev.map((s) => (s._id === submission._id ? res.data : s))
      );
      setSuccess(`Reviewed submission from ${submission.student?.name || "student"}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save review remarks."));
    } finally {
      setReviewingId("");
    }
  }

  function openStudentSubmitForm(assignment) {
    setOpenSubmitId(assignment._id);
    setSubmitError("");
    setSubmitForm({
      answerText: assignment.mySubmission?.answerText || "",
      link: assignment.mySubmission?.link || "",
    });
  }

  async function handleStudentSubmit(event, assignment) {
    event.preventDefault();
    const answerText = submitForm.answerText.trim();
    const link = submitForm.link.trim();

    if (!answerText && !link) {
      setSubmitError("Enter your answer text or provide a submission link.");
      return;
    }
    if (link && !/^https?:\/\/\S+$/i.test(link)) {
      setSubmitError("Link must start with http:// or https://");
      return;
    }

    setIsSubmittingWork(true);
    setSubmitError("");
    setError("");
    setSuccess("");

    try {
      const res = await api.post(`/assignments/${assignment._id}/submit`, {
        answerText,
        link,
      });
      setAssignments((prev) =>
        prev.map((a) =>
          a._id === assignment._id ? { ...a, mySubmission: res.data } : a
        )
      );
      setOpenSubmitId("");
      setSuccess(`Submitted "${assignment.title}".`);
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Failed to submit assignment."));
    } finally {
      setIsSubmittingWork(false);
    }
  }

  const filterSubjects = isStudent
    ? Array.from(
        new Map(
          assignments
            .filter((a) => a.subject)
            .map((a) => [a.subject._id, a.subject])
        ).values()
      )
    : subjects;

  const filteredAssignments = assignments.filter(
    (a) => !subjectFilter || a.subject?._id === subjectFilter
  );

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Assignments</h1>
          <p>
            {isFaculty
              ? "Create assignments for your assigned subjects and review student submissions."
              : isAdmin
                ? "View assignments and student submission progress across all subjects."
                : "View coursework for your semester, submit work online, and read faculty remarks."}
          </p>
        </div>

        {isFaculty && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingId("");
              setFormData({
                ...EMPTY_FORM,
                subject: subjects[0]?._id || "",
                dueDate: today,
              });
              setFormErrors({});
              setShowForm(true);
              setError("");
              setSuccess("");
            }}
          >
            + Create assignment
          </button>
        )}
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading assignments...</div>
      )}
      {isSubmittingForm && (
        <div className="alert alert-info">Saving assignment...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting assignment...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isFaculty && showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSaveAssignment}
          noValidate
        >
          <div className="sheet-header">
            <h2>{editingId ? "Edit assignment" : "Create assignment"}</h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId("");
              }}
              disabled={isSubmittingForm}
            >
              Close
            </button>
          </div>

          {subjects.length === 0 ? (
            <EmptyState
              title="No subjects assigned to you"
              description="Assignments can only be created for subjects assigned to your faculty profile. Ask an administrator to assign your subjects first."
              actionLabel="View subjects"
              actionTo="/subjects"
            />
          ) : (
            <>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="assign-title">Title</label>
                  <input
                    id="assign-title"
                    type="text"
                    className={formErrors.title ? "input-invalid" : ""}
                    value={formData.title}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }));
                      if (formErrors.title) {
                        setFormErrors((prev) => ({ ...prev, title: "" }));
                      }
                    }}
                    placeholder="e.g. REST API Design Lab"
                  />
                  {formErrors.title && (
                    <span className="field-error">{formErrors.title}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="assign-subject">Subject</label>
                  <select
                    id="assign-subject"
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
                        {s.code} — {s.name} ({s.department}, Sem {s.semester})
                      </option>
                    ))}
                  </select>
                  {formErrors.subject && (
                    <span className="field-error">{formErrors.subject}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="assign-due">Due date</label>
                  <input
                    id="assign-due"
                    type="date"
                    className={formErrors.dueDate ? "input-invalid" : ""}
                    value={formData.dueDate}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        dueDate: e.target.value,
                      }));
                      if (formErrors.dueDate) {
                        setFormErrors((prev) => ({ ...prev, dueDate: "" }));
                      }
                    }}
                  />
                  {formErrors.dueDate && (
                    <span className="field-error">{formErrors.dueDate}</span>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ marginTop: "0.85rem" }}>
                <label htmlFor="assign-desc">Instructions / description</label>
                <textarea
                  id="assign-desc"
                  rows="3"
                  className={formErrors.description ? "input-invalid" : ""}
                  value={formData.description}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }));
                    if (formErrors.description) {
                      setFormErrors((prev) => ({ ...prev, description: "" }));
                    }
                  }}
                  placeholder="Describe requirements and expected submission format..."
                />
                {formErrors.description && (
                  <span className="field-error">{formErrors.description}</span>
                )}
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmittingForm}
                >
                  {isSubmittingForm
                    ? "Saving..."
                    : editingId
                      ? "Update assignment"
                      : "Publish assignment"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId("");
                  }}
                  disabled={isSubmittingForm}
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </form>
      )}

      <section className="sheet">
        <div className="table-toolbar">
          <h2>
            {isStudent
              ? `Your assignments (${filteredAssignments.length})`
              : `Assignments (${filteredAssignments.length})`}
          </h2>
          {filterSubjects.length > 0 && (
            <div className="filter-controls">
              <select
                className="filter-select"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter assignments by subject"
              >
                <option value="">All subjects</option>
                {filterSubjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {filteredAssignments.length === 0 ? (
          subjectFilter ? (
            <EmptyState
              title="No assignments for this subject"
              description="Clear the subject filter to view assignments across all your courses."
              actionLabel="Clear filter"
              onAction={() => setSubjectFilter("")}
            />
          ) : (
            <EmptyState
              title="No assignments posted yet"
              description={
                isFaculty
                  ? "Assignments you create for your subjects appear here so students can submit work."
                  : isAdmin
                    ? "Assignments posted by faculty across departments appear here."
                    : "Assignments for your department and semester appear here once posted by your faculty."
              }
              actionLabel={isFaculty ? "+ Create assignment" : undefined}
              onAction={
                isFaculty
                  ? () => {
                      setEditingId("");
                      setFormData({
                        ...EMPTY_FORM,
                        subject: subjects[0]?._id || "",
                        dueDate: today,
                      });
                      setFormErrors({});
                      setShowForm(true);
                    }
                  : undefined
              }
            />
          )
        ) : (
          <div className="assignments-list">
            {filteredAssignments.map((assignment) => {
              const dueBadge = getDueBadge(assignment.dueDate, today);
              const mySub = assignment.mySubmission;
              const canResubmit = !mySub || today <= assignment.dueDate;
              const isSubmitOpen = openSubmitId === assignment._id;

              return (
                <article key={assignment._id} className="assignment-card">
                  <div className="assignment-card-head">
                    <div>
                      <div className="assignment-badges">
                        <span className="badge tone-teal">
                          {assignment.subject?.code}
                        </span>
                        {dueBadge && (
                          <span className={dueBadge.className}>
                            {dueBadge.label}
                          </span>
                        )}
                        {isStudent && mySub && (
                          <span
                            className={`badge ${
                              mySub.status === "reviewed"
                                ? "badge-success"
                                : "badge-info"
                            }`}
                          >
                            {mySub.status === "reviewed"
                              ? "Reviewed"
                              : "Submitted"}
                          </span>
                        )}
                        {isStudent && mySub?.isLate && (
                          <span className="badge badge-danger">Late</span>
                        )}
                      </div>
                      <h3 className="assignment-title">{assignment.title}</h3>
                      <p className="muted-text" style={{ margin: 0 }}>
                        {assignment.subject?.name} · {assignment.subject?.department}{" "}
                        (Sem {assignment.subject?.semester}) · Due{" "}
                        <span className="col-mono">{assignment.dueDate}</span>
                      </p>
                    </div>

                    <div className="actions-cell">
                      {(isFaculty || isAdmin) && (
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => openSubmissions(assignment)}
                        >
                          Submissions ({assignment.submissionCount || 0})
                        </button>
                      )}
                      {isFaculty && (
                        <>
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => {
                              setEditingId(assignment._id);
                              setFormData({
                                title: assignment.title,
                                subject: assignment.subject?._id || "",
                                dueDate: assignment.dueDate,
                                description: assignment.description,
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
                            onClick={() => handleDeleteAssignment(assignment)}
                            disabled={deletingId === assignment._id}
                          >
                            Delete
                          </button>
                        </>
                      )}
                      {isStudent && (
                        <button
                          type="button"
                          className="btn btn-small btn-primary"
                          disabled={!canResubmit}
                          onClick={() =>
                            isSubmitOpen
                              ? setOpenSubmitId("")
                              : openStudentSubmitForm(assignment)
                          }
                        >
                          {isSubmitOpen
                            ? "Close"
                            : mySub
                              ? canResubmit
                                ? "Update submission"
                                : "Past due"
                              : "Submit work"}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="assignment-desc">{assignment.description}</p>

                  {isStudent && mySub && !isSubmitOpen && (
                    <div className="assignment-submission-box">
                      <div>
                        <strong>Your submission:</strong>{" "}
                        {mySub.answerText && <span>{mySub.answerText}</span>}
                        {mySub.link && (
                          <span>
                            {mySub.answerText ? " · " : ""}
                            <a
                              href={mySub.link}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {mySub.link}
                            </a>
                          </span>
                        )}
                      </div>
                      {mySub.remarks && (
                        <div style={{ marginTop: "0.35rem" }}>
                          <strong>Faculty remarks:</strong> {mySub.remarks}
                        </div>
                      )}
                    </div>
                  )}

                  {isStudent && isSubmitOpen && (
                    <form
                      className="assignment-submit-form"
                      onSubmit={(e) => handleStudentSubmit(e, assignment)}
                      noValidate
                    >
                      {submitError && (
                        <div className="alert alert-error">{submitError}</div>
                      )}
                      <div className="form-group">
                        <label htmlFor={`ans-${assignment._id}`}>
                          Answer text
                        </label>
                        <textarea
                          id={`ans-${assignment._id}`}
                          rows="3"
                          value={submitForm.answerText}
                          onChange={(e) =>
                            setSubmitForm((prev) => ({
                              ...prev,
                              answerText: e.target.value,
                            }))
                          }
                          placeholder="Write your solution or summary here..."
                        />
                      </div>
                      <div
                        className="form-group"
                        style={{ marginTop: "0.75rem" }}
                      >
                        <label htmlFor={`link-${assignment._id}`}>
                          Or submission link (optional, https://...)
                        </label>
                        <input
                          id={`link-${assignment._id}`}
                          type="url"
                          value={submitForm.link}
                          onChange={(e) =>
                            setSubmitForm((prev) => ({
                              ...prev,
                              link: e.target.value,
                            }))
                          }
                          placeholder="https://github.com/..."
                        />
                      </div>
                      <div className="form-actions">
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={isSubmittingWork}
                        >
                          {isSubmittingWork
                            ? "Submitting..."
                            : mySub
                              ? "Save updated submission"
                              : "Submit assignment"}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {(isFaculty || isAdmin) && activeAssignment && (
        <section className="sheet sheet-official">
          <div className="sheet-header">
            <h2>Submissions — {activeAssignment.title}</h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={() => {
                setActiveAssignment(null);
                setSubmissions([]);
              }}
            >
              Close
            </button>
          </div>

          {isLoadingSubs ? (
            <div className="alert alert-info">Loading submissions...</div>
          ) : submissions.length === 0 ? (
            <EmptyState
              title="No submissions yet"
              description="Student answers and links will appear here as soon as students in this class submit their work."
            />
          ) : (
            <div className="table-wrapper">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student</th>
                    <th>Answer / Link</th>
                    <th>Timing</th>
                    <th>Status</th>
                    {isFaculty && <th>Review remarks</th>}
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((sub) => (
                    <tr key={sub._id}>
                      <td className="col-mono">
                        {sub.student?.rollNo || "—"}
                      </td>
                      <td>{sub.student?.name || "—"}</td>
                      <td>
                        {sub.answerText && <div>{sub.answerText}</div>}
                        {sub.link && (
                          <a
                            href={sub.link}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {sub.link}
                          </a>
                        )}
                      </td>
                      <td>
                        {sub.isLate ? (
                          <span className="badge badge-danger">Late</span>
                        ) : (
                          <span className="badge badge-success">On time</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            sub.status === "reviewed"
                              ? "badge-success"
                              : "badge-info"
                          }`}
                        >
                          {sub.status}
                        </span>
                        {!isFaculty && sub.remarks && (
                          <div className="muted-text">{sub.remarks}</div>
                        )}
                      </td>
                      {isFaculty && (
                        <td>
                          <div className="actions-cell">
                            <input
                              type="text"
                              aria-label={`Remarks for ${sub.student?.name || "student"}`}
                              value={remarkInputs[sub._id] ?? ""}
                              onChange={(e) =>
                                setRemarkInputs((prev) => ({
                                  ...prev,
                                  [sub._id]: e.target.value,
                                }))
                              }
                              placeholder="Enter remarks..."
                              style={{ minWidth: "160px" }}
                            />
                            <button
                              type="button"
                              className="btn btn-small btn-primary"
                              onClick={() => handleReviewSubmit(sub)}
                              disabled={reviewingId === sub._id}
                            >
                              {reviewingId === sub._id ? "Saving..." : "Save"}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Assignments;
