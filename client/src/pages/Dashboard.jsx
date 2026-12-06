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

function formatNoticeDate(dateStr) {
  if (!dateStr) return { month: "—", day: "—" };
  const d = new Date(dateStr);
  return {
    month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(d.getDate()).padStart(2, "0"),
  };
}

function AttendanceRingGauge({ percentage, threshold = 75 }) {
  const safePct = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePct / 100) * circumference;
  const isLow = safePct < threshold;

  return (
    <div className="masthead-gauge-wrap">
      <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="#dde3ec"
          strokeWidth="6"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={isLow ? "#b91c1c" : "#0f766e"}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 36 36)"
        />
        <text
          x="36"
          y="40"
          textAnchor="middle"
          className="gauge-ring-text"
        >
          {Math.round(safePct)}%
        </text>
      </svg>
      <div>
        <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>
          Overall attendance
        </div>
        <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
          {isLow
            ? `Below ${threshold}% minimum`
            : `Meets ${threshold}% requirement`}
        </div>
      </div>
    </div>
  );
}

const CHART_COLORS = [
  "#2541b2",
  "#0d9488",
  "#d97706",
  "#1e4e8c",
];

function CardArrowIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function SvgColumnChart({ title, items }) {
  const maxVal = Math.max(1, ...items.map((i) => i.value || 0));
  const width = 440;
  const height = 190;
  const padLeft = 30;
  const padRight = 14;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  return (
    <section className="sheet">
      <div className="sheet-header">
        <h2>{title}</h2>
      </div>
      {items.length === 0 ? (
        <p className="empty-state">No records available yet.</p>
      ) : (
        <div className="svg-chart-wrap">
          <svg
            className="svg-chart"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={title}
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotH - ratio * plotH;
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#dde3ec"
                    strokeDasharray={ratio === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#475569"
                  >
                    {Math.round(ratio * maxVal)}
                  </text>
                </g>
              );
            })}

            {items.map((item, idx) => {
              const slotW = plotW / items.length;
              const barW = Math.min(44, Math.max(18, slotW * 0.5));
              const barH = (item.value / maxVal) * plotH;
              const x = padLeft + idx * slotW + (slotW - barW) / 2;
              const y = padTop + plotH - barH;
              const shortLabel =
                item.label.length > 14
                  ? `${item.label.slice(0, 13)}…`
                  : item.label;
              const barFill = CHART_COLORS[idx % CHART_COLORS.length];

              return (
                <g key={item.label}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="4"
                    fill={barFill}
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 5}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#0f172a"
                  >
                    {item.displayValue}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#475569"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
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

  // Calculate overall attendance percentage across all subjects for the student ring gauge
  let studentOverallAttendance = null;
  if (user?.role === "student" && data?.attendance?.summary?.length > 0) {
    const totals = data.attendance.summary.reduce(
      (acc, row) => ({
        present: acc.present + row.presentClasses,
        total: acc.total + row.totalClasses,
      }),
      { present: 0, total: 0 }
    );
    studentOverallAttendance =
      totals.total > 0
        ? Math.round((totals.present / totals.total) * 1000) / 10
        : 0;
  }

  return (
    <div>
      <section className="masthead-banner">
        <div className="campus-ribbon" aria-hidden="true">
          <span className="ribbon-indigo" />
          <span className="ribbon-teal" />
          <span className="ribbon-amber" />
          <span className="ribbon-sky" />
        </div>
        <div className="masthead-copy">
          <div className="masthead-term-pill">
            Academic Year 2026–27 · Examination &amp; Records Office
          </div>
          <h1>{pageTitle}</h1>
          <p>{studentLine}</p>
        </div>

        {user?.role === "student" && studentOverallAttendance !== null && (
          <AttendanceRingGauge
            percentage={studentOverallAttendance}
            threshold={data.attendance.threshold}
          />
        )}
      </section>

      {isLoading && (
        <div className="alert alert-info">Loading academic records...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      {!isLoading && data && user?.role === "admin" && (
        <>
          <div className="transcript-strip" aria-label="Institution summary">
            <div className="transcript-cell">
              <div className="transcript-icon tone-sky">
                <MetricIcon type="students" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Enrolled students</span>
                <span className="stat-value" style={{ color: "var(--tone-sky-ink)" }}>
                  {data.students.length}
                </span>
              </div>
            </div>
            <div className="transcript-cell">
              <div className="transcript-icon tone-violet">
                <MetricIcon type="faculty" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Faculty members</span>
                <span className="stat-value" style={{ color: "var(--tone-violet-ink)" }}>
                  {data.faculty.length}
                </span>
              </div>
            </div>
            <div className="transcript-cell">
              <div className="transcript-icon tone-teal">
                <MetricIcon type="subjects" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Active subjects</span>
                <span className="stat-value" style={{ color: "var(--tone-teal-ink)" }}>
                  {data.subjects.length}
                </span>
              </div>
            </div>
            <div className="transcript-cell">
              <div className="transcript-icon tone-amber">
                <MetricIcon type="exams" />
              </div>
              <div className="transcript-copy">
                <span className="transcript-label">Upcoming exams</span>
                <span className="stat-value" style={{ color: "var(--tone-amber-ink)" }}>
                  {data.exams.filter((e) => e.date >= today).length}
                </span>
              </div>
            </div>
          </div>

          <section className="sheet">
            <div className="sheet-header">
              <h2>Academic office directory</h2>
            </div>
            <div className="module-grid">
              <Link to="/students" className="module-card card-sky">
                <div>
                  <span className="module-card-title">Students</span>
                  <span className="module-card-desc">
                    {data.students.length} enrolled record(s)
                  </span>
                </div>
                <span className="module-card-arrow">
                  <CardArrowIcon />
                </span>
              </Link>
              <Link to="/faculty" className="module-card card-violet">
                <div>
                  <span className="module-card-title">Faculty</span>
                  <span className="module-card-desc">
                    {data.faculty.length} teaching staff
                  </span>
                </div>
                <span className="module-card-arrow">
                  <CardArrowIcon />
                </span>
              </Link>
              <Link to="/subjects" className="module-card card-teal">
                <div>
                  <span className="module-card-title">Subjects</span>
                  <span className="module-card-desc">
                    {data.subjects.length} course(s) offered
                  </span>
                </div>
                <span className="module-card-arrow">
                  <CardArrowIcon />
                </span>
              </Link>
              <Link to="/exams" className="module-card card-amber">
                <div>
                  <span className="module-card-title">Examinations</span>
                  <span className="module-card-desc">
                    {data.exams.filter((e) => e.date >= today).length} upcoming
                    schedule(s)
                  </span>
                </div>
                <span className="module-card-arrow">
                  <CardArrowIcon />
                </span>
              </Link>
              <Link to="/attendance" className="module-card">
                <div>
                  <span className="module-card-title">Attendance</span>
                  <span className="module-card-desc">
                    Daily sheets &amp; class summaries
                  </span>
                </div>
                <span className="module-card-arrow">
                  <CardArrowIcon />
                </span>
              </Link>
              <Link to="/users" className="module-card card-rose">
                <div>
                  <span className="module-card-title">User accounts</span>
                  <span className="module-card-desc">
                    Admin, faculty &amp; student logins
                  </span>
                </div>
                <span className="module-card-arrow">
                  <CardArrowIcon />
                </span>
              </Link>
            </div>
          </section>

          <div className="two-col-grid">
            <SvgColumnChart
              title="Students by department"
              items={groupCounts(data.students, (s) => s.department)}
            />
            <SvgColumnChart
              title="Subjects by semester"
              items={groupCounts(
                [...data.subjects].sort((a, b) => a.semester - b.semester),
                (s) => `Sem ${s.semester}`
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
                      ? `Assigned courses (${assignedSubjects.length})`
                      : `Course directory (${data.subjects.length})`}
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
                  <div className="module-grid">
                    {displaySubjects.map((s) => (
                      <div
                        key={s._id}
                        className="module-card"
                        style={{ flexDirection: "column" }}
                      >
                        <div
                          style={{
                            width: "100%",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span className="badge badge-neutral">{s.code}</span>
                          <span
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--ink-muted)",
                            }}
                          >
                            {s.credits} credits
                          </span>
                        </div>
                        <div>
                          <span className="module-card-title">{s.name}</span>
                          <span className="module-card-desc">
                            {s.department} · Semester {s.semester}
                          </span>
                        </div>
                      </div>
                    ))}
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
                  <div className="transcript-icon tone-indigo">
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
                  <div className="transcript-icon tone-violet">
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
                  <div className="transcript-icon tone-amber">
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
                  <div className="transcript-icon tone-teal">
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
              {latestNotices.map((notice) => {
                const stamp = formatNoticeDate(notice.createdAt);
                const audType = notice.audience?.type || "all";
                return (
                  <article key={notice._id} className="notice-item">
                    <div
                      className={`notice-date-stub stub-${audType}`}
                      aria-hidden="true"
                    >
                      <span className="notice-date-month">{stamp.month}</span>
                      <span className="notice-date-day">{stamp.day}</span>
                    </div>
                    <div className="notice-content">
                      <div className="notice-top">
                        <h3 className="notice-title">{notice.title}</h3>
                        <span className="notice-meta">
                          {notice.postedBy?.name || "Academic Office"}
                        </span>
                      </div>
                      <p className="notice-body" style={{ marginBottom: 0 }}>
                        {notice.body}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Dashboard;
