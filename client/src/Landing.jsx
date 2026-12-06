import { useState } from "react";
import { Link } from "react-router-dom";
import ThemeToggle from "./components/ThemeToggle";
import "./landing.css";

const PASS_MODES = {
  student: {
    label: "Student pass",
    accent: "student",
    initial: "A",
    name: "Aarav Sharma",
    meta: "CS2024001 · Semester 5",
    ringPct: 84,
    ringLabel: "Attendance",
    metricLabel: "Current SGPA",
    metricValue: "8.4",
    chip: "Above 75% requirement",
    nextLabel: "Next scheduled exam",
    nextValue: "CS501 Web Technology · Midterm",
  },
  faculty: {
    label: "Faculty desk",
    accent: "faculty",
    initial: "M",
    name: "Dr. Meera Nair",
    meta: "Computer Science · 3 assigned subjects",
    ringPct: 92,
    ringLabel: "Sheets marked",
    metricLabel: "Pending marks",
    metricValue: "2",
    chip: "Midterm entry open",
    nextLabel: "Next lecture register",
    nextValue: "CS501 Web Technology · Sem 5",
  },
  admin: {
    label: "Exam office",
    accent: "admin",
    initial: "E",
    name: "Examination Office",
    meta: "Academic Registrar · All departments",
    ringPct: 96,
    ringLabel: "Approvals cleared",
    metricLabel: "Active exams",
    metricValue: "6",
    chip: "Portal credentials active",
    nextLabel: "Latest desk action",
    nextValue: "Semester 5 timetable published",
  },
};

const ROLES = [
  {
    key: "admin",
    title: "Exam office",
    tag: "For admins",
    points: [
      "Manage students, faculty, departments and subjects",
      "Provision faculty, student, and admin portal logins",
      "Schedule exams and publish targeted notices",
    ],
  },
  {
    key: "faculty",
    title: "Faculty desk",
    tag: "For teachers",
    points: [
      "Mark daily attendance for assigned subjects",
      "Enter marks with automatic grades and pass status",
      "Track classes falling below the 75% threshold",
    ],
  },
  {
    key: "student",
    title: "Student pass",
    tag: "For students",
    points: [
      "Check subject-wise attendance percentage anytime",
      "View upcoming exam dates and room details",
      "Open and print your semester report card",
    ],
  },
];

