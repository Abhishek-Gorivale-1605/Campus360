import { useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";
import ExamForm from "../components/ExamForm";

const ISSUED_DATE = new Date().toLocaleDateString();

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

function Exams() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";

  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [studentProfile, setStudentProfile] = useState(null);
  const [editingExam, setEditingExam] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showHallTicket, setShowHallTicket] = useState(false);

  const [departmentFilter, setDepartmentFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [upcomingOnly, setUpcomingOnly] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function fetchExamsAndSubjects() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const requests = [api.get("/exams"), api.get("/subjects")];
        if (isStudent && user?.profile) {
          requests.push(api.get(`/students/${user.profile}`));
        }
        const [examsRes, subjectsRes, studentRes] = await Promise.all(requests);
        const examList = Array.isArray(examsRes.data) ? examsRes.data : [];
        const subjectList = Array.isArray(subjectsRes.data)
          ? subjectsRes.data
          : [];
        setExams(examList);
        setSubjects(subjectList);
        if (studentRes?.data) {
          setStudentProfile(studentRes.data);
          setDepartmentFilter(studentRes.data.department || "");
          setSemesterFilter(String(studentRes.data.semester || ""));
        }
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load exams."));
      } finally {
        setIsLoading(false);
      }
    }

    fetchExamsAndSubjects();
  }, [isStudent, user?.profile]);

  async function handleFormSubmit(formValues) {
    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (editingExam) {
        const response = await api.put(`/exams/${editingExam._id}`, formValues);
        setExams((prev) =>
          prev.map((item) =>
            item._id === editingExam._id ? response.data : item
          )
        );
        setEditingExam(null);
        setShowForm(false);
        setSuccess("Exam saved.");
      } else {
        const response = await api.post("/exams", formValues);
        setExams((prev) =>
          [...prev, response.data].sort((a, b) =>
            `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
          )
        );
        setShowForm(false);
        setSuccess("Exam saved.");
      }
      return true;
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingExam ? "Failed to update exam." : "Failed to schedule exam."
        )
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(exam) {
    const confirmed = window.confirm(
      `Delete exam "${exam.title}" (${exam.subject?.code || ""})? This also removes its marks records.`
    );
    if (!confirmed) return;

    setDeletingId(exam._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/exams/${exam._id}`);
      setExams((prev) => prev.filter((item) => item._id !== exam._id));

      if (editingExam && editingExam._id === exam._id) {
        setEditingExam(null);
        setShowForm(false);
      }
      setSuccess("Exam deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete exam."));
    } finally {
      setDeletingId(null);
    }
  }

  const departments = Array.from(
    new Set(subjects.map((s) => s.department).filter(Boolean))
  ).sort();

  const today = getTodayDateString();
  const filteredExams = exams.filter((exam) => {
    const matchesDept =
      !departmentFilter || exam.subject?.department === departmentFilter;
    const matchesSem =
      !semesterFilter || String(exam.subject?.semester) === semesterFilter;
    const matchesUpcoming = !upcomingOnly || exam.date >= today;
    return matchesDept && matchesSem && matchesUpcoming;
  });

  return (
    <div>
      <div className="page-header no-print">
        <div className="page-header-copy">
          <h1>Examinations</h1>
          <p>
            {isAdmin
              ? "Schedule examinations, manage timetables, and generate hall tickets."
              : "View examination schedules and print your hall ticket."}
          </p>
        </div>
        <div className="actions-cell">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowHallTicket((prev) => !prev)}
          >
            {showHallTicket ? "Hide hall ticket" : "Hall ticket"}
          </button>
          {isAdmin && !showForm && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingExam(null);
                setShowForm(true);
                setError("");
              }}
            >
              + Schedule exam
            </button>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading examination timetable...</div>
      )}
      {isSubmitting && (
        <div className="alert alert-info">Saving examination...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting examination...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && showForm && (
        <div className={showHallTicket ? "no-print" : ""}>
          <ExamForm
            key={editingExam ? editingExam._id : "add"}
            subjects={subjects}
            initialData={editingExam}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setEditingExam(null);
              setShowForm(false);
            }}
            isSubmitting={isSubmitting}
          />
        </div>
      )}

      {showHallTicket && (
        <section className="sheet sheet-official printable-report">
          <div className="table-toolbar no-print">
            <h2>Examination hall ticket</h2>
            <div className="filter-controls">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.print()}
              >
                Print hall ticket
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowHallTicket(false)}
              >
                Close
              </button>
            </div>
          </div>

          {filteredExams.length === 0 ? (
            <EmptyState
              title="No hall ticket entries yet"
              description={
                departmentFilter || semesterFilter || upcomingOnly
                  ? "No exams match the active filters. Clear filters to show your scheduled examinations."
                  : "Examination hall ticket schedules appear here once published by the examination office."
              }
              actionLabel={
                departmentFilter || semesterFilter || upcomingOnly
                  ? "Clear filters"
                  : undefined
              }
              onAction={() => {
                setDepartmentFilter("");
                setSemesterFilter("");
                setUpcomingOnly(false);
              }}
            />
          ) : (
            <div className="document-frame">
              <div className="document-masthead">
                <div className="document-title-group">
                  <svg
                    className="document-seal"
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path
                      d="M22 10v6M2 10l10-5 10 5-10 5z"
                      transform="scale(0.55) translate(9.5, 9.5)"
                    />
                  </svg>
                  <div>
                    <h3
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "1.25rem",
                        color: "var(--accent-cobalt)",
                      }}
                    >
                      Campus360 — Examination Hall Ticket
                    </h3>
                    <div
                      style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}
                    >
                      Office of the Controller of Examinations · Admit Card
                    </div>
                  </div>
                </div>
                <span className="badge badge-neutral">
                  Issued {ISSUED_DATE}
                </span>
              </div>

              {studentProfile ? (
                <div className="document-meta-grid">
                  <div className="document-meta-item">
                    <span>Candidate name</span>
                    <strong>{studentProfile.name}</strong>
                  </div>
                  <div className="document-meta-item">
                    <span>Roll number</span>
                    <strong>{studentProfile.rollNo}</strong>
                  </div>
                  <div className="document-meta-item">
                    <span>Department</span>
                    <strong>{studentProfile.department}</strong>
                  </div>
                  <div className="document-meta-item">
                    <span>Semester</span>
                    <strong>Semester {studentProfile.semester}</strong>
                  </div>
                </div>
              ) : (
                <p className="muted-text">
                  Schedule for {departmentFilter || "All departments"} ·{" "}
                  {semesterFilter
                    ? `Semester ${semesterFilter}`
                    : "All semesters"}
                </p>
              )}

              <div className="table-wrapper">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject name</th>
                      <th>Exam title</th>
                      <th className="col-mono">Date</th>
                      <th className="col-mono">Start time</th>
                      <th className="col-num">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExams.map((exam) => (
                      <tr key={exam._id}>
                        <td className="col-mono">
                          <span className="badge badge-neutral">
                            {exam.subject?.code || "—"}
                          </span>
                        </td>
                        <td>{exam.subject?.name || "—"}</td>
                        <td>{exam.title}</td>
                        <td className="col-mono">{exam.date}</td>
                        <td className="col-mono">{exam.startTime}</td>
                        <td className="col-num">{exam.durationMinutes} min</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="signature-row">
                <span>Student Signature</span>
                <span>Controller of Examinations</span>
              </div>
            </div>
          )}
        </section>
      )}

      <section className={showHallTicket ? "sheet no-print" : "sheet"}>
        <div className="table-toolbar">
          <h2>Examination timetable ({filteredExams.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter exams by department"
            >
              <option value="">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              aria-label="Filter exams by semester"
            >
              <option value="">All semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <label className="radio-label">
              <input
                type="checkbox"
                checked={upcomingOnly}
                onChange={(e) => setUpcomingOnly(e.target.checked)}
              />
              Upcoming only
            </label>
          </div>
        </div>

        {filteredExams.length === 0 ? (
          departmentFilter || semesterFilter || upcomingOnly ? (
            <EmptyState
              title="No examinations match your filters"
              description="Try clearing the department, semester, or upcoming-only filters to view all scheduled exams."
              actionLabel="Clear filters"
              onAction={() => {
                setDepartmentFilter("");
                setSemesterFilter("");
                setUpcomingOnly(false);
              }}
            />
          ) : (
            <EmptyState
              title="No examinations scheduled yet"
              description="Exam dates, timings, and passing marks appear here once published by the examination office."
              actionLabel={isAdmin ? "+ Schedule exam" : undefined}
              onAction={
                isAdmin
                  ? () => {
                      setEditingExam(null);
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
                  <th>Exam</th>
                  <th>Subject</th>
                  <th>Department / Sem</th>
                  <th className="col-mono">Date</th>
                  <th className="col-mono">Time</th>
                  <th className="col-num">Duration</th>
                  <th className="col-num">Pass / Max</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredExams.map((exam) => {
                  const isDeleting = deletingId === exam._id;
                  return (
                    <tr key={exam._id}>
                      <td>{exam.title}</td>
                      <td>
                        {exam.subject ? (
                          <>
                            <span
                              className="badge tone-amber"
                              style={{ marginRight: "0.4rem" }}
                            >
                              {exam.subject.code}
                            </span>
                            {exam.subject.name}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {exam.subject
                          ? `${exam.subject.department} (Sem ${exam.subject.semester})`
                          : "—"}
                      </td>
                      <td className="col-mono">{exam.date}</td>
                      <td className="col-mono">{exam.startTime}</td>
                      <td className="col-num">{exam.durationMinutes} min</td>
                      <td className="col-num">
                        {exam.passMarks} / {exam.maxMarks}
                      </td>
                      {isAdmin && (
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => {
                              setEditingExam(exam);
                              setShowForm(true);
                              setError("");
                            }}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleDelete(exam)}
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

export default Exams;
