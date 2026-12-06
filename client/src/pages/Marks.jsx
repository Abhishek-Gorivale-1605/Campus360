import { useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";
import { downloadCsv } from "../utils/csvExport";

const ISSUED_DATE = new Date().toLocaleDateString();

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

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function Marks() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";

  const [activeTab, setActiveTab] = useState("entry");

  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);

  const [selectedExamId, setSelectedExamId] = useState("");
  const [marksInputs, setMarksInputs] = useState({});
  const [savedResultsMap, setSavedResultsMap] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [savingStudentId, setSavingStudentId] = useState("");

  const [selectedStudentId, setSelectedStudentId] = useState(() =>
    user?.role === "student" ? user.profile || "" : ""
  );
  const [studentReport, setStudentReport] = useState(null);

  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isLoadingMarks, setIsLoadingMarks] = useState(false);
  const [isLoadingStudent, setIsLoadingStudent] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (isStudent) return;

    async function loadMeta() {
      setIsLoadingMeta(true);
      setError("");
      try {
        const [examsRes, studentsRes] = await Promise.all([
          api.get("/exams"),
          api.get("/students"),
        ]);
        const rawExamList = Array.isArray(examsRes.data) ? examsRes.data : [];
        const examList = rawExamList.filter((exam) =>
          isSubjectAssignedToUser(exam.subject, user)
        );
        const studentList = Array.isArray(studentsRes.data)
          ? studentsRes.data
          : [];
        setExams(examList);
        setStudents(studentList);

        if (examList.length > 0) {
          setSelectedExamId(examList[0]._id);
        }
        if (studentList.length > 0) {
          setSelectedStudentId(studentList[0]._id);
        }
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load exams and students."));
      } finally {
        setIsLoadingMeta(false);
      }
    }

    loadMeta();
  }, [isStudent, user]);

  const selectedExam = exams.find((e) => e._id === selectedExamId) || null;

  const matchingStudents = selectedExam?.subject
    ? students.filter(
        (st) =>
          st.department === selectedExam.subject.department &&
          Number(st.semester) === Number(selectedExam.subject.semester)
      )
    : [];

  useEffect(() => {
    if (!selectedExamId) return;
    let cancelled = false;

    async function loadExamMarks() {
      setIsLoadingMarks(true);
      setError("");
      try {
        const res = await api.get(`/marks?exam=${selectedExamId}`);
        if (cancelled) return;

        const list = Array.isArray(res.data) ? res.data : [];
        const nextInputs = {};
        const nextSaved = {};

        for (const item of list) {
          const studId = item.student?._id || item.student;
          if (studId) {
            nextInputs[studId] = String(item.marksObtained);
            nextSaved[studId] = item;
          }
        }

        setMarksInputs(nextInputs);
        setSavedResultsMap(nextSaved);
        setRowErrors({});
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load marks for exam."));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingMarks(false);
        }
      }
    }

    loadExamMarks();
    return () => {
      cancelled = true;
    };
  }, [selectedExamId]);

  useEffect(() => {
    if (!selectedStudentId) return;
    let cancelled = false;

    async function loadStudentResults() {
      setIsLoadingStudent(true);
      setError("");
      try {
        const res = await api.get(`/marks/student/${selectedStudentId}`);
        if (!cancelled) {
          setStudentReport(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load student results."));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingStudent(false);
        }
      }
    }

    loadStudentResults();
    return () => {
      cancelled = true;
    };
  }, [selectedStudentId]);

  function handleMarkInputChange(studentId, value) {
    setMarksInputs((prev) => ({ ...prev, [studentId]: value }));
    if (rowErrors[studentId]) {
      setRowErrors((prev) => ({ ...prev, [studentId]: "" }));
    }
  }

  async function handleSaveStudentMark(student) {
    if (!selectedExam) return;

    const raw = marksInputs[student._id];
    const numeric = Number(raw);

    if (
      raw === undefined ||
      String(raw).trim() === "" ||
      Number.isNaN(numeric)
    ) {
      setRowErrors((prev) => ({
        ...prev,
        [student._id]: "Enter a numeric mark.",
      }));
      return;
    }

    if (numeric < 0 || numeric > selectedExam.maxMarks) {
      setRowErrors((prev) => ({
        ...prev,
        [student._id]: `Enter a value between 0 and ${selectedExam.maxMarks}.`,
      }));
      return;
    }

    setSavingStudentId(student._id);
    setError("");
    setSuccess("");

    try {
      const res = await api.post("/marks", {
        exam: selectedExam._id,
        student: student._id,
        marksObtained: numeric,
      });

      setSavedResultsMap((prev) => ({ ...prev, [student._id]: res.data }));
      setSuccess(
        `Marks saved for ${student.name} (${res.data.grade} · ${res.data.status}).`
      );

      if (selectedStudentId === student._id) {
        const reportRes = await api.get(`/marks/student/${selectedStudentId}`);
        setStudentReport(reportRes.data);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save marks."));
    } finally {
      setSavingStudentId("");
    }
  }

  const effectiveTab = isStudent ? "results" : activeTab;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Marks &amp; Results</h1>
          <p>
            {isStudent
              ? "Official examination results, SGPA summary, and printable report card."
              : "Record examination marks, compute grades, and generate student report cards."}
          </p>
        </div>
      </div>

      {!isStudent && (
        <div className="tab-bar" role="tablist" aria-label="Marks views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "entry"}
            className={activeTab === "entry" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("entry")}
          >
            Marks entry sheet
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "results"}
            className={activeTab === "results" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("results")}
          >
            Student report card
          </button>
        </div>
      )}

      {(isLoadingMeta ||
        isLoadingMarks ||
        savingStudentId ||
        isLoadingStudent) && (
        <div className="alert alert-info">
          {savingStudentId ? "Saving marks..." : "Loading marks data..."}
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

      {effectiveTab === "entry" && (
        <section className="sheet sheet-official">
          <div className="table-toolbar">
            <h2>Enter or update marks</h2>
            <div className="filter-controls">
              <select
                className="filter-select"
                value={selectedExamId}
                onChange={(e) => {
                  setSelectedExamId(e.target.value);
                  setSuccess("");
                }}
                aria-label="Select exam for marks entry"
              >
                <option value="">Select exam</option>
                {exams.map((exam) => (
                  <option key={exam._id} value={exam._id}>
                    {exam.title} — {exam.subject?.code} ({exam.date})
                  </option>
                ))}
              </select>
              {selectedExam && matchingStudents.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    downloadCsv(
                      `marks_${selectedExam.subject?.code || "exam"}_${selectedExam.date}.csv`,
                      [
                        "Roll No",
                        "Student Name",
                        "Marks Obtained",
                        "Max Marks",
                        "Percentage",
                        "Grade",
                        "Result",
                      ],
                      matchingStudents.map((st) => {
                        const saved = savedResultsMap[st._id];
                        return [
                          st.rollNo,
                          st.name,
                          saved ? saved.marksObtained : "",
                          selectedExam.maxMarks,
                          saved ? `${saved.percentage}%` : "",
                          saved ? saved.grade : "",
                          saved ? saved.status : "Not Entered",
                        ];
                      })
                    )
                  }
                >
                  Export CSV
                </button>
              )}
            </div>
          </div>

          {selectedExam && (
            <p className="muted-text">
              Subject:{" "}
              <strong>
                {selectedExam.subject?.code} — {selectedExam.subject?.name}
              </strong>{" "}
              · {selectedExam.subject?.department} (Sem{" "}
              {selectedExam.subject?.semester}) · Passing:{" "}
              <strong>{selectedExam.passMarks}</strong> / Max:{" "}
              <strong>{selectedExam.maxMarks}</strong>
            </p>
          )}

          {matchingStudents.length === 0 ? (
            exams.length === 0 ? (
              <EmptyState
                title="No examinations available for marks entry"
                description="Marks rows appear here once an administrator schedules an examination for your assigned subjects."
                actionLabel="View exams"
                actionTo="/exams"
              />
            ) : (
              <EmptyState
                title="No students match this exam"
                description="Students enrolled in this exam's department and semester appear here once added by an administrator."
                actionLabel="View students"
                actionTo="/students"
              />
            )
          ) : (
            <div className="table-wrapper">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student name</th>
                    <th>Marks (0–{selectedExam?.maxMarks})</th>
                    <th className="col-num">Percentage</th>
                    <th>Grade</th>
                    <th>Result</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {matchingStudents.map((student) => {
                    const saved = savedResultsMap[student._id];
                    const isSavingRow = savingStudentId === student._id;
                    const hasRowError = Boolean(rowErrors[student._id]);

                    return (
                      <tr key={student._id}>
                        <td className="col-mono">
                          <span className="badge badge-neutral">
                            {student.rollNo}
                          </span>
                        </td>
                        <td>{student.name}</td>
                        <td>
                          <div className="marks-input-wrap">
                            <input
                              type="number"
                              min="0"
                              max={selectedExam?.maxMarks}
                              className={
                                hasRowError
                                  ? "marks-input input-invalid"
                                  : "marks-input"
                              }
                              value={marksInputs[student._id] ?? ""}
                              onChange={(e) =>
                                handleMarkInputChange(
                                  student._id,
                                  e.target.value
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleSaveStudentMark(student);
                                }
                              }}
                              aria-label={`Marks for ${student.name}`}
                            />
                            {hasRowError && (
                              <span className="field-error">
                                {rowErrors[student._id]}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="col-num">
                          {saved ? `${saved.percentage}%` : "—"}
                        </td>
                        <td>
                          {saved ? (
                            <span className={`badge grade-${saved.grade}`}>
                              {saved.grade}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {saved ? (
                            <span
                              className={
                                saved.passed
                                  ? "badge badge-success"
                                  : "badge badge-danger"
                              }
                            >
                              {saved.status}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-small btn-primary"
                            onClick={() => handleSaveStudentMark(student)}
                            disabled={isSavingRow}
                          >
                            {isSavingRow
                              ? "Saving..."
                              : saved
                                ? "Update"
                                : "Save"}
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
      )}

      {effectiveTab === "results" && (!isStudent || user?.profile) && (
        <section className="sheet sheet-official printable-report">
          <div className="table-toolbar no-print">
            <h2>{isStudent ? "My report card" : "Student report card"}</h2>
            <div className="filter-controls">
              {!isStudent && (
                <select
                  className="filter-select"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  aria-label="Select student for results"
                >
                  <option value="">Select student</option>
                  {students.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.rollNo} — {st.name}
                    </option>
                  ))}
                </select>
              )}
              {studentReport && studentReport.results.length > 0 && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      downloadCsv(
                        `results_${studentReport.student.rollNo}.csv`,
                        [
                          "Exam",
                          "Subject Code",
                          "Subject Name",
                          "Date",
                          "Marks Obtained",
                          "Max Marks",
                          "Pass Marks",
                          "Percentage",
                          "Grade",
                          "Result",
                        ],
                        studentReport.results.map((res) => [
                          res.exam?.title || "",
                          res.exam?.subject?.code || "",
                          res.exam?.subject?.name || "",
                          res.exam?.date || "",
                          res.marksObtained,
                          res.maxMarks,
                          res.passMarks,
                          `${res.percentage}%`,
                          res.grade,
                          res.status,
                        ])
                      )
                    }
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => window.print()}
                  >
                    Print report card
                  </button>
                </>
              )}
            </div>
          </div>

          {!studentReport || studentReport.results.length === 0 ? (
            <EmptyState
              title="No examination marks published yet"
              description="Subject marks, grades, pass/fail outcomes, and SGPA appear here once your faculty enters marks for a scheduled exam."
              actionLabel={isStudent ? "Estimate SGPA" : undefined}
              actionTo={isStudent ? "/tools" : undefined}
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
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" transform="scale(0.55) translate(9.5, 9.5)" />
                  </svg>
                  <div>
                    <h3
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "1.25rem",
                        color: "var(--accent-cobalt)",
                      }}
                    >
                      Campus360 — Academic Report Card
                    </h3>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      Office of the Controller of Examinations · Official Grade Transcript
                    </div>
                  </div>
                </div>
                <span className="badge badge-neutral">
                  Issued {ISSUED_DATE}
                </span>
              </div>

              <div className="document-meta-grid">
                <div className="document-meta-item">
                  <span>Student name</span>
                  <strong>{studentReport.student.name}</strong>
                </div>
                <div className="document-meta-item">
                  <span>Roll number</span>
                  <strong>{studentReport.student.rollNo}</strong>
                </div>
                <div className="document-meta-item">
                  <span>Department</span>
                  <strong>{studentReport.student.department}</strong>
                </div>
                <div className="document-meta-item">
                  <span>Semester</span>
                  <strong>Semester {studentReport.student.semester}</strong>
                </div>
              </div>

              <div className="summary-grid">
                <div className="summary-box">
                  <span className="summary-label">Total marks</span>
                  <strong>
                    {studentReport.summary.totalObtained} /{" "}
                    {studentReport.summary.totalMaxMarks}
                  </strong>
                </div>
                <div className="summary-box">
                  <span className="summary-label">Overall percentage</span>
                  <strong>{studentReport.summary.overallPercentage}%</strong>
                </div>
                <div className="summary-box">
                  <span className="summary-label">SGPA / Grade</span>
                  <strong>
                    {studentReport.summary.sgpa} ({studentReport.summary.grade})
                  </strong>
                </div>
                <div className="summary-box">
                  <span className="summary-label">Overall result</span>
                  <span
                    className={
                      studentReport.summary.overallStatus === "Pass"
                        ? "badge badge-success"
                        : "badge badge-danger"
                    }
                  >
                    {studentReport.summary.overallStatus}
                  </span>
                </div>
              </div>

              <div className="table-wrapper">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Subject</th>
                      <th className="col-mono">Date</th>
                      <th className="col-num">Marks</th>
                      <th className="col-num">Percentage</th>
                      <th>Grade</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentReport.results.map((res) => (
                      <tr key={res._id}>
                        <td>{res.exam?.title}</td>
                        <td>
                          {res.exam?.subject
                            ? `${res.exam.subject.code} — ${res.exam.subject.name}`
                            : "—"}
                        </td>
                        <td className="col-mono">{res.exam?.date}</td>
                        <td className="col-num">
                          {res.marksObtained} / {res.maxMarks} (Pass{" "}
                          {res.passMarks})
                        </td>
                        <td className="col-num">{res.percentage}%</td>
                        <td>
                          <span className={`badge grade-${res.grade}`}>
                            {res.grade}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              res.passed
                                ? "badge badge-success"
                                : "badge badge-danger"
                            }
                          >
                            {res.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grading-legend">
                <strong>Grading scale:</strong> O ≥ 90% (10) · A ≥ 80% (9) · B ≥
                70% (8) · C ≥ 60% (7) · D ≥ 50% (6) · F &lt; 50% (0)
              </div>

              <div className="signature-row">
                <span>Student Signature</span>
                <span>Controller of Examinations</span>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Marks;