function Landing() {
  const [passKey, setPassKey] = useState("student");
  const activePass = PASS_MODES[passKey];
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - activePass.ringPct / 100);

  return (
    <div className="lp" id="top">
      <a className="lp-skip" href="#lp-main">
        Skip to main content
      </a>

      <div className="lp-wrap">
        <nav className="lp-nav" aria-label="Main">
          <a className="lp-logo" href="#top">
            <i aria-hidden="true">C3</i>
            <span>Campus360</span>
          </a>
          <div className="lp-links">
            <a href="#desks">Three desks</a>
            <a href="#features">Capabilities</a>
            <a href="#access">Access steps</a>
            <ThemeToggle />
            <Link className="lp-btn lp-btn-line" to="/login">
              Sign in
            </Link>
          </div>
        </nav>

        <header className="lp-hero">
          <div className="lp-hero-copy">
            <h1>Your whole semester, on one pass.</h1>
            <p className="lp-lead">
              Campus360 keeps attendance registers, exam timetables, marks, and
              department notices in one shared academic record for students,
              teachers, and the examination office.
            </p>
            <div className="lp-actions">
              <Link className="lp-btn lp-btn-solid" to="/login">
                Sign in to portal
              </Link>
              <Link className="lp-btn lp-btn-line" to="/register">
                Create student account
              </Link>
            </div>
          </div>

          <aside
            className={`lp-pass lp-pass-${activePass.accent}`}
            aria-label="Interactive role preview pass"
          >
            <div className="lp-pass-switch" role="tablist" aria-label="Preview portal desk">
              {Object.entries(PASS_MODES).map(([key, mode]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={passKey === key}
                  className={passKey === key ? "lp-pill active" : "lp-pill"}
                  onClick={() => setPassKey(key)}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className="lp-pass-head">
              <span className="lp-avatar" aria-hidden="true">
                {activePass.initial}
              </span>
              <div>
                <strong>{activePass.name}</strong>
                <span>{activePass.meta}</span>
              </div>
            </div>

            <div className="lp-stats">
              <div className="lp-ring-wrap">
                <svg className="lp-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle className="bg" cx="50" cy="50" r={radius} />
                  <circle
                    className="fg"
                    cx="50"
                    cy="50"
                    r={radius}
                    style={{
                      strokeDasharray: circumference,
                      strokeDashoffset: dashOffset,
                    }}
                  />
                </svg>
                <span>{activePass.ringPct}%</span>
              </div>
              <div>
                <span className="lp-small">{activePass.metricLabel}</span>
                <div className="lp-sgpa">{activePass.metricValue}</div>
                <span className="lp-chip">{activePass.chip}</span>
              </div>
            </div>

            <div className="lp-perf" aria-hidden="true" />
            <div className="lp-next">
              <span className="lp-small">{activePass.nextLabel}</span>
              <strong>{activePass.nextValue}</strong>
            </div>
          </aside>
        </header>
      </div>

      <main id="lp-main">
        <section className="lp-section" id="desks">
          <div className="lp-wrap">
            <h2>Three desks, one system</h2>
            <p className="lp-sub">
              Every role opens its own accent and toolset after sign-in, backed
              by a single academic database.
            </p>
            <div className="lp-roles">
              {ROLES.map((r) => (
                <article key={r.key} className={`lp-role lp-role-${r.key}`}>
                  <header>
                    <span>{r.tag}</span>
                    <h3>{r.title}</h3>
                  </header>
                  <ul>
                    {r.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-alt" id="features">
          <div className="lp-wrap">
            <h2>Built around what a semester needs</h2>
            <div className="lp-features">
              <article>
                <h3>Attendance that warns early</h3>
                <p>
                  Percentages calculate per subject automatically, flagging
                  records under 75% for students and assigned faculty.
                </p>
                <div className="lp-bars" aria-hidden="true">
                  <span style={{ width: "92%" }} />
                  <span style={{ width: "81%" }} />
                  <span className="low" style={{ width: "64%" }} />
                </div>
              </article>
              <article>
                <h3>Exam schedules and hall tickets</h3>
                <p>
                  Published timetables appear on student and faculty dashboards
                  with subject codes, dates, and rooms.
                </p>
                <div className="lp-stub" aria-hidden="true">
                  <strong>12 JAN</strong>
                  <span>Hall A · 10:00</span>
                </div>
              </article>
              <article>
                <h3>Marks, grades, and SGPA transcripts</h3>
                <p>
                  Enter marks once per exam. Grades, pass/fail outcomes, and
                  printable report cards update right away.
                </p>
                <div className="lp-stamp" aria-hidden="true">
                  Pass · A
                </div>
              </article>
              <article>
                <h3>Notices scoped to the right class</h3>
                <p>
                  Broadcast campus-wide, by department, or to a specific
                  semester so announcements reach the intended cohort.
                </p>
                <div className="lp-notice" aria-hidden="true">
                  <b>Semester 5</b> Lab schedule updated
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="lp-section" id="access">
          <div className="lp-wrap">
            <h2>Getting started takes three steps</h2>
            <ol className="lp-steps">
              <li>
                <b>1</b>
                <h3>Enter your details</h3>
                <p>
                  Register with your name, roll number, department, semester,
                  phone, and email.
                </p>
              </li>
              <li>
                <b>2</b>
                <h3>Instant student profile</h3>
                <p>
                  Your Campus360 student record is created or linked automatically
                  with immediate login access.
                </p>
              </li>
              <li>
                <b>3</b>
                <h3>Open your dashboard</h3>
                <p>
                  Track subject-wise attendance, exam dates, report cards, and
                  notices right away.
                </p>
              </li>
            </ol>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <span>Campus360 · Academic and Examination Management Portal</span>
          <div className="lp-foot-links">
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create student account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
