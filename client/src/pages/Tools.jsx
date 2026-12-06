import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

// Mirrors server/controllers/marksController.js GRADE_SCALE
const GRADE_SCALE = [
  { grade: "O", minPercentage: 90, points: 10 },
  { grade: "A", minPercentage: 80, points: 9 },
  { grade: "B", minPercentage: 70, points: 8 },
  { grade: "C", minPercentage: 60, points: 7 },
  { grade: "D", minPercentage: 50, points: 6 },
  { grade: "F", minPercentage: 0, points: 0 },
];

function getGradeFromMarks(marks) {
  for (const band of GRADE_SCALE) {
    if (marks >= band.minPercentage) {
      return band;
    }
  }
  return { grade: "F", points: 0 };
}

function Tools() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";

  // Attendance calculator state
  const [attended, setAttended] = useState("18");
  const [total, setTotal] = useState("24");
  const [studentCourses, setStudentCourses] = useState([]);

  // SGPA calculator rows
  const [rows, setRows] = useState([
    { id: 1, subject: "Subject 1", credits: "4", marks: "84" },
    { id: 2, subject: "Subject 2", credits: "4", marks: "76" },
    { id: 3, subject: "Subject 3", credits: "3", marks: "91" },
  ]);

  useEffect(() => {
    if (!isStudent || !user?.profile) return undefined;
    let cancelled = false;

    async function loadAttendancePresets() {
      try {
        const res = await api.get(`/attendance/student/${user.profile}`);
        if (!cancelled && Array.isArray(res.data?.summary)) {
          setStudentCourses(res.data.summary);
        }
      } catch {
        // Preset shortcuts are optional; calculator works standalone
      }
    }

    loadAttendancePresets();
    return () => {
      cancelled = true;
    };
  }, [isStudent, user?.profile]);

  // Compute attendance percentage and classes needed/skippable for 75%
  const attNum = Number(attended);
  const totNum = Number(total);
  const isAttValid =
    attended !== "" &&
    total !== "" &&
    Number.isFinite(attNum) &&
    Number.isFinite(totNum) &&
    attNum >= 0 &&
    totNum > 0 &&
    attNum <= totNum;

  let attSummary = null;
  if (isAttValid) {
    const pct = Math.round((attNum / totNum) * 1000) / 10;
    const isSafe = attNum * 4 >= totNum * 3; // exact integer check for >= 75%
    const canMiss = isSafe ? Math.floor((4 * attNum - 3 * totNum) / 3) : 0;
    const mustAttend = isSafe ? 0 : Math.max(0, 3 * totNum - 4 * attNum);
    attSummary = { pct, isSafe, canMiss, mustAttend };
  }

  // Compute SGPA using server grade scale
  const evaluatedRows = rows.map((row) => {
    const cr = Number(row.credits);
    const mk = Number(row.marks);
    const valid =
      row.credits !== "" &&
      row.marks !== "" &&
      Number.isFinite(cr) &&
      cr > 0 &&
      Number.isFinite(mk) &&
      mk >= 0 &&
      mk <= 100;

    if (!valid) {
      return { ...row, valid: false, creditNum: 0, grade: "—", points: "—" };
    }

    const band = getGradeFromMarks(mk);
    return {
      ...row,
      valid: true,
      creditNum: cr,
      grade: band.grade,
      points: band.points,
    };
  });

  const hasInvalidRow = evaluatedRows.some((r) => !r.valid);
  const totalCredits = evaluatedRows.reduce((sum, r) => sum + r.creditNum, 0);
  const totalWeightedPoints = evaluatedRows.reduce(
    (sum, r) => sum + (r.valid ? r.creditNum * r.points : 0),
    0
  );

  const computedSgpa =
    !hasInvalidRow && totalCredits > 0
      ? (totalWeightedPoints / totalCredits).toFixed(2)
      : "—";

  function updateRow(id, field, value) {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      {
        id: Date.now(),
        subject: `Subject ${prev.length + 1}`,
        credits: "4",
        marks: "75",
      },
    ]);
  }

  function removeRow(id) {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Student tools</h1>
          <p>
            Plan your 75% attendance target and estimate your semester SGPA
            using the official grading scale.
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Attendance Calculator */}
        <section className="sheet sheet-official">
          <div className="sheet-header">
            <h2>75% Attendance calculator</h2>
          </div>

          {studentCourses.length > 0 && (
            <div style={{ marginBottom: "0.9rem" }}>
              <span className="muted-text" style={{ display: "block", marginBottom: "0.4rem" }}>
                Quick fill from your recorded subjects:
              </span>
              <div className="home-actions">
                {studentCourses.map((c) => (
                  <button
                    key={c.subject._id}
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={() => {
                      setAttended(String(c.presentClasses));
                      setTotal(String(c.totalClasses));
                    }}
                  >
                    {c.subject.code} ({c.presentClasses}/{c.totalClasses})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div className="form-group">
              <label htmlFor="calc-attended">Attended classes</label>
              <input
                id="calc-attended"
                type="number"
                min="0"
                value={attended}
                onChange={(e) => setAttended(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="calc-total">Total classes held</label>
              <input
                id="calc-total"
                type="number"
                min="1"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
            </div>
          </div>

          {!isAttValid ? (
            <div className="alert alert-error" style={{ marginTop: "1rem" }}>
              Enter valid numbers with attended classes between 0 and total
              classes.
            </div>
          ) : (
            <div
              className={`tool-result-card ${
                attSummary.isSafe ? "tool-pass" : "tool-warn"
              }`}
            >
              <div className="tool-result-metric">
                <span>Current rate</span>
                <strong>{attSummary.pct}%</strong>
              </div>
              <p className="tool-result-note">
                {attSummary.isSafe ? (
                  attSummary.canMiss > 0 ? (
                    <>
                      You are at or above 75%. You can miss up to{" "}
                      <strong>{attSummary.canMiss}</strong> more consecutive{" "}
                      {attSummary.canMiss === 1 ? "class" : "classes"} and stay
                      at 75% or above.
                    </>
                  ) : (
                    <>
                      You are right at the 75% boundary. Attend the next class to
                      keep your safe margin.
                    </>
                  )
                ) : (
                  <>
                    You are below 75%. You must attend{" "}
                    <strong>{attSummary.mustAttend}</strong> consecutive{" "}
                    {attSummary.mustAttend === 1 ? "class" : "classes"} in a row
                    to reach 75%.
                  </>
                )}
              </p>
            </div>
          )}
        </section>

        {/* SGPA Calculator */}
        <section className="sheet sheet-official">
          <div className="sheet-header">
            <h2>SGPA calculator</h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={addRow}
            >
              + Add subject
            </button>
          </div>

          <div className="table-wrapper">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th className="col-num">Credits</th>
                  <th className="col-num">Marks (0–100)</th>
                  <th>Grade</th>
                  <th className="col-num">Pts</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {evaluatedRows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <input
                        type="text"
                        aria-label="Subject name"
                        value={row.subject}
                        onChange={(e) =>
                          updateRow(row.id, "subject", e.target.value)
                        }
                        style={{ minWidth: "110px", width: "100%" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        aria-label={`Credits for ${row.subject}`}
                        value={row.credits}
                        onChange={(e) =>
                          updateRow(row.id, "credits", e.target.value)
                        }
                        style={{ width: "68px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        aria-label={`Marks for ${row.subject}`}
                        value={row.marks}
                        onChange={(e) =>
                          updateRow(row.id, "marks", e.target.value)
                        }
                        style={{ width: "78px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          row.valid ? `grade-${row.grade}` : "badge-neutral"
                        }`}
                      >
                        {row.grade}
                      </span>
                    </td>
                    <td className="col-num">{row.points}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-small btn-secondary"
                        onClick={() => removeRow(row.id)}
                        disabled={rows.length === 1}
                        aria-label={`Remove ${row.subject}`}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="tool-result-card tool-pass">
            <div className="tool-result-metric">
              <span>Estimated SGPA ({totalCredits} credits)</span>
              <strong>{computedSgpa}</strong>
            </div>
            <p className="tool-result-note">
              Scale: O ≥ 90% (10) · A ≥ 80% (9) · B ≥ 70% (8) · C ≥ 60% (7) · D ≥
              50% (6) · F &lt; 50% (0).
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Tools;
