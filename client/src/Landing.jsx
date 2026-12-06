import { Link } from "react-router-dom";
import "./landing.css";

const ROLES = [
  {
    key: "admin",
    title: "Exam office",
    tag: "For admins",
    points: [
      "Add students, faculty and subjects",
      "Approve new registrations",
      "Schedule exams and post notices",
    ],
  },
  {
    key: "faculty",
    title: "Faculty desk",
    tag: "For teachers",
    points: [
      "Mark attendance in a few taps",
      "Enter marks and see grades instantly",
      "Send notices to a department or semester",
    ],
  },
  {
    key: "student",
    title: "Student pass",
    tag: "For students",
    points: [
      "See attendance for every subject",
      "Check exam dates and results",
      "Print your report card",
    ],
  },
];

function Landing() {
  return (
    <div className="lp">
      <div className="lp-wrap">
        <nav className="lp-nav" aria-label="Main">
          <a className="lp-logo" href="#top">
            <i aria-hidden="true">C3</i>Campus360
          </a>
          <div className="lp-links">
            <a href="#desks">Who it's for</a>
            <a href="#features">What it does</a>
            <a href="#access">Getting access</a>
            <Link className="lp-btn lp-btn-line" to="/login">Sign in</Link>
          </div>
        </nav>

        <header className="lp-hero" id="top">
          <div>
            <h1>Your whole semester, on one pass.</h1>
            <p className="lp-lead">
              Campus360 keeps attendance, exam schedules, marks and notices in
              one shared record, so students, teachers and the exam office stop
              chasing spreadsheets.
            </p>
            <div className="lp-actions">
              <Link className="lp-btn lp-btn-solid" to="/login">Sign in</Link>
              <Link className="lp-btn lp-btn-line" to="/register">Request access</Link>
            </div>
          </div>

          <aside className="lp-pass" aria-label="Sample student pass">
            <div className="lp-pass-head">
              <span className="lp-avatar" aria-hidden="true">A</span>
              <div>
                <strong>Aarav</strong>
                <span>CS2024001 · Semester 3</span>
              </div>
            </div>
            <div className="lp-stats">
              <div className="lp-ring-wrap">
                <svg className="lp-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle className="bg" cx="50" cy="50" r="44" />
                  <circle className="fg" cx="50" cy="50" r="44" />
                </svg>
                <span>82%</span>
              </div>
              <div>
                <span className="lp-small">SGPA</span>
                <div className="lp-sgpa">8.4</div>
                <span className="lp-chip">Attendance above 75%</span>
              </div>
            </div>
            <div className="lp-perf" aria-hidden="true" />
            <div className="lp-next">
              <span className="lp-small">Next exam</span>
              <strong>Data Structures · Midterm</strong>
            </div>
            <p className="lp-sample">Sample data</p>
          </aside>
        </header>
      </div>

      <section className="lp-section" id="desks">
        <div className="lp-wrap">
          <h2>Three desks, one system</h2>
          <p className="lp-sub">Everyone signs in to their own view, with only the tools they need.</p>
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
          <h2>Built around what a semester actually needs</h2>
          <div className="lp-features">
            <article>
              <h3>Attendance that warns early</h3>
              <p>Percentages are worked out per subject, and anything under 75% is flagged for the student and the teacher.</p>
              <div className="lp-bars" aria-hidden="true">
                <span style={{ width: "92%" }} />
                <span style={{ width: "81%" }} />
                <span className="low" style={{ width: "64%" }} />
              </div>
            </article>
            <article>
              <h3>Exam dates and hall tickets</h3>
              <p>Schedules are published once and appear on every student's dashboard, ready to print.</p>
              <div className="lp-stub" aria-hidden="true">
                <strong>12 JAN</strong>
                <span>Hall A · 10:00</span>
              </div>
            </article>
            <article>
              <h3>Results with grades and SGPA</h3>
              <p>Marks go in once. Grades, pass or fail, and SGPA are calculated for you, with a printable report card.</p>
              <div className="lp-stamp" aria-hidden="true">Pass · A</div>
            </article>
            <article>
              <h3>Notices that reach the right class</h3>
              <p>Post to everyone, one department, or one semester. Students only see what applies to them.</p>
              <div className="lp-notice" aria-hidden="true">
                <b>Semester 3</b> Lab timetable updated
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="lp-section" id="access">
        <div className="lp-wrap">
          <h2>Getting access takes three steps</h2>
          <ol className="lp-steps">
            <li><b>1</b><h3>Request access</h3><p>Register with your roll number, department and semester.</p></li>
            <li><b>2</b><h3>Wait for approval</h3><p>The exam office checks the request and approves it.</p></li>
            <li><b>3</b><h3>Sign in</h3><p>Open your dashboard and see everything that applies to you.</p></li>
          </ol>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <span>Campus360 · College Academic and Examination Management System</span>
          <span>A Web Technology lab project, built with the MERN stack.</span>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
