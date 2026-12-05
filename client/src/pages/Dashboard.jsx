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

function BarChartCard({ title, items, fixedMax }) {
  const maxVal =
    fixedMax || Math.max(1, ...items.map((item) => item.value || 0));

  return (
    <section className="card">
      <div className="card-header">
        <h2>{title}</h2>
      </div>
      {items.length === 0 ? (
        <p className="empty-state">No data available yet.</p>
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
              "Failed to load dashboard."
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

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>
          Welcome back, <strong>{user?.name}</strong> ({user?.role})
        </p>
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading dashboard...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      {!isLoading && data && user?.role === "admin" && (
        <>
          <div className="summary-grid">
            <div className="summary-box">
              <span className="summary-label">Total Students</span>
              <strong className="stat-value">{data.students.length}</strong>
            </div>
            <div className="summary-box">
              <span className="summary-label">Total Faculty</span>
              <strong className="stat-value">{data.faculty.length}</strong>
            </div>
            <div className="summary-box">
              <span className="summary-label">Total Subjects</span>
              <strong className="stat-value">{data.subjects.length}</strong>
            </div>
            <div className="summary-box">
              <span className="summary-label">Upcoming Exams</span>
              <strong className="stat-value">
                {data.exams.filter((e) => e.date >= today).length}
              </strong>
            </div>
          </div>

          <section className="card">
            <div className="card-header">
              <h2>Quick Actions</h2>
            </div>
            <div className="home-actions" style={{ marginTop: 0 }}>
              <Link to="/students" className="btn btn-primary">
                Manage Students
              </Link>
              <Link to="/faculty" className="btn btn-secondary">
                Manage Faculty
              </Link>
              <Link to="/departments" className="btn btn-secondary">
                Departments
              </Link>
              <Link to="/subjects" className="btn btn-secondary">
                Subjects
              </Link>
              <Link to="/exams" className="btn btn-secondary">
                Schedule Exams
              </Link>
              <Link to="/notices" className="btn btn-secondary">
                Post Notice
              </Link>
              <Link to="/users" className="btn btn-secondary">
                User Accounts
              </Link>
            </div>
          </section>

          <div className="charts-grid">
            <BarChartCard
              title="Students by Department"
              items={groupCounts(data.students, (s) => s.department)}
            />
            <BarChartCard
              title="Subjects by Semester"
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
              <section className="card">
                <div className="card-header">
                  <h2>
                    {assignedSubjects.length > 0
                      ? `My Assigned Subjects (${assignedSubjects.length})`
                      : `All Subjects (${data.subjects.length})`}
                  </h2>
                  <div className="actions-cell">
                    <Link to="/attendance" className="btn btn-small btn-primary">
                      Mark Attendance
                    </Link>
                    <Link to="/marks" className="btn btn-small btn-secondary">
                      Enter Marks
                    </Link>
                  </div>
                </div>

                {displaySubjects.length === 0 ? (
                  <p className="empty-state">No subjects found.</p>
                ) : (
                  <div className="table-wrapper">
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Subject</th>
                          <th>Department</th>
                          <th>Semester</th>
                          <th>Credits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displaySubjects.map((s) => (
                          <tr key={s._id}>
                            <td>{s.code}</td>
                            <td>{s.name}</td>
                            <td>{s.department}</td>
                            <td>{s.semester}</td>
                            <td>{s.credits}</td>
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
            <section className="card">
              <p className="empty-state">
                Your login account is not linked to a student profile yet. Ask
                an Admin to link your profile on the Users page.
              </p>
            </section>
          ) : (
            <>
              {data.attendance?.summary?.some((item) => item.isLow) && (
                <div className="alert alert-error">
                  Low attendance warning: One or more subjects are below{" "}
                  {data.attendance.threshold}%.
                </div>
              )}

              <div className="summary-grid">
                <div className="summary-box">
                  <span className="summary-label">Department / Sem</span>
                  <strong>
                    {data.student?.department} (Sem {data.student?.semester})
                  </strong>
                </div>
                <div className="summary-box">
                  <span className="summary-label">Overall Percentage</span>
                  <strong>
                    {data.marks?.summary?.examsCount > 0
                      ? `${data.marks.summary.overallPercentage}%`
                      : "—"}
                  </strong>
                </div>
                <div className="summary-box">
                  <span className="summary-label">SGPA / Grade</span>
                  <strong>
                    {data.marks?.summary?.examsCount > 0
                      ? `${data.marks.summary.sgpa} (${data.marks.summary.grade})`
                      : "—"}
                  </strong>
                </div>
                <div className="summary-box">
                  <span className="summary-label">Upcoming Exams</span>
                  <strong>
                    {
                      data.exams.filter(
                        (e) =>
                          e.date >= today &&
                          e.subject?.department === data.student?.department &&
                          Number(e.subject?.semester) ===
                            Number(data.student?.semester)
                      ).length
                    }
                  </strong>
                </div>
              </div>

              <section className="card">
                <div className="card-header">
                  <h2>Attendance Overview</h2>
                  <Link to="/attendance" className="btn btn-small btn-secondary">
                    Full Report
                  </Link>
                </div>
                {!data.attendance || data.attendance.summary.length === 0 ? (
                  <p className="empty-state">No attendance records yet.</p>
                ) : (
                  <div className="table-wrapper">
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Attended</th>
                          <th>Percentage</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.attendance.summary.map((row) => (
                          <tr
                            key={row.subject._id}
                            className={row.isLow ? "row-low-attendance" : ""}
                          >
                            <td>
                              {row.subject.code} - {row.subject.name}
                            </td>
                            <td>
                              {row.presentClasses} / {row.totalClasses}
                            </td>
                            <td>{row.percentage}%</td>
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

              <div className="charts-grid">
                <BarChartCard
                  title="Attendance by Subject (%)"
                  fixedMax={100}
                  items={(data.attendance?.summary || []).map((row) => ({
                    label: `${row.subject.code} - ${row.subject.name}`,
                    value: row.percentage,
                    displayValue: `${row.percentage}%`,
                    colorClass: row.isLow ? "chart-danger" : "chart-success",
                  }))}
                />
                <BarChartCard
                  title="Exam Performance (%)"
                  fixedMax={100}
                  items={(data.marks?.results || []).map((res) => ({
                    label: `${res.exam?.title} (${res.exam?.subject?.code || ""})`,
                    value: res.percentage,
                    displayValue: `${res.percentage}% (${res.grade})`,
                    colorClass: res.passed ? "" : "chart-danger",
                  }))}
                />
              </div>

              <section className="card">
                <div className="card-header">
                  <h2>Upcoming Exams</h2>
                  <Link to="/exams" className="btn btn-small btn-secondary">
                    All Exams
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
                        No upcoming exams for your semester.
                      </p>
                    );
                  }
                  return (
                    <div className="table-wrapper">
                      <table className="student-table">
                        <thead>
                          <tr>
                            <th>Title</th>
                            <th>Subject</th>
                            <th>Date</th>
                            <th>Start Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {upcoming.map((ex) => (
                            <tr key={ex._id}>
                              <td>{ex.title}</td>
                              <td>
                                {ex.subject.code} - {ex.subject.name}
                              </td>
                              <td>{ex.date}</td>
                              <td>{ex.startTime}</td>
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
        <section className="card">
          <div className="card-header">
            <h2>Latest Notices</h2>
            <Link to="/notices" className="btn btn-small btn-secondary">
              View All
            </Link>
          </div>
          {latestNotices.length === 0 ? (
            <p className="empty-state">No notices posted yet.</p>
          ) : (
            <div className="notices-list">
              {latestNotices.map((notice) => (
                <article key={notice._id} className="notice-item">
                  <div className="notice-top">
                    <h3 className="notice-title">{notice.title}</h3>
                    <span className="muted-text">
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
