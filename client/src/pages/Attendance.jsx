import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { downloadCsv } from "../utils/csvExport";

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

function Attendance() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";

  const [activeTab, setActiveTab] = useState("mark");

  // Master data for dropdowns and matching students
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  // Mark / Edit attendance state
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [date, setDate] = useState(getTodayDateString);
  const [markedBy, setMarkedBy] = useState("");
  const [attendanceMap, setAttendanceMap] = useState({});
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Class summary & Student view state
  const [classSummary, setClassSummary] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(() =>
    user?.role === "student" ? user.profile || "" : ""
  );
  const [studentSummary, setStudentSummary] = useState(null);

  // Loading & feedback state
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingStudent, setIsLoadingStudent] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load subjects and students once for Admin / Faculty
  useEffect(() => {
    if (isStudent) return;

    async function loadInitialData() {
      setIsLoadingMeta(true);
      setError("");
      try {
        const [subjectsRes, studentsRes] = await Promise.all([
          api.get("/subjects"),
          api.get("/students"),
        ]);
        const subjectList = Array.isArray(subjectsRes.data) ? subjectsRes.data : [];
        const studentList = Array.isArray(studentsRes.data) ? studentsRes.data : [];
        setSubjects(subjectList);
        setStudents(studentList);

        if (subjectList.length > 0) {
          setSelectedSubjectId(subjectList[0]._id);
          setMarkedBy(subjectList[0].facultyName || "");
        }
        if (studentList.length > 0) {
          setSelectedStudentId(studentList[0]._id);
        }
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load subjects and students."));
      } finally {
        setIsLoadingMeta(false);
      }
    }

    loadInitialData();
  }, [isStudent]);

  const selectedSubject = subjects.find((s) => s._id === selectedSubjectId) || null;

  // Students belonging to the selected subject's department and semester
  const matchingStudents = selectedSubject
    ? students.filter(
        (st) =>
          st.department === selectedSubject.department &&
          Number(st.semester) === Number(selectedSubject.semester)
      )
    : [];

  // Load existing attendance sheet (for subject + date) and class summary whenever selection changes
  useEffect(() => {
    if (!selectedSubjectId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let cancelled = false;

    async function loadSubjectAttendance() {
      setIsLoadingSheet(true);
      setError("");
      try {
        const [sheetRes, summaryRes] = await Promise.all([
          api.get(`/attendance?subject=${selectedSubjectId}&date=${date}`),
          api.get(`/attendance/summary?subject=${selectedSubjectId}`),
        ]);

        if (cancelled) return;

        const existingSheet = Array.isArray(sheetRes.data) ? sheetRes.data[0] : null;
        const subjectObj = subjects.find((s) => s._id === selectedSubjectId);
        const classStudents = subjectObj
          ? students.filter(
              (st) =>
                st.department === subjectObj.department &&
                Number(st.semester) === Number(subjectObj.semester)
            )
          : [];

        const nextMap = {};
        for (const st of classStudents) {
          nextMap[st._id] = "present";
        }

        if (existingSheet) {
          for (const rec of existingSheet.records || []) {
            const studId = rec.student?._id || rec.student;
            if (studId) {
              nextMap[studId] = rec.status;
            }
          }
          setIsEditingExisting(true);
          setMarkedBy(existingSheet.markedBy || subjectObj?.facultyName || "");
        } else {
          setIsEditingExisting(false);
          setMarkedBy(subjectObj?.facultyName || "");
        }

        setAttendanceMap(nextMap);
        setClassSummary(summaryRes.data);
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load attendance data."));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSheet(false);
        }
      }
    }

    loadSubjectAttendance();
    return () => {
      cancelled = true;
    };
  }, [selectedSubjectId, date, subjects, students]);

  // Load per-student attendance percentages when selected student changes
  useEffect(() => {
    if (!selectedStudentId) return;
    let cancelled = false;

    async function loadStudentSummary() {
      setIsLoadingStudent(true);
      setError("");
      try {
        const res = await api.get(`/attendance/student/${selectedStudentId}`);
        if (!cancelled) {
          setStudentSummary(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load student attendance."));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingStudent(false);
        }
      }
    }

    loadStudentSummary();
    return () => {
      cancelled = true;
    };
  }, [selectedStudentId]);

  function handleStatusChange(studentId, status) {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  }

  function handleMarkAll(status) {
    const nextMap = {};
    for (const st of matchingStudents) {
      nextMap[st._id] = status;
    }
    setAttendanceMap(nextMap);
  }

  async function handleSaveAttendance(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!selectedSubjectId) {
      nextErrors.subject = "Please select a subject.";
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = "Please select a valid date.";
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (matchingStudents.length === 0) {
      setError("No students enrolled in this subject's department and semester.");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const records = matchingStudents.map((st) => ({
        student: st._id,
        status: attendanceMap[st._id] === "absent" ? "absent" : "present",
      }));

      await api.post("/attendance", {
        subject: selectedSubjectId,
        date,
        records,
        markedBy: markedBy.trim(),
      });

      setIsEditingExisting(true);
      setSuccess(
        isEditingExisting
          ? "Attendance updated successfully."
          : "Attendance saved successfully."
      );

      // Refresh both class and student summaries so percentages update immediately
      const [summaryRes, studentRes] = await Promise.all([
        api.get(`/attendance/summary?subject=${selectedSubjectId}`),
        selectedStudentId
          ? api.get(`/attendance/student/${selectedStudentId}`)
          : Promise.resolve(null),
      ]);
      setClassSummary(summaryRes.data);
      if (studentRes) {
        setStudentSummary(studentRes.data);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save attendance."));
    } finally {
      setIsSaving(false);
    }
  }

  const effectiveTab = isStudent ? "student" : activeTab;

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>Attendance</h1>
        <p>
          {isStudent
            ? "View your per-subject attendance percentages and warnings."
            : "Mark daily attendance, review class summaries, and track per-subject attendance percentages."}
        </p>
      </div>

      {!isStudent && (
        <div className="tab-bar" role="tablist" aria-label="Attendance views">
          <button
            type="button"
            className={activeTab === "mark" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("mark")}
          >
            Mark / Edit Attendance
          </button>
          <button
            type="button"
            className={activeTab === "summary" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("summary")}
          >
            Class Summary
          </button>
          <button
            type="button"
            className={activeTab === "student" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("student")}
          >
            Student View
          </button>
        </div>
      )}

      {(isLoadingMeta || isLoadingSheet || isSaving || isLoadingStudent) && (
        <div className="alert alert-info">
          {isSaving ? "Saving attendance..." : "Loading attendance data..."}
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isStudent && !user?.profile && (
        <section className="card">
          <p className="empty-state">
            Your login account is not linked to a student profile yet. Ask an
            Admin to link your account on the Users page.
          </p>
        </section>
      )}

      {effectiveTab === "mark" && (
        <form className="card" onSubmit={handleSaveAttendance} noValidate>
          <div className="card-header">
            <h2>
              {isEditingExisting ? "Edit Attendance Sheet" : "Mark Attendance"}
            </h2>
            {isEditingExisting && (
              <span className="badge badge-info">Existing record loaded</span>
            )}
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="att-subject">Subject</label>
              <select
                id="att-subject"
                className="filter-select"
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setFormErrors((prev) => ({ ...prev, subject: "" }));
                  setSuccess("");
                }}
              >
                <option value="">Select Subject</option>
                {subjects.map((subj) => (
                  <option key={subj._id} value={subj._id}>
                    {subj.code} - {subj.name} ({subj.department}, Sem {subj.semester})
                  </option>
                ))}
              </select>
              {formErrors.subject && (
                <span className="field-error">{formErrors.subject}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="att-date">Date</label>
              <input
                id="att-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setFormErrors((prev) => ({ ...prev, date: "" }));
                  setSuccess("");
                }}
              />
              {formErrors.date && (
                <span className="field-error">{formErrors.date}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="att-markedby">Marked By</label>
              <input
                id="att-markedby"
                type="text"
                value={markedBy}
                onChange={(e) => setMarkedBy(e.target.value)}
                placeholder="e.g. Dr. Meera Nair"
              />
            </div>
          </div>

          {selectedSubject && (
            <div className="attendance-actions-bar">
              <span className="muted-text">
                Showing {matchingStudents.length} student(s) in{" "}
                <strong>{selectedSubject.department}</strong>, Semester{" "}
                <strong>{selectedSubject.semester}</strong>
              </span>
              {matchingStudents.length > 0 && (
                <div className="actions-cell">
                  <button
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={() => handleMarkAll("present")}
                  >
                    Mark All Present
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={() => handleMarkAll("absent")}
                  >
                    Mark All Absent
                  </button>
                </div>
              )}
            </div>
          )}

          {matchingStudents.length === 0 ? (
            <p className="empty-state">
              {subjects.length === 0
                ? "Add a subject first on the Subjects page."
                : "No students match this subject's department and semester."}
            </p>
          ) : (
            <>
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Name</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matchingStudents.map((student) => {
                      const status = attendanceMap[student._id] || "present";
                      return (
                        <tr key={student._id}>
                          <td>{student.rollNo}</td>
                          <td>{student.name}</td>
                          <td>
                            <div className="status-toggle">
                              <label className="radio-label">
                                <input
                                  type="radio"
                                  name={`status-${student._id}`}
                                  checked={status === "present"}
                                  onChange={() =>
                                    handleStatusChange(student._id, "present")
                                  }
                                />
                                Present
                              </label>
                              <label className="radio-label">
                                <input
                                  type="radio"
                                  name={`status-${student._id}`}
                                  checked={status === "absent"}
                                  onChange={() =>
                                    handleStatusChange(student._id, "absent")
                                  }
                                />
                                Absent
                              </label>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSaving}
                >
                  {isSaving
                    ? "Saving..."
                    : isEditingExisting
                      ? "Update Attendance"
                      : "Save Attendance"}
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {effectiveTab === "summary" && (
        <section className="card">
          <div className="table-toolbar">
            <h2>Class Attendance Summary</h2>
            <div className="filter-controls">
              <select
                className="filter-select"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                aria-label="Select subject for class summary"
              >
                <option value="">Select Subject</option>
                {subjects.map((subj) => (
                  <option key={subj._id} value={subj._id}>
                    {subj.code} - {subj.name}
                  </option>
                ))}
              </select>
              {classSummary && classSummary.students.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    downloadCsv(
                      `attendance_${classSummary.subject?.code || "class"}.csv`,
                      [
                        "Roll No",
                        "Student Name",
                        "Present",
                        "Absent",
                        "Total Classes",
                        "Percentage",
                        "Status",
                      ],
                      classSummary.students.map((row) => [
                        row.student.rollNo,
                        row.student.name,
                        row.presentClasses,
                        row.absentClasses,
                        row.totalClasses,
                        `${row.percentage}%`,
                        row.isLow
                          ? `Below ${classSummary.threshold}%`
                          : "Good",
                      ])
                    )
                  }
                >
                  Export CSV
                </button>
              )}
            </div>
          </div>

          {!classSummary || classSummary.students.length === 0 ? (
            <p className="empty-state">
              No attendance sessions recorded for this subject yet.
            </p>
          ) : (
            <>
              <p className="muted-text">
                Total sessions recorded: <strong>{classSummary.totalSessions}</strong>{" "}
                (Warning threshold: below {classSummary.threshold}%)
              </p>
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Student Name</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Total Classes</th>
                      <th>Percentage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classSummary.students.map((row) => (
                      <tr
                        key={row.student._id}
                        className={row.isLow ? "row-low-attendance" : ""}
                      >
                        <td>{row.student.rollNo}</td>
                        <td>{row.student.name}</td>
                        <td>{row.presentClasses}</td>
                        <td>{row.absentClasses}</td>
                        <td>{row.totalClasses}</td>
                        <td>{row.percentage}%</td>
                        <td>
                          <span
                            className={
                              row.isLow ? "badge badge-danger" : "badge badge-success"
                            }
                          >
                            {row.isLow
                              ? `Below ${classSummary.threshold}%`
                              : "Good"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {effectiveTab === "student" && (!isStudent || user?.profile) && (
        <section className="card">
          <div className="table-toolbar">
            <h2>
              {isStudent ? "My Attendance Report" : "Student Attendance Report"}
            </h2>
            <div className="filter-controls">
              {!isStudent && (
                <select
                  className="filter-select"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  aria-label="Select student for attendance report"
                >
                  <option value="">Select Student</option>
                  {students.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.rollNo} - {st.name}
                    </option>
                  ))}
                </select>
              )}
              {studentSummary && studentSummary.summary.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    downloadCsv(
                      `attendance_${studentSummary.student.rollNo}.csv`,
                      [
                        "Code",
                        "Subject",
                        "Present",
                        "Absent",
                        "Total Classes",
                        "Percentage",
                        "Status",
                      ],
                      studentSummary.summary.map((row) => [
                        row.subject.code,
                        row.subject.name,
                        row.presentClasses,
                        row.absentClasses,
                        row.totalClasses,
                        `${row.percentage}%`,
                        row.isLow
                          ? `Below ${studentSummary.threshold}%`
                          : "Good",
                      ])
                    )
                  }
                >
                  Export CSV
                </button>
              )}
            </div>
          </div>

          {!studentSummary || studentSummary.summary.length === 0 ? (
            <p className="empty-state">
              No attendance records found for the selected student.
            </p>
          ) : (
            <>
              <p className="muted-text">
                {studentSummary.student.name} ({studentSummary.student.rollNo}) —{" "}
                {studentSummary.student.department}, Semester{" "}
                {studentSummary.student.semester} (Minimum required:{" "}
                {studentSummary.threshold}%)
              </p>
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Total Classes</th>
                      <th>Percentage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentSummary.summary.map((row) => (
                      <tr
                        key={row.subject._id}
                        className={row.isLow ? "row-low-attendance" : ""}
                      >
                        <td>{row.subject.code}</td>
                        <td>{row.subject.name}</td>
                        <td>{row.presentClasses}</td>
                        <td>{row.absentClasses}</td>
                        <td>{row.totalClasses}</td>
                        <td>{row.percentage}%</td>
                        <td>
                          <span
                            className={
                              row.isLow ? "badge badge-danger" : "badge badge-success"
                            }
                          >
                            {row.isLow
                              ? `Below ${studentSummary.threshold}%`
                              : "Good"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default Attendance;
