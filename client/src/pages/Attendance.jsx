import { useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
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

function isSubjectAssignedToUser(subject, user) {
  if (!user || user.role !== "faculty") return true;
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

  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [date, setDate] = useState(getTodayDateString);
  const [markedBy, setMarkedBy] = useState("");
  const [attendanceMap, setAttendanceMap] = useState({});
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const [classSummary, setClassSummary] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(() =>
    user?.role === "student" ? user.profile || "" : ""
  );
  const [studentSummary, setStudentSummary] = useState(null);

  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingStudent, setIsLoadingStudent] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
        const rawSubjectList = Array.isArray(subjectsRes.data)
          ? subjectsRes.data
          : [];
        const subjectList = rawSubjectList.filter((subj) =>
          isSubjectAssignedToUser(subj, user)
        );
        const studentList = Array.isArray(studentsRes.data)
          ? studentsRes.data
          : [];
        setSubjects(subjectList);
        setStudents(studentList);

        if (subjectList.length > 0) {
          setSelectedSubjectId(subjectList[0]._id);
        }
        setMarkedBy(user?.name || "");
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
  }, [isStudent, user]);

  const selectedSubject =
    subjects.find((s) => s._id === selectedSubjectId) || null;

  const matchingStudents = selectedSubject
    ? students.filter(
        (st) =>
          st.department === selectedSubject.department &&
          Number(st.semester) === Number(selectedSubject.semester)
      )
    : [];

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

        const existingSheet = Array.isArray(sheetRes.data)
          ? sheetRes.data[0]
          : null;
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
          setMarkedBy(existingSheet.markedBy || user?.name || "");
        } else {
          setIsEditingExisting(false);
          setMarkedBy(user?.name || "");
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
  }, [selectedSubjectId, date, subjects, students, user?.name]);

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
      nextErrors.subject = "Select a subject to mark attendance.";
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = "Select a valid date.";
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (matchingStudents.length === 0) {
      setError(
        "No students are enrolled in this subject's department and semester."
      );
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
      });

      setMarkedBy(user?.name || markedBy);
      setIsEditingExisting(true);
      setSuccess("Attendance saved.");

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

  const presentCount = matchingStudents.filter(
    (st) => attendanceMap[st._id] !== "absent"
  ).length;
  const absentCount = matchingStudents.length - presentCount;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Attendance</h1>
          <p>
            {isStudent
              ? "Per-subject attendance register and low-attendance alerts."
              : "Mark daily class attendance, inspect class registers, and check student percentages."}
          </p>
        </div>
      </div>

      {!isStudent && (
        <div className="tab-bar" role="tablist" aria-label="Attendance views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "mark"}
            className={activeTab === "mark" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("mark")}
          >
            Mark attendance
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "summary"}
            className={activeTab === "summary" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("summary")}
          >
            Class summary
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "student"}
            className={activeTab === "student" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("student")}
          >
            Student report
          </button>
        </div>
      )}

      {(isLoadingMeta || isLoadingSheet || isSaving || isLoadingStudent) && (
        <div className="alert alert-info">
          {isSaving ? "Saving attendance..." : "Loading attendance register..."}
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isStudent && !user?.profile && (
        <section className="sheet">
          <EmptyState
            title="Student profile not linked"
            description="Your login account is not linked to a student profile yet. Ask an administrator to link your account on the Users page."
            actionLabel="Open my profile"
            actionTo="/profile"
          />
        </section>
      )}

      {effectiveTab === "mark" && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSaveAttendance}
          noValidate
        >
          <div className="sheet-header">
            <h2>
              {isEditingExisting ? "Edit attendance sheet" : "Mark attendance"}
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
                className={
                  formErrors.subject
                    ? "filter-select input-invalid"
                    : "filter-select"
                }
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setFormErrors((prev) => ({ ...prev, subject: "" }));
                  setSuccess("");
                }}
              >
                <option value="">Select subject</option>
                {subjects.map((subj) => (
                  <option key={subj._id} value={subj._id}>
                    {subj.code} — {subj.name} ({subj.department}, Sem{" "}
                    {subj.semester})
                  </option>
                ))}
              </select>
              {formErrors.subject && (
                <span className="field-error">{formErrors.subject}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="att-date">Session date</label>
              <input
                id="att-date"
                type="date"
                className={formErrors.date ? "input-invalid" : ""}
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
              <label htmlFor="att-markedby">Marked by (signed-in user)</label>
              <input
                id="att-markedby"
                type="text"
                value={markedBy || user?.name || ""}
                readOnly
                title="Recorded automatically from your signed-in account"
              />
            </div>
          </div>

          {selectedSubject && (
            <div className="attendance-actions-bar">
              <div className="attendance-counts">
                <span>
                  <strong>{selectedSubject.department}</strong> · Semester{" "}
                  <strong>{selectedSubject.semester}</strong>
                </span>
                {matchingStudents.length > 0 && (
                  <>
                    <span className="badge badge-success">
                      Present: {presentCount}
                    </span>
                    <span className="badge badge-danger">
                      Absent: {absentCount}
                    </span>
                  </>
                )}
              </div>

              {matchingStudents.length > 0 && (
                <div className="actions-cell">
                  <button
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={() => handleMarkAll("present")}
                  >
                    Mark all present
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={() => handleMarkAll("absent")}
                  >
                    Mark all absent
                  </button>
                </div>
              )}
            </div>
          )}

          {matchingStudents.length === 0 ? (
            subjects.length === 0 ? (
              <EmptyState
                title="No subjects available to mark"
                description="Daily attendance sheets appear once subjects are created and assigned by an administrator."
                actionLabel="View subjects"
                actionTo="/subjects"
              />
            ) : (
              <EmptyState
                title="No students in this class"
                description={`No students are enrolled in ${selectedSubject?.department || "this department"} Semester ${selectedSubject?.semester || ""} yet. An administrator can add students on the Students page.`}
                actionLabel="View students"
                actionTo="/students"
              />
            )
          ) : (
            <>
              <div className="table-wrapper">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Student name</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matchingStudents.map((student) => {
                      const status = attendanceMap[student._id] || "present";
                      return (
                        <tr
                          key={student._id}
                          className={status === "absent" ? "row-absent" : ""}
                        >
                          <td className="col-mono">
                            <span className="badge badge-neutral">
                              {student.rollNo}
                            </span>
                          </td>
                          <td>{student.name}</td>
                          <td>
                            <div
                              className="segmented-group"
                              role="radiogroup"
                              aria-label={`Attendance for ${student.name}`}
                            >
                              <label
                                className={
                                  status === "present"
                                    ? "segment-option selected-present"
                                    : "segment-option"
                                }
                              >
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
                              <label
                                className={
                                  status === "absent"
                                    ? "segment-option selected-absent"
                                    : "segment-option"
                                }
                              >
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

              <div className="sticky-save-bar">
                <span className="muted-text" style={{ marginBottom: 0 }}>
                  {matchingStudents.length} student(s) in register ·{" "}
                  {presentCount} present, {absentCount} absent
                </span>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSaving}
                >
                  {isSaving
                    ? "Saving attendance..."
                    : isEditingExisting
                      ? "Update attendance"
                      : "Save attendance"}
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {effectiveTab === "summary" && (
        <section className="sheet sheet-official">
          <div className="table-toolbar">
            <h2>Class attendance summary</h2>
            <div className="filter-controls">
              <select
                className="filter-select"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                aria-label="Select subject for class summary"
              >
                <option value="">Select subject</option>
                {subjects.map((subj) => (
                  <option key={subj._id} value={subj._id}>
                    {subj.code} — {subj.name}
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
            <EmptyState
              title="No attendance sessions recorded yet"
              description="Class percentages appear here once a teacher records and saves the first attendance sheet for this subject."
              actionLabel="Mark first session"
              onAction={() => setActiveTab("mark")}
            />
          ) : (
            <>
              <p className="muted-text">
                Sessions recorded:{" "}
                <strong>{classSummary.totalSessions}</strong> · Minimum
                threshold: <strong>{classSummary.threshold}%</strong>
              </p>
              <div className="table-wrapper">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Student name</th>
                      <th className="col-num">Present</th>
                      <th className="col-num">Absent</th>
                      <th className="col-num">Total</th>
                      <th className="col-num">Percentage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classSummary.students.map((row) => (
                      <tr
                        key={row.student._id}
                        className={row.isLow ? "row-low-attendance" : ""}
                      >
                        <td className="col-mono">
                          <span className="badge badge-neutral">
                            {row.student.rollNo}
                          </span>
                        </td>
                        <td>{row.student.name}</td>
                        <td className="col-num">{row.presentClasses}</td>
                        <td className="col-num">{row.absentClasses}</td>
                        <td className="col-num">{row.totalClasses}</td>
                        <td className="col-num">{row.percentage}%</td>
                        <td>
                          <span
                            className={
                              row.isLow
                                ? "badge badge-danger"
                                : "badge badge-success"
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
        <section className="sheet sheet-official">
          <div className="table-toolbar">
            <h2>
              {isStudent ? "My attendance register" : "Student attendance report"}
            </h2>
            <div className="filter-controls">
              {!isStudent && (
                <select
                  className="filter-select"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  aria-label="Select student for attendance report"
                >
                  <option value="">Select student</option>
                  {students.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.rollNo} — {st.name}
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
            <EmptyState
              title="No classes marked yet"
              description="No classes marked yet. Attendance appears here after your teacher marks the first class."
              actionLabel={isStudent ? "Open 75% calculator" : undefined}
              actionTo={isStudent ? "/tools" : undefined}
            />
          ) : (
            <>
              <p className="muted-text">
                <strong>{studentSummary.student.name}</strong> (
                {studentSummary.student.rollNo}) ·{" "}
                {studentSummary.student.department}, Semester{" "}
                {studentSummary.student.semester} · Required minimum:{" "}
                <strong>{studentSummary.threshold}%</strong>
              </p>
              <div className="table-wrapper">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject</th>
                      <th className="col-num">Present</th>
                      <th className="col-num">Absent</th>
                      <th className="col-num">Total</th>
                      <th className="col-num">Percentage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentSummary.summary.map((row) => (
                      <tr
                        key={row.subject._id}
                        className={row.isLow ? "row-low-attendance" : ""}
                      >
                        <td className="col-mono">
                          <span className="badge badge-neutral">
                            {row.subject.code}
                          </span>
                        </td>
                        <td>{row.subject.name}</td>
                        <td className="col-num">{row.presentClasses}</td>
                        <td className="col-num">{row.absentClasses}</td>
                        <td className="col-num">{row.totalClasses}</td>
                        <td className="col-num">{row.percentage}%</td>
                        <td>
                          <span
                            className={
                              row.isLow
                                ? "badge badge-danger"
                                : "badge badge-success"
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
