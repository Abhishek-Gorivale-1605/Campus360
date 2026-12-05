import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Home() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const canViewStudents = isAdmin || user?.role === "faculty";

  return (
    <section className="card home-card">
      <h1>Campus360</h1>
      <p className="subtitle">
        College Academic and Examination Management System
      </p>
      <p>
        Welcome, <strong>{user?.name}</strong> ({user?.role}). Use the quick
        links below to open your academic and examination modules.
      </p>
      <div className="home-actions">
        {canViewStudents && (
          <Link to="/students" className="btn btn-primary">
            Students
          </Link>
        )}
        <Link to="/subjects" className="btn btn-secondary">
          Subjects
        </Link>
        <Link to="/attendance" className="btn btn-secondary">
          Attendance
        </Link>
        <Link to="/exams" className="btn btn-secondary">
          Exams
        </Link>
        <Link to="/marks" className="btn btn-secondary">
          Marks
        </Link>
        <Link to="/departments" className="btn btn-secondary">
          Departments
        </Link>
        <Link to="/notices" className="btn btn-secondary">
          Notices
        </Link>
        {isAdmin && (
          <>
            <Link to="/faculty" className="btn btn-secondary">
              Faculty
            </Link>
            <Link to="/users" className="btn btn-secondary">
              Users
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

export default Home;
