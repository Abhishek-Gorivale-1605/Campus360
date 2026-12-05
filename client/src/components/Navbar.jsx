import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const canViewStudents =
    user?.role === "admin" || user?.role === "faculty";
  const isAdmin = user?.role === "admin";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          Campus360
        </NavLink>

        {isAuthenticated ? (
          <>
            <nav className="nav-links" aria-label="Main navigation">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Dashboard
              </NavLink>
              {canViewStudents && (
                <NavLink
                  to="/students"
                  className={({ isActive }) =>
                    isActive ? "nav-link active" : "nav-link"
                  }
                >
                  Students
                </NavLink>
              )}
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
              <NavLink
                to="/departments"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Departments
              </NavLink>
              <NavLink
                to="/notices"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Notices
              </NavLink>
              {isAdmin && (
                <>
                  <NavLink
                    to="/faculty"
                    className={({ isActive }) =>
                      isActive ? "nav-link active" : "nav-link"
                    }
                  >
                    Faculty
                  </NavLink>
                  <NavLink
                    to="/users"
                    className={({ isActive }) =>
                      isActive ? "nav-link active" : "nav-link"
                    }
                  >
                    Users
                  </NavLink>
                </>
              )}
            </nav>

            <div className="user-bar">
              <span className="user-pill">
                {user.name} ({user.role})
              </span>
              <button
                type="button"
                className="btn btn-small btn-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </>
        ) : (
          <nav className="nav-links" aria-label="Authentication navigation">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              Login
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}

export default Navbar;
