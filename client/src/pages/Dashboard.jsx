import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayShortDay() {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
    new Date().getDay()
  ];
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

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "C3";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function UmsPastelIcon({ index }) {
  const idx = index % 4;
  const props = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };
  return (
    <span className={`ums-pastel-icon ums-pastel-${idx}`} aria-hidden="true">
      {idx === 0 && (
        <svg {...props}>
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      )}
      {idx === 1 && (
        <svg {...props}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      )}
      {idx === 2 && (
        <svg {...props}>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      )}
      {idx === 3 && (
        <svg {...props}>
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
          <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
        </svg>
      )}
    </span>
  );
}

function UmsRingCard({
  title,
  countText,
  percentage,
  isLow = false,
  subLabel,
  colorIndex = 0,
}) {
  const safePct = Math.max(0, Math.min(100, Math.round(Number(percentage) || 0)));
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePct / 100) * circumference;

  return (
    <article className="ums-ring-card">
      <UmsPastelIcon index={colorIndex} />
      <div className="ums-ring-title">{title}</div>
      <div className="ums-ring-count">{countText}</div>
      <div className="ums-ring-svg-wrap" aria-label={`${safePct}%`}>
        <svg viewBox="0 0 78 78" aria-hidden="true">
          <circle className="ring-track" cx="39" cy="39" r={radius} />
          <circle
            className={isLow ? "ring-progress low" : "ring-progress"}
            cx="39"
            cy="39"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="ums-ring-pct">{safePct}%</span>
      </div>
      {subLabel && <div className="ums-ring-sub">{subLabel}</div>}
    </article>
  );
}

