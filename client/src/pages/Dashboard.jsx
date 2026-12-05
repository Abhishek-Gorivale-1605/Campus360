import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function groupCounts(items, getKey) {
  const counts = new Map();
  for (const item of items) {
    const key = getKey(item);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([label, value]) => ({
    label,
    value,
    displayValue: String(value),
  }));
}

function MetricIcon({ type }) {
  const props = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  if (type === "students") {
    return (
      <svg {...props}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
      </svg>
    );
  }
  if (type === "faculty") {
    return (
      <svg {...props}>
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    );
  }
  if (type === "subjects") {
    return (
      <svg {...props}>
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
      </svg>
    );
  }
  if (type === "exams") {
    return (
      <svg {...props}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    );
  }
  if (type === "grade") {
    return (
      <svg {...props}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function BarChartSheet({ title, items, fixedMax }) {
  const maxVal =
    fixedMax || Math.max(1, ...items.map((item) => item.value || 0));

  return (
    <section className="sheet">
      <div className="sheet-header">
        <h2>{title}</h2>
      </div>
      {items.length === 0 ? (
        <p className="empty-state">No records available yet.</p>
      ) : (
        <div className="chart-list">
          {items.map((item) => {
            const widthPercent = Math.min(
              100,
              Math.max(4, Math.round((item.value / maxVal) * 100))
            );
            return (
              <div key={item.label} className="chart-row">
                <div className="chart-row-head">
                  <span>{item.label}</span>
                  <strong>{item.displayValue}</strong>
                </div>
                <div className="chart-track">
                  <div
                    className={`chart-fill ${item.colorClass || ""}`}
                    style={{ width: `${item.value === 0 ? 0 : widthPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadDashboard() {
      setIsLoading(true);
      setError("");
      try {
        if (user.role === "admin") {
          const [studentsRes, facultyRes, subjectsRes, examsRes, noticesRes] =
            await Promise.all([
              api.get("/students"),
              api.get("/faculty"),
              api.get("/subjects"),
              api.get("/exams"),
              api.get("/notices"),
            ]);
          if (!cancelled) {
            setData({
              students: studentsRes.data || [],
              faculty: facultyRes.data || [],
              subjects: subjectsRes.data || [],
              exams: examsRes.data || [],
              notices: noticesRes.data || [],
            });
          }
        } else if (user.role === "faculty") {
          const [subjectsRes, examsRes, noticesRes] = await Promise.all([
            api.get("/subjects"),
            api.get("/exams"),
            api.get("/notices"),
          ]);
          if (!cancelled) {
            setData({
              subjects: subjectsRes.data || [],
              exams: examsRes.data || [],
              notices: noticesRes.data || [],
            });
          }
        } else {
          const requests = [api.get("/exams"), api.get("/notices")];
          if (user.profile) {
            requests.push(
              api.get(`/students/${user.profile}`),
              api.get(`/attendance/student/${user.profile}`),
              api.get(`/marks/student/${user.profile}`)
            );
          }
          const [examsRes, noticesRes, studentRes, attRes, marksRes] =
            await Promise.all(requests);
          if (!cancelled) {
            setData({
              exams: examsRes.data || [],
              notices: noticesRes.data || [],
              student: studentRes?.data || null,
              attendance: attRes?.data || null,
              marks: marksRes?.data || null,
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Could not load dashboard data."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const today = getTodayDateString();
  const latestNotices = (data?.notices || []).slice(0, 5);

  const pageTitle =
    user?.role === "admin"
      ? "Administration Overview"
      : user?.role === "faculty"
        ? "Faculty Overview"
        : "Academic Overview";

  const studentLine =
    user?.role === "student" && data?.student
      ? `${data.student.name} · ${data.student.rollNo} · ${data.student.department} · Semester ${data.student.semester}`
      : `${user?.name || ""} · ${user?.role || ""}`;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>{pageTitle}</h1>
          <p>{studentLine}</p>
        </div>
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading academic records...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      {!isLoading && data && user?.role === "admin" && (
        <>
          <div className="transcript-strip" aria-label="Institution summary">
            <div className="transcript-cell">
              <div className="transcript-icon">
                <MetricIcon type="students" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Enrolled students</span>
                <span className="stat-value">{data.students.length}</span>
              </div>
            </div>
            <div className="transcript-cell">
              <div className="transcript-icon">
                <MetricIcon type="faculty" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Faculty members</span>
                <span className="stat-value">{data.faculty.length}</span>
              </div>
            </div>
            <div className="transcript-cell">
              <div className="transcript-icon">
                <MetricIcon type="subjects" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Active subjects</span>
                <span className="stat-value">{data.subjects.length}</span>
              </div>
            </div>
            <div className="transcript-cell">
              <div className="transcript-icon">
                <MetricIcon type="exams" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Upcoming exams</span>
                <span className="stat-value">
                  {data.exams.filter((e) => e.date >= today).length}
                </span>
              </div>
            </div>
          </div>

          <section className="sheet">
            <div className="sheet-header">
              <h2>Office shortcuts</h2>
            </div>
            <div className="home-actions">
              <Link to="/students" className="btn btn-primary">
                Manage students
              </Link>
              <Link to="/faculty" className="btn btn-secondary">
                Manage faculty
              </Link>
              <Link to="/departments" className="btn btn-secondary">
                Departments
              </Link>
              <Link to="/subjects" className="btn btn-secondary">
                Subjects
              </Link>
              <Link to="/exams" className="btn btn-secondary">
                Schedule exams
              </Link>
              <Link to="/notices" className="btn btn-secondary">
                Publish notice
              </Link>
              <Link to="/users" className="btn btn-secondary">
                User accounts
              </Link>
            </div>
          </section>

          <div className="two-col-grid">
            <BarChartSheet
              title="Students by department"
              items={groupCounts(data.students, (s) => s.department)}
            />
            <BarChartSheet
              title="Subjects by semester"
              items={groupCounts(
                [...data.subjects].sort((a, b) => a.semester - b.semester),
                (s) => `Semester ${s.semester}`
              )}
            />
          </div>
        </>
      )}

      {!isLoading && data && user?.role === "faculty" && (
        <>
          {(() => {
            const assignedSubjects = data.subjects.filter(
              (s) =>
                (user.profile && s.faculty?._id === user.profile) ||
                (s.facultyName || "").toLowerCase() ===
                  (user.name || "").toLowerCase()
            );
            const displaySubjects =
              assignedSubjects.length > 0 ? assignedSubjects : data.subjects;

            return (
              <section className="sheet sheet-official">
                <div className="sheet-header">
                  <h2>
                    {assignedSubjects.length > 0
                      ? `Assigned subjects (${assignedSubjects.length})`
                      : `All subjects (${data.subjects.length})`}
                  </h2>
                  <div className="actions-cell">
                    <Link to="/attendance" className="btn btn-small btn-primary">
                      Mark attendance
                    </Link>
                    <Link to="/marks" className="btn btn-small btn-secondary">
                      Enter marks
                    </Link>
                  </div>
                </div>

                {displaySubjects.length === 0 ? (
                  <p className="empty-state">
                    No subjects are registered yet. Ask an admin to add
                    subjects.
                  </p>
                ) : (
                  <div className="table-wrapper">
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Subject</th>
                          <th>Department</th>
                          <th className="col-num">Semester</th>
                          <th className="col-num">Credits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displaySubjects.map((s) => (
                          <tr key={s._id}>
                            <td className="col-mono">
                              <span className="badge badge-neutral">
                                {s.code}
                              </span>
                            </td>
                            <td>{s.name}</td>
                            <td>{s.department}</td>
                            <td className="col-num">{s.semester}</td>
                            <td className="col-num">{s.credits}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })()}
        </>
      )}

      {!isLoading && data && user?.role === "student" && (
        <>
          {!user.profile ? (
            <section className="sheet">
              <p className="empty-state">
                Your login is not linked to a student record yet. Ask an
                administrator to link your profile on the Users page.
              </p>
            </section>
          ) : (
            <>
              {data.attendance?.summary?.some((item) => item.isLow) && (
                <div className="alert alert-error">
                  Attendance below {data.attendance.threshold}% in{" "}
                  {data.attendance.summary
                    .filter((item) => item.isLow)
                    .map((item) => `${item.subject.code} (${item.percentage}%)`)
                    .join(", ")}
                  .
                </div>
              )}

              <div
                className="transcript-strip"
                aria-label="Student transcript summary"
              >
                <div className="transcript-cell">
                  <div className="transcript-icon">
                    <MetricIcon type="grade" />
                  </div>
                  <div className="transcript-copy">
                    <span className="transcript-label">Overall percentage</span>
                    <span className="transcript-value">
                      {data.marks?.summary?.examsCount > 0
                        ? `${data.marks.summary.overallPercentage}%`
                        : "—"}
                    </span>
                  </div>
                </div>
                <div className="transcript-cell">
                  <div className="transcript-icon">
                    <MetricIcon type="faculty" />
                  </div>
                  <div className="transcript-copy">
                    <span className="transcript-label">SGPA / Grade</span>
                    <span className="transcript-value">
                      {data.marks?.summary?.examsCount > 0
                        ? `${data.marks.summary.sgpa} (${data.marks.summary.grade})`
                        : "—"}
                    </span>
                  </div>
                </div>
                <div className="transcript-cell">
                  <div className="transcript-icon">
                    <MetricIcon type="exams" />
                  </div>
                  <div className="transcript-copy">
                    <span className="transcript-label">Upcoming exams</span>
                    <span className="transcript-value">
                      {
                        data.exams.filter(
                          (e) =>
                            e.date >= today &&
                            e.subject?.department === data.student?.department &&
                            Number(e.subject?.semester) ===
                              Number(data.student?.semester)
                        ).length
                      }
                    </span>
                  </div>
                </div>
                <div className="transcript-cell">
                  <div className="transcript-icon">
                    <MetricIcon type="notices" />
                  </div>
                  <div className="transcript-copy">
                    <span className="transcript-label">Active notices</span>
                    <span className="transcript-value">
                      {data.notices.length}
                    </span>
                  </div>
                </div>
              </div>

              <section className="sheet sheet-official">
                <div className="sheet-header">
                  <h2>Attendance register</h2>
                  <Link
                    to="/attendance"
                    className="btn btn-small btn-secondary"
                  >
                    Full report
                  </Link>
                </div>
                {!data.attendance || data.attendance.summary.length === 0 ? (
                  <p className="empty-state">
                    No attendance sessions have been recorded for your courses
                    yet.
                  </p>
                ) : (
                  <div className="table-wrapper">
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Subject</th>
                          <th className="col-num">Attended</th>
                          <th className="col-num">Rate</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.attendance.summary.map((row) => (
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
                            <td className="col-num">
                              {row.presentClasses} / {row.totalClasses}
                            </td>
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
                                  ? `Below ${data.attendance.threshold}%`
                                  : "Good"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <div className="two-col-grid">
                <BarChartSheet
                  title="Attendance by subject (%)"
                  fixedMax={100}
                  items={(data.attendance?.summary || []).map((row) => ({
                    label: `${row.subject.code} — ${row.subject.name}`,
                    value: row.percentage,
                    displayValue: `${row.percentage}%`,
                    colorClass: row.isLow ? "chart-danger" : "chart-success",
                  }))}
                />
                <BarChartSheet
                  title="Exam performance (%)"
                  fixedMax={100}
                  items={(data.marks?.results || []).map((res) => ({
                    label: `${res.exam?.title} (${res.exam?.subject?.code || ""})`,
                    value: res.percentage,
                    displayValue: `${res.percentage}% (${res.grade})`,
                    colorClass: res.passed ? "" : "chart-danger",
                  }))}
                />
              </div>

              <section className="sheet">
                <div className="sheet-header">
                  <h2>Upcoming exams</h2>
                  <Link to="/exams" className="btn btn-small btn-secondary">
                    Exam timetable
                  </Link>
                </div>
                {(() => {
                  const upcoming = data.exams.filter(
                    (e) =>
                      e.date >= today &&
                      e.subject?.department === data.student?.department &&
                      Number(e.subject?.semester) ===
                        Number(data.student?.semester)
                  );
                  if (upcoming.length === 0) {
                    return (
                      <p className="empty-state">
                        No upcoming exams are scheduled for your semester.
                      </p>
                    );
                  }
                  return (
                    <div className="table-wrapper">
                      <table className="ledger-table">
                        <thead>
                          <tr>
                            <th>Exam</th>
                            <th>Subject</th>
                            <th className="col-mono">Date</th>
                            <th className="col-mono">Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {upcoming.map((ex) => (
                            <tr key={ex._id}>
                              <td>{ex.title}</td>
                              <td>
                                {ex.subject.code} — {ex.subject.name}
                              </td>
                              <td className="col-mono">{ex.date}</td>
                              <td className="col-mono">{ex.startTime}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </section>
            </>
          )}
        </>
      )}

      {!isLoading && data && (
        <section className="sheet">
          <div className="sheet-header">
            <h2>Latest notices</h2>
            <Link to="/notices" className="btn btn-small btn-secondary">
              View all
            </Link>
          </div>
          {latestNotices.length === 0 ? (
            <p className="empty-state">No notices have been published yet.</p>
          ) : (
            <div className="notices-list">
              {latestNotices.map((notice) => (
                <article key={notice._id} className="notice-item">
                  <div className="notice-top">
                    <h3 className="notice-title">{notice.title}</h3>
                    <span className="notice-meta">
                      {notice.createdAt
                        ? new Date(notice.createdAt).toLocaleDateString()
                        : ""}
                    </span>
                  </div>
                  <p className="notice-body" style={{ marginBottom: 0 }}>
                    {notice.body}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Dashboard;
