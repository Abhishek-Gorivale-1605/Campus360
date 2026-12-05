import { Link } from "react-router-dom";

function Home() {
  return (
    <section className="card home-card">
      <h1>Campus360</h1>
      <p className="subtitle">
        College Academic and Examination Management System
      </p>
      <p>
        Manage student records, roll numbers, departments, semesters, and
        contact details from a single dashboard.
      </p>
      <div className="home-actions">
        <Link to="/students" className="btn btn-primary">
          Go to Students
        </Link>
        <Link to="/subjects" className="btn btn-secondary">
          Go to Subjects
        </Link>
        <Link to="/attendance" className="btn btn-secondary">
          Go to Attendance
        </Link>
        <Link to="/exams" className="btn btn-secondary">
          Go to Exams
        </Link>
        <Link to="/marks" className="btn btn-secondary">
          Go to Marks
        </Link>
      </div>
    </section>
  );
}

export default Home;
