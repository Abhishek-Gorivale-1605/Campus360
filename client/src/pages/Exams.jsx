import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import ExamForm from "../components/ExamForm";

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
        setSuccess(`Loaded ${examList.length} exam(s).`);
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
        setSuccess("Exam updated successfully.");
      } else {
        const response = await api.post("/exams", formValues);
        setExams((prev) =>
          [...prev, response.data].sort((a, b) =>
            `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
          )
        );
        setSuccess("Exam scheduled successfully.");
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
      }
      setSuccess("Exam deleted successfully.");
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
    <div className="students-page">
      <div className="page-header">
        <h1>Exams</h1>
        <p>Schedule examinations and view upcoming exam timetables.</p>
      </div>

      {isLoading && <div className="alert alert-info">Loading exams...</div>}
      {isSubmitting && (
        <div className="alert alert-info">
          {editingExam ? "Updating exam..." : "Scheduling exam..."}
        </div>
      )}
      {deletingId && <div className="alert alert-info">Deleting exam...</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && (
        <div className={showHallTicket ? "no-print" : ""}>
          <ExamForm
            key={editingExam ? editingExam._id : "add"}
            subjects={subjects}
            initialData={editingExam}
            onSubmit={handleFormSubmit}
            onCancel={() => setEditingExam(null)}
            isSubmitting={isSubmitting}
          />
        </div>
      )}

      {showHallTicket && (
        <section className="card printable-report">
          <div className="table-toolbar no-print">
            <h2>Examination Hall Ticket</h2>
            <div className="filter-controls">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.print()}
              >
                Print Hall Ticket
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

          <div className="report-header">
            <h3>Campus360 — Examination Hall Ticket</h3>
            {studentProfile ? (
              <p className="muted-text" style={{ marginBottom: 0 }}>
                <strong>{studentProfile.name}</strong> (Roll No:{" "}
                {studentProfile.rollNo}) • {studentProfile.department}, Semester{" "}
                {studentProfile.semester}
              </p>
            ) : (
              <p className="muted-text" style={{ marginBottom: 0 }}>
                Schedule for {departmentFilter || "All Departments"} •{" "}
                {semesterFilter
                  ? `Semester ${semesterFilter}`
                  : "All Semesters"}
              </p>
            )}
          </div>

          {filteredExams.length === 0 ? (
            <p className="empty-state">
              No exams match the current Hall Ticket filter.
            </p>
          ) : (
            <>
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Subject Code</th>
                      <th>Subject Name</th>
                      <th>Exam Title</th>
                      <th>Date</th>
                      <th>Start Time</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExams.map((exam) => (
                      <tr key={exam._id}>
                        <td>{exam.subject?.code || "—"}</td>
                        <td>{exam.subject?.name || "—"}</td>
                        <td>{exam.title}</td>
                        <td>{exam.date}</td>
                        <td>{exam.startTime}</td>
                        <td>{exam.durationMinutes} min</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="signature-row">
                <span>Student Signature</span>
                <span>Controller of Examinations</span>
              </div>
            </>
          )}
        </section>
      )}

      <section className={showHallTicket ? "card no-print" : "card"}>
        <div className="table-toolbar">
          <h2>Exam Schedule ({filteredExams.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter exams by department"
            >
              <option value="">All Departments</option>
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
              <option value="">All Semesters</option>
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

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowHallTicket((prev) => !prev)}
            >
              {showHallTicket ? "Hide Hall Ticket" : "Hall Ticket"}
            </button>
          </div>
        </div>

        {filteredExams.length === 0 ? (
          <p className="empty-state">
            No exams found. Schedule an exam or adjust your filters.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Subject</th>
                  <th>Dept / Sem</th>
                  <th>Date</th>
                  <th>Start Time</th>
                  <th>Duration</th>
                  <th>Marks (Pass/Max)</th>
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
                        {exam.subject
                          ? `${exam.subject.code} - ${exam.subject.name}`
                          : "—"}
                      </td>
                      <td>
                        {exam.subject
                          ? `${exam.subject.department} (Sem ${exam.subject.semester})`
                          : "—"}
                      </td>
                      <td>{exam.date}</td>
                      <td>{exam.startTime}</td>
                      <td>{exam.durationMinutes} min</td>
                      <td>
                        {exam.passMarks} / {exam.maxMarks}
                      </td>
                      {isAdmin && (
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => setEditingExam(exam)}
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
