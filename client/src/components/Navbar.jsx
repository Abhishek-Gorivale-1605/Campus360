import { NavLink } from "react-router-dom";

function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          Campus360
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/students"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Students
          </NavLink>
          <NavLink
            to="/subjects"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Subjects
          </NavLink>
          <NavLink
            to="/attendance"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Attendance
          </NavLink>
          <NavLink
            to="/exams"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Exams
          </NavLink>
          <NavLink
            to="/marks"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Marks
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