function UmsRightRail({
  notices,
  onReadNotice,
  miniHeading,
  miniItems,
  miniEmptyText,
  miniLinkTo,
  miniLinkLabel,
}) {
  return (
    <aside className="ums-right-rail" aria-label="Announcements and upcoming items">
      <section>
        <div className="ums-section-head">
          <h2>Announcements</h2>
          <Link
            to="/notices"
            onClick={onReadNotice}
            className="btn btn-small btn-secondary"
          >
            View all
          </Link>
        </div>
        {notices.length === 0 ? (
          <div className="ums-announce-card">
            <EmptyState
              title="No announcements yet"
              description="Campus and department updates posted by faculty or administration appear here."
              actionLabel="Notices board"
              actionTo="/notices"
            />
          </div>
        ) : (
          <div className="ums-announce-card">
            {notices.slice(0, 4).map((notice) => {
              const stamp = formatNoticeDate(notice.createdAt);
              return (
                <div
                  key={notice._id}
                  className="ums-announce-item"
                  onClick={onReadNotice}
                >
                  <p>
                    <strong>{notice.title}</strong>{" "}
                    {notice.body}
                  </p>
                  <span>
                    {notice.postedBy?.name || "Academic Office"} · {stamp.month} {stamp.day}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="ums-section-head">
          <h2>{miniHeading}</h2>
          {miniLinkTo && (
            <Link to={miniLinkTo} className="btn btn-small btn-secondary">
              {miniLinkLabel || "View"}
            </Link>
          )}
        </div>
        {miniItems.length === 0 ? (
          <div className="ums-announce-card">
            <p className="muted-text" style={{ margin: 0, fontSize: "0.84rem" }}>
              {miniEmptyText}
            </p>
          </div>
        ) : (
          <div className="ums-mini-list">
            {miniItems.map((item) => (
              <Link key={item.key} to={item.to} className="ums-mini-card">
                <span className="ums-mini-badge">{item.badge}</span>
                <span className="ums-mini-copy">
                  <strong>{item.title}</strong>
                  <span>{item.subtitle}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
}

const CHART_COLORS = [
  "#7380ec",
  "#41f1b6",
  "#ffbb55",
  "#ff7782",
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
        <EmptyState
          title="No summary data yet"
          description="Department and semester distribution charts appear here once records are added by an administrator."
        />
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
                    stroke="var(--border-rule)"
                    strokeDasharray={ratio === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--ink-muted)"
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
                    fill="var(--ink-primary)"
                  >
                    {item.displayValue}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--ink-muted)"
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

function BarChartSheet({
  title,
  items,
  fixedMax,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  emptyActionTo,
}) {
  const maxVal =
    fixedMax || Math.max(1, ...items.map((item) => item.value || 0));

  return (
    <section className="sheet">
      <div className="sheet-header">
        <h2>{title}</h2>
      </div>
      {items.length === 0 ? (
        <EmptyState
          title={emptyTitle || "No chart data yet"}
          description={
            emptyDescription ||
            "Visual breakdowns appear here once records are entered."
          }
          actionLabel={emptyActionLabel}
          actionTo={emptyActionTo}
        />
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
  const [checklistFlags, setChecklistFlags] = useState(() => ({
    subjects: Boolean(
      user?._id && localStorage.getItem(`campus360_chk_subjects_${user._id}`) === "1"
    ),
    notices: Boolean(
      user?._id && localStorage.getItem(`campus360_chk_notices_${user._id}`) === "1"
    ),
  }));

  function markChecklistFlag(key) {
    if (!user?._id) return;
    localStorage.setItem(`campus360_chk_${key}_${user._id}`, "1");
    setChecklistFlags((prev) => ({ ...prev, [key]: true }));
  }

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
          const [subjectsRes, examsRes, noticesRes, ttRes] = await Promise.all([
            api.get("/subjects"),
            api.get("/exams"),
            api.get("/notices"),
            api.get("/timetable"),
          ]);
          if (!cancelled) {
            setData({
              subjects: subjectsRes.data || [],
              exams: examsRes.data || [],
              notices: noticesRes.data || [],
              timetable: ttRes.data || [],
            });
          }
        } else {
          const requests = [
            api.get("/exams"),
            api.get("/notices"),
            api.get("/subjects"),
            api.get("/assignments"),
            api.get("/timetable"),
          ];
          if (user.profile) {
            requests.push(
              api.get(`/students/${user.profile}`),
              api.get(`/attendance/student/${user.profile}`),
              api.get(`/marks/student/${user.profile}`)
            );
          }
          const [
            examsRes,
            noticesRes,
            subjectsRes,
            assignRes,
            ttRes,
            studentRes,
            attRes,
            marksRes,
          ] = await Promise.all(requests);
          if (!cancelled) {
            setData({
              exams: examsRes.data || [],
              notices: noticesRes.data || [],
              subjects: subjectsRes.data || [],
              assignments: assignRes.data || [],
              timetable: ttRes.data || [],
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

  const firstName =
    String(data?.student?.name || user?.name || "User")
      .trim()
      .split(/\s+/)[0] || "User";

  // Build right-rail upcoming / action cards based on role
  let rightMiniHeading = "Upcoming exams";
  let rightMiniItems = [];
  let rightMiniEmpty = "No upcoming exams scheduled yet.";
  let rightMiniLinkTo = "/exams";
  let rightMiniLinkLabel = "Schedule";

  if (!isLoading && data) {
    if (user?.role === "student") {
      const deptNorm = String(data.student?.department || "")
        .trim()
        .toLowerCase();
      const semNum = Number(data.student?.semester);
      const todayMs = new Date(`${today}T00:00:00`).getTime();
      const dueSoonItems = (data.assignments || [])
        .filter((a) => {
          if (!a.dueDate || a.dueDate < today) return false;
          const dueMs = new Date(`${a.dueDate}T00:00:00`).getTime();
          return Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24)) <= 7;
        })
        .slice(0, 3)
        .map((a) => ({
          key: `assign-${a._id}`,
          to: "/assignments",
          badge: a.subject?.code?.slice(0, 4) || "TASK",
          title: a.title,
          subtitle: `Due ${a.dueDate} · ${a.mySubmission ? a.mySubmission.status : "Pending"}`,
        }));
      const upcomingExamItems = (data.exams || [])
        .filter(
          (e) =>
            e.date >= today &&
            String(e.subject?.department || "")
              .trim()
              .toLowerCase() === deptNorm &&
            Number(e.subject?.semester) === semNum
        )
        .slice(0, 3)
        .map((e) => ({
          key: `exam-${e._id}`,
          to: "/exams",
          badge: e.subject?.code?.slice(0, 4) || "EXAM",
          title: `${e.title} · ${e.subject?.name || ""}`,
          subtitle: `${e.date} at ${e.startTime}`,
        }));

      rightMiniHeading = "Deadlines & Exams";
      rightMiniItems = [...dueSoonItems, ...upcomingExamItems].slice(0, 4);
      rightMiniEmpty =
        "No assignments due this week or upcoming exams scheduled for your semester.";
      rightMiniLinkTo = "/assignments";
      rightMiniLinkLabel = "All";
    } else {
      rightMiniItems = (data.exams || [])
        .filter((e) => e.date >= today)
        .slice(0, 4)
        .map((e) => ({
          key: `exam-${e._id}`,
          to: "/exams",
          badge: e.subject?.code?.slice(0, 4) || "EXAM",
          title: `${e.title} · ${e.subject?.name || ""}`,
          subtitle: `${e.date} · ${e.startTime} (${e.subject?.department || "Campus"})`,
        }));
    }
  }

  return (
    <div className="ums-dashboard-grid">
      {/* Left sticky profile rail */}
      <aside className="ums-profile-rail" aria-label="User summary">
        <div className="ums-profile-head">
          <div className="ums-avatar" aria-hidden="true">
            {getInitials(data?.student?.name || user?.name)}
          </div>
          <div>
            <h2>Hey, {firstName}</h2>
            <span className="ums-profile-id">
              {user?.role === "student" && data?.student?.rollNo
                ? data.student.rollNo
                : user?.role === "admin"
                  ? "System Admin"
                  : "Faculty Portal"}
            </span>
          </div>
        </div>

        <div className="ums-profile-meta">
          {user?.role === "student" && (
            <>
              <div className="ums-profile-field">
                <span>Department / Course</span>
                <strong>{data?.student?.department || "Not assigned"}</strong>
              </div>
              <div className="ums-profile-field">
                <span>Semester</span>
                <strong>
                  {data?.student?.semester
                    ? `Semester ${data.student.semester}`
                    : "—"}
                </strong>
              </div>
              <div className="ums-profile-field">
                <span>Contact</span>
                <strong>{data?.student?.phone || "Not added yet"}</strong>
              </div>
            </>
          )}
          {user?.role === "faculty" && (
            <>
              <div className="ums-profile-field">
                <span>Role</span>
                <strong>Faculty Member</strong>
              </div>
              <div className="ums-profile-field">
                <span>Active courses</span>
                <strong>{data?.subjects?.length ?? "—"} catalog subjects</strong>
              </div>
            </>
          )}
          {user?.role === "admin" && (
            <>
              <div className="ums-profile-field">
                <span>Role</span>
                <strong>Administrator</strong>
              </div>
              <div className="ums-profile-field">
                <span>Campus Directory</span>
                <strong>
                  {data?.students?.length ?? 0} students ·{" "}
                  {data?.faculty?.length ?? 0} faculty
                </strong>
              </div>
            </>
          )}
          <div className="ums-profile-field">
            <span>Email</span>
            <strong>{user?.email || "—"}</strong>
          </div>
          <div className="ums-profile-field">
            <span>Academic Term</span>
            <strong>2026–27 · Campus360</strong>
          </div>
        </div>

        <div className="ums-profile-actions">
          <Link to="/profile" className="btn btn-small btn-secondary">
            My profile
          </Link>
          {user?.role === "student" ? (
            <Link to="/tools" className="btn btn-small btn-primary">
              SGPA &amp; 75% tools
            </Link>
          ) : user?.role === "faculty" ? (
            <Link to="/attendance" className="btn btn-small btn-primary">
              Mark attendance
            </Link>
          ) : (
            <Link to="/users" className="btn btn-small btn-primary">
              Manage users
            </Link>
          )}
        </div>
      </aside>

      {/* Main center workspace */}
      <div className="ums-center-col">
        {isLoading && (
          <div className="alert alert-info">Loading academic records...</div>
        )}
        {error && <div className="alert alert-error">{error}</div>}

        {!isLoading && data && user?.role === "admin" && (
          <>
            <section>
              <div className="ums-section-head">
                <h2>Administration Overview</h2>
                <Link to="/students" className="btn btn-small btn-secondary">
                  Student records
                </Link>
              </div>
              <div className="ums-cards-row">
                <UmsRingCard
                  title="Enrolled Students"
                  countText={String(data.students.length)}
                  percentage={Math.min(100, data.students.length * 10 || 10)}
                  subLabel="Active student records"
                  colorIndex={0}
                />
                <UmsRingCard
                  title="Faculty Members"
                  countText={String(data.faculty.length)}
                  percentage={Math.min(100, data.faculty.length * 15 || 15)}
                  subLabel="Teaching department staff"
                  colorIndex={1}
                />
                <UmsRingCard
                  title="Active Subjects"
                  countText={String(data.subjects.length)}
                  percentage={Math.min(100, data.subjects.length * 10 || 10)}
                  subLabel="Offered courses"
                  colorIndex={2}
                />
                <UmsRingCard
                  title="Upcoming Exams"
                  countText={String(
                    data.exams.filter((e) => e.date >= today).length
                  )}
                  percentage={Math.min(
                    100,
                    data.exams.filter((e) => e.date >= today).length * 20 || 0
                  )}
                  subLabel="Scheduled dates"
                  colorIndex={3}
                />
              </div>
            </section>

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

            const todayDay = getTodayShortDay();
            const todaysFacultyClasses = (data.timetable || [])
              .filter(
                (slot) =>
                  slot.day === todayDay &&
                  ((user.profile &&
                    (slot.subject?.faculty?._id || slot.subject?.faculty) ===
                      user.profile) ||
                    (slot.subject?.facultyName || "").toLowerCase() ===
                      (user.name || "").toLowerCase())
              )
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <>
                <section>
                  <div className="ums-section-head">
                    <h2>Teaching Overview</h2>
                    <div className="actions-cell">
                      <Link
                        to="/attendance"
                        className="btn btn-small btn-primary"
                      >
                        Mark attendance
                      </Link>
                      <Link
                        to="/marks"
                        className="btn btn-small btn-secondary"
                      >
                        Enter marks
                      </Link>
                    </div>
                  </div>
                  <div className="ums-cards-row">
                    <UmsRingCard
                      title="Assigned Courses"
                      countText={String(assignedSubjects.length)}
                      percentage={Math.min(100, assignedSubjects.length * 25 || 0)}
                      subLabel="Active teaching load"
                      colorIndex={0}
                    />
                    <UmsRingCard
                      title={`Today (${todayDay})`}
                      countText={String(todaysFacultyClasses.length)}
                      percentage={Math.min(
                        100,
                        todaysFacultyClasses.length * 25 || 0
                      )}
                      subLabel="Classes scheduled today"
                      colorIndex={1}
                    />
                    <UmsRingCard
                      title="Upcoming Exams"
                      countText={String(
                        data.exams.filter((e) => e.date >= today).length
                      )}
                      percentage={Math.min(
                        100,
                        data.exams.filter((e) => e.date >= today).length * 20 || 0
                      )}
                      subLabel="Scheduled assessments"
                      colorIndex={2}
                    />
                    <UmsRingCard
                      title="Active Notices"
                      countText={String(data.notices.length)}
                      percentage={Math.min(100, data.notices.length * 20 || 0)}
                      subLabel="Campus bulletins"
                      colorIndex={3}
                    />
                  </div>
                </section>

                <section>
                  <div className="ums-section-head">
                    <h2>Today&apos;s Timetable ({todayDay})</h2>
                    <Link
                      to="/timetable"
                      className="btn btn-small btn-secondary"
                    >
                      Weekly timetable
                    </Link>
                  </div>
                  <div className="sheet">
                    {todaysFacultyClasses.length === 0 ? (
                      <EmptyState
                        title={`No classes scheduled for ${todayDay}`}
                        description="Your classes for today appear here once timetable slots for your subjects are added by an administrator."
                        actionLabel="View weekly timetable"
                        actionTo="/timetable"
                      />
                    ) : (
                      <div className="table-wrapper">
                        <table className="ledger-table">
                          <thead>
                            <tr>
                              <th className="col-mono">Time</th>
                              <th>Room No.</th>
                              <th>Subject</th>
                              <th>Department / Sem</th>
                            </tr>
                          </thead>
                          <tbody>
                            {todaysFacultyClasses.map((slot) => (
                              <tr key={slot._id}>
                                <td className="col-mono">
                                  {slot.startTime}–{slot.endTime}
                                </td>
                                <td>{slot.room}</td>
                                <td>
                                  <span className="badge badge-neutral">
                                    {slot.subject?.code}
                                  </span>{" "}
                                  {slot.subject?.name}
                                </td>
                                <td>
                                  {slot.department} · Sem {slot.semester}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>

                <section className="sheet">
                  <div className="sheet-header">
                    <h2>
                      {assignedSubjects.length > 0
                        ? `Assigned courses (${assignedSubjects.length})`
                        : `Course directory (${data.subjects.length})`}
                    </h2>
                    <Link
                      to="/assignments"
                      className="btn btn-small btn-secondary"
                    >
                      Assignments
                    </Link>
                  </div>

                  {displaySubjects.length === 0 ? (
                    <EmptyState
                      title="No courses assigned yet"
                      description="Subjects are created and assigned to faculty by an administrator. Browse the catalog or ask the academic office to assign your courses."
                      actionLabel="Browse subjects"
                      actionTo="/subjects"
                    />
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
                            <span className="badge badge-neutral">
                              {s.code}
                            </span>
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
              </>
            );
          })()}
        </>
      )}

      {!isLoading && data && user?.role === "student" && (
        <>
          {!user.profile ? (
            <section className="sheet">
              <EmptyState
                title="Student profile not linked"
                description="Your account is not linked to a student record yet. Ask an administrator on the Users page to connect your profile."
                actionLabel="Open my profile"
                actionTo="/profile"
              />
            </section>
          ) : (
            <>
              {(() => {
                const deptNorm = String(data.student?.department || "")
                  .trim()
                  .toLowerCase();
                const semNum = Number(data.student?.semester);

                // Subjects matching the signed-in student's department and semester
                const studentSubjects = (data.subjects || []).filter(
                  (s) =>
                    String(s.department || "")
                      .trim()
                      .toLowerCase() === deptNorm &&
                    Number(s.semester) === semNum
                );

                // Upcoming exams filtered for the student's department and semester
                const upcoming = (data.exams || []).filter(
                  (e) =>
                    e.date >= today &&
                    String(e.subject?.department || "")
                      .trim()
                      .toLowerCase() === deptNorm &&
                    Number(e.subject?.semester) === semNum
                );

                // Getting Started Checklist: disappears automatically once all 3 steps are done
                const profileDone = Boolean(
                  data.student?.phone &&
                    data.student?.department &&
                    data.student?.semester
                );
                const subjectsDone = checklistFlags.subjects;
                const noticesDone = checklistFlags.notices;
                const completedCount =
                  Number(profileDone) +
                  Number(subjectsDone) +
                  Number(noticesDone);
                const allChecklistDone =
                  profileDone && subjectsDone && noticesDone;

                const attendanceSummary = data.attendance?.summary || [];
                const threshold = data.attendance?.threshold || 75;

                return (
                  <>
                    {!allChecklistDone && (
                      <section
                        className="sheet"
                        aria-label="Getting started checklist"
                      >
                        <div className="sheet-header">
                          <h2>Getting started ({completedCount}/3)</h2>
                          <span className="badge badge-info">
                            Student onboarding
                          </span>
                        </div>
                        <ul className="checklist-list">
                          <li
                            className={
                              profileDone
                                ? "checklist-item done"
                                : "checklist-item"
                            }
                          >
                            <div className="checklist-left">
                              <span
                                className="checklist-tick"
                                aria-hidden="true"
                              >
                                {profileDone ? "✓" : "1"}
                              </span>
                              <div>
                                <strong>Complete your profile</strong>
                                <div className="muted-text">
                                  Verify your contact phone, department, and
                                  semester details.
                                </div>
                              </div>
                            </div>
                            <Link
                              to="/profile"
                              className="btn btn-small btn-secondary"
                            >
                              {profileDone ? "View profile" : "Complete"}
                            </Link>
                          </li>

                          <li
                            className={
                              subjectsDone
                                ? "checklist-item done"
                                : "checklist-item"
                            }
                          >
                            <div className="checklist-left">
                              <span
                                className="checklist-tick"
                                aria-hidden="true"
                              >
                                {subjectsDone ? "✓" : "2"}
                              </span>
                              <div>
                                <strong>Check your subjects</strong>
                                <div className="muted-text">
                                  Review the courses offered in{" "}
                                  {data.student?.department} Semester{" "}
                                  {data.student?.semester}.
                                </div>
                              </div>
                            </div>
                            <Link
                              to="/subjects"
                              onClick={() => markChecklistFlag("subjects")}
                              className="btn btn-small btn-secondary"
                            >
                              {subjectsDone ? "Checked" : "View subjects"}
                            </Link>
                          </li>

                          <li
                            className={
                              noticesDone
                                ? "checklist-item done"
                                : "checklist-item"
                            }
                          >
                            <div className="checklist-left">
                              <span
                                className="checklist-tick"
                                aria-hidden="true"
                              >
                                {noticesDone ? "✓" : "3"}
                              </span>
                              <div>
                                <strong>Read the latest notice</strong>
                                <div className="muted-text">
                                  Stay updated on timetables and department
                                  announcements.
                                </div>
                              </div>
                            </div>
                            <Link
                              to="/notices"
                              onClick={() => markChecklistFlag("notices")}
                              className="btn btn-small btn-secondary"
                            >
                              {noticesDone ? "Read" : "Read notices"}
                            </Link>
                          </li>
                        </ul>
                      </section>
                    )}

                    {attendanceSummary.some((item) => item.isLow) && (
                      <div className="alert alert-error">
                        Attendance below {threshold}% in{" "}
                        {attendanceSummary
                          .filter((item) => item.isLow)
                          .map(
                            (item) =>
                              `${item.subject.code} (${item.percentage}%)`
                          )
                          .join(", ")}
                        .
                      </div>
                    )}

                    {/* UMS Attendance Ring Cards Row */}
                    <section>
                      <div className="ums-section-head">
                        <h2>Attendance</h2>
                        <div className="actions-cell">
                          <Link
                            to="/tools"
                            className="btn btn-small btn-secondary"
                          >
                            75% Calculator
                          </Link>
                          <Link
                            to="/attendance"
                            className="btn btn-small btn-secondary"
                          >
                            Full report
                          </Link>
                        </div>
                      </div>
                      {attendanceSummary.length === 0 ? (
                        <div className="sheet">
                          <EmptyState
                            title="No classes marked yet"
                            description="No classes marked yet. Attendance ring cards appear here after your teacher marks the first class."
                            actionLabel="Try 75% calculator"
                            actionTo="/tools"
                          />
                        </div>
                      ) : (
                        <div className="ums-cards-row">
                          {attendanceSummary.map((row, idx) => (
                            <UmsRingCard
                              key={row.subject._id}
                              title={row.subject.name}
                              countText={`${row.presentClasses}/${row.totalClasses}`}
                              percentage={row.percentage}
                              isLow={row.isLow}
                              subLabel={
                                row.isLow
                                  ? `Below ${threshold}% minimum`
                                  : `On track · ${row.subject.code}`
                              }
                              colorIndex={idx}
                            />
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Today's Timetable moved directly under Attendance matching UMS flow */}

                    {(() => {
                      const todayDay = getTodayShortDay();
                      const todaysClasses = (data.timetable || [])
                        .filter(
                          (slot) =>
                            slot.day === todayDay &&
                            String(slot.department || "")
                              .trim()
                              .toLowerCase() === deptNorm &&
                            Number(slot.semester) === semNum
                        )
                        .sort((a, b) => a.startTime.localeCompare(b.startTime));

                      const todayMs = new Date(`${today}T00:00:00`).getTime();
                      const dueSoon = (data.assignments || []).filter((a) => {
                        if (!a.dueDate || a.dueDate < today) return false;
                        const dueMs = new Date(`${a.dueDate}T00:00:00`).getTime();
                        const daysLeft = Math.round(
                          (dueMs - todayMs) / (1000 * 60 * 60 * 24)
                        );
                        return daysLeft <= 7;
                      });

                      return (
                        <>
                          <section>
                            <div className="ums-section-head">
                              <h2>Today&apos;s Timetable ({todayDay})</h2>
                              <Link
                                to="/timetable"
                                className="btn btn-small btn-secondary"
                              >
                                Weekly timetable
                              </Link>
                            </div>
                            <div className="sheet">
                              {todaysClasses.length === 0 ? (
                                <EmptyState
                                  title={`No classes scheduled for ${todayDay}`}
                                  description="Your scheduled lectures and labs for today appear here once added by an administrator."
                                  actionLabel="View weekly timetable"
                                  actionTo="/timetable"
                                />
                              ) : (
                                <div className="table-wrapper">
                                  <table className="ledger-table">
                                    <thead>
                                      <tr>
                                        <th className="col-mono">Time</th>
                                        <th>Room No.</th>
                                        <th>Subject</th>
                                        <th>Faculty</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {todaysClasses.map((slot) => (
                                        <tr key={slot._id}>
                                          <td className="col-mono">
                                            {slot.startTime}–{slot.endTime}
                                          </td>
                                          <td>{slot.room}</td>
                                          <td>
                                            <span className="badge badge-neutral">
                                              {slot.subject?.code}
                                            </span>{" "}
                                            {slot.subject?.name}
                                          </td>
                                          <td>
                                            {slot.subject?.facultyName || "Lecture"}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </section>

                          <div
                            className="transcript-strip"
                            aria-label="Student transcript summary"
                          >
                            <div className="transcript-cell">
                              <div className="transcript-icon tone-indigo">
                                <MetricIcon type="grade" />
                              </div>
                              <div className="transcript-copy">
                                <span className="transcript-label">
                                  Overall percentage
                                </span>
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
                                <span className="transcript-label">
                                  SGPA / Grade
                                </span>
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
                                <span className="transcript-label">
                                  Upcoming exams
                                </span>
                                <span className="transcript-value">
                                  {upcoming.length}
                                </span>
                              </div>
                            </div>
                            <div className="transcript-cell">
                              <div className="transcript-icon tone-teal">
                                <MetricIcon type="notices" />
                              </div>
                              <div className="transcript-copy">
                                <span className="transcript-label">
                                  Due this week
                                </span>
                                <span className="transcript-value">
                                  {dueSoon.length}
                                </span>
                              </div>
                            </div>
                          </div>

                          <section className="sheet">
                            <div className="sheet-header">
                              <h2>
                                Your subjects this semester ({studentSubjects.length})
                              </h2>
                              <Link
                                to="/subjects"
                                onClick={() => markChecklistFlag("subjects")}
                                className="btn btn-small btn-secondary"
                              >
                                Course catalog
                              </Link>
                            </div>
                            {studentSubjects.length === 0 ? (
                              <EmptyState
                                title="No subjects listed for your semester yet"
                                description={`Courses for ${data.student?.department} Semester ${data.student?.semester} appear here once an administrator adds them to the catalog.`}
                                actionLabel="Browse all subjects"
                                actionTo="/subjects"
                              />
                            ) : (
                              <div className="module-grid">
                                {studentSubjects.map((s) => (
                                  <div
                                    key={s._id}
                                    className="module-card"
                                    style={{ flexDirection: "column" }}
                                    onClick={() => markChecklistFlag("subjects")}
                                  >
                                    <div
                                      style={{
                                        width: "100%",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                      }}
                                    >
                                      <span className="badge badge-neutral">
                                        {s.code}
                                      </span>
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
                                      <span className="module-card-title">
                                        {s.name}
                                      </span>
                                      <span className="module-card-desc">
                                        {s.faculty?.name ||
                                          s.facultyName ||
                                          "Faculty not assigned yet"}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </section>

                          <section className="sheet">
                            <div className="sheet-header">
                              <h2>Due soon assignments ({dueSoon.length})</h2>
                              <Link
                                to="/assignments"
                                className="btn btn-small btn-secondary"
                              >
                                All assignments
                              </Link>
                            </div>
                            {dueSoon.length === 0 ? (
                              <EmptyState
                                title="No assignments due in the next 7 days"
                                description="Assignments posted by your faculty for the next 7 days appear here."
                                actionLabel="Open assignments"
                                actionTo="/assignments"
                              />
                            ) : (
                              <div className="table-wrapper">
                                <table className="ledger-table">
                                  <thead>
                                    <tr>
                                      <th>Assignment</th>
                                      <th>Subject</th>
                                      <th className="col-mono">Due date</th>
                                      <th>Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {dueSoon.map((item) => (
                                      <tr key={item._id}>
                                        <td>{item.title}</td>
                                        <td>
                                          <span className="badge badge-neutral">
                                            {item.subject?.code}
                                          </span>{" "}
                                          {item.subject?.name}
                                        </td>
                                        <td className="col-mono">{item.dueDate}</td>
                                        <td>
                                          {item.mySubmission ? (
                                            <span
                                              className={`badge ${
                                                item.mySubmission.status ===
                                                "reviewed"
                                                  ? "badge-success"
                                                  : "badge-info"
                                              }`}
                                            >
                                              {item.mySubmission.status}
                                            </span>
                                          ) : (
                                            <span className="badge badge-warning">
                                              Pending
                                            </span>
                                          )}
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
                              emptyTitle="No classes marked yet"
                              emptyDescription="No classes marked yet. Subject attendance bars appear after your teacher marks the first class."
                              emptyActionLabel="Attendance calculator"
                              emptyActionTo="/tools"
                              items={attendanceSummary.map((row) => ({
                                label: `${row.subject.code} — ${row.subject.name}`,
                                value: row.percentage,
                                displayValue: `${row.percentage}%`,
                                colorClass: row.isLow
                                  ? "chart-danger"
                                  : "chart-success",
                              }))}
                            />
                            <BarChartSheet
                              title="Exam performance (%)"
                              fixedMax={100}
                              emptyTitle="No exam marks published yet"
                              emptyDescription="Your exam percentages, grades, and SGPA appear here once your faculty enters marks."
                              emptyActionLabel="Estimate SGPA"
                              emptyActionTo="/tools"
                              items={(data.marks?.results || []).map((res) => ({
                                label: `${res.exam?.title} (${res.exam?.subject?.code || ""})`,
                                value: res.percentage,
                                displayValue: `${res.percentage}% (${res.grade})`,
                                colorClass: res.passed ? "" : "chart-danger",
                              }))}
                            />
                          </div>
                        </>
                      );
                    })()}
                  </>
                );
              })()}
            </>
          )}
        </>
      )}
      </div>

      {/* Right announcements & upcoming schedule rail */}
      {!isLoading && data && (
        <UmsRightRail
          notices={latestNotices}
          onReadNotice={() => markChecklistFlag("notices")}
          miniHeading={rightMiniHeading}
          miniItems={rightMiniItems}
          miniEmptyText={rightMiniEmpty}
          miniLinkTo={rightMiniLinkTo}
          miniLinkLabel={rightMiniLinkLabel}
        />
      )}
    </div>
  );
}

export default Dashboard;
