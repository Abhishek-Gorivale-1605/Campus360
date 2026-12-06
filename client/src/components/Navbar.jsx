import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import ThemeToggle from "./ThemeToggle";

function NavIcon({ name }) {
  const props = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </svg>
      );
    case "students":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "subjects":
      return (
        <svg {...props}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      );
    case "assignments":
      return (
        <svg {...props}>
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case "timetable":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "attendance":
      return (
        <svg {...props}>
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="m9 14 2 2 4-4" />
        </svg>
      );
    case "exams":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "marks":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case "departments":
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="9" y1="6" x2="9.01" y2="6" />
          <line x1="15" y1="6" x2="15.01" y2="6" />
          <path d="M9 22v-4h6v4" />
        </svg>
      );
    case "notices":
      return (
        <svg {...props}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "requests":
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "faculty":
      return (
        <svg {...props}>
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case "users":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case "tools":
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="8" y1="6" x2="16" y2="6" />
          <line x1="8" y1="11" x2="8.01" y2="11" />
          <line x1="12" y1="11" x2="12.01" y2="11" />
          <line x1="16" y1="11" x2="16.01" y2="11" />
          <line x1="8" y1="15" x2="8.01" y2="15" />
          <line x1="12" y1="15" x2="12.01" y2="15" />
          <line x1="16" y1="15" x2="16.01" y2="15" />
        </svg>
      );
    case "profile":
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case "logout":
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return null;
  }
}

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const moreRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return undefined;
    function handleOutside(e) {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setMoreOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [moreOpen]);

  if (!isAuthenticated) {
    return null;
  }

  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";
  const canViewStudents = isAdmin || user?.role === "faculty";

  // Primary horizontal links kept concise (6 max) so the topbar stays airy
  const primaryLinks = isAdmin
    ? [
        { to: "/", label: "Home", icon: "dashboard", end: true },
        { to: "/students", label: "Students", icon: "students" },
        { to: "/timetable", label: "Timetable", icon: "timetable" },
        { to: "/exams", label: "Examinations", icon: "exams" },
        { to: "/marks", label: "Marks", icon: "marks" },
        { to: "/users", label: "Users", icon: "users" },
      ]
    : [
        { to: "/", label: "Home", icon: "dashboard", end: true },
        { to: "/timetable", label: "Timetable", icon: "timetable" },
        { to: "/attendance", label: "Attendance", icon: "attendance" },
        { to: "/assignments", label: "Assignments", icon: "assignments" },
        { to: "/exams", label: "Examinations", icon: "exams" },
        { to: "/marks", label: "Results", icon: "marks" },
      ];

  // Grouped secondary items by role for the More dropdown & mobile menu
  const moreGroups = [
    {
      heading: "Academics",
      items: [
        ...(canViewStudents && !isAdmin
          ? [{ to: "/students", label: "Students", icon: "students" }]
          : []),
        { to: "/subjects", label: "Subjects", icon: "subjects" },
        ...(isAdmin
          ? [
              { to: "/attendance", label: "Attendance", icon: "attendance" },
              { to: "/assignments", label: "Assignments", icon: "assignments" },
            ]
          : []),
        ...(isStudent
          ? [{ to: "/tools", label: "Student Tools", icon: "tools" }]
          : []),
      ],
    },
    {
      heading: "Campus",
      items: [
        { to: "/notices", label: "Notices", icon: "notices" },
        {
          to: "/requests",
          label: isStudent ? "My Requests" : "Requests Inbox",
          icon: "requests",
        },
        { to: "/departments", label: "Departments", icon: "departments" },
      ],
    },
    ...(isAdmin
      ? [
          {
            heading: "Administration",
            items: [{ to: "/faculty", label: "Faculty", icon: "faculty" }],
          },
        ]
      : []),
  ];

  const isMoreActive = moreGroups.some((g) =>
    g.items.some((item) => location.pathname === item.to)
  );

  function closeAll() {
    setMenuOpen(false);
    setMoreOpen(false);
  }

  function handleLogout() {
    closeAll();
    logout();
    navigate("/login");
  }

  return (
    <header className="ums-header no-print">
      <div className="ums-header-inner">
        <NavLink to="/" className="ums-brand" onClick={closeAll}>
          <span className="ums-brand-mark" aria-hidden="true">
            C3
          </span>
          <span className="ums-brand-name">Campus360</span>
        </NavLink>

        {/* Desktop horizontal nav */}
        <nav className="ums-nav" aria-label="Main navigation">
          {primaryLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeAll}
              className={({ isActive }) =>
                isActive ? "ums-nav-link active" : "ums-nav-link"
              }
            >
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="ums-more-wrap" ref={moreRef}>
            <button
              type="button"
              className={
                isMoreActive || moreOpen
                  ? "ums-nav-link ums-more-btn active"
                  : "ums-nav-link ums-more-btn"
              }
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((prev) => !prev)}
            >
              <span>More</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {moreOpen && (
              <div className="ums-more-menu" role="menu">
                {moreGroups.map((group) => (
                  <div key={group.heading} className="ums-more-group">
                    <div className="ums-more-heading">{group.heading}</div>
                    {group.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={closeAll}
                        className={({ isActive }) =>
                          isActive ? "ums-more-item active" : "ums-more-item"
                        }
                      >
                        <NavIcon name={item.icon} />
                        <span>{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right actions: Bell, Profile/Password, Logout, Theme Switch */}
        <div className="ums-header-actions">
          <NotificationBell />
          <NavLink
            to="/profile"
            onClick={closeAll}
            className={({ isActive }) =>
              isActive ? "ums-action-link active" : "ums-action-link"
            }
          >
            <NavIcon name="profile" />
            <span className="ums-action-label">Profile</span>
          </NavLink>
          <button
            type="button"
            className="ums-action-link"
            onClick={handleLogout}
          >
            <NavIcon name="logout" />
            <span className="ums-action-label">Logout</span>
          </button>
          <ThemeToggle />

          <button
            type="button"
            className="ums-mobile-toggle"
            aria-expanded={menuOpen}
            aria-controls="ums-mobile-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {menuOpen && (
        <nav
          id="ums-mobile-drawer"
          className="ums-mobile-drawer"
          aria-label="Mobile navigation"
        >
          <div className="ums-more-group">
            <div className="ums-more-heading">Main</div>
            {primaryLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeAll}
                className={({ isActive }) =>
                  isActive ? "ums-more-item active" : "ums-more-item"
                }
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>

          {moreGroups.map((group) => (
            <div key={group.heading} className="ums-more-group">
              <div className="ums-more-heading">{group.heading}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={closeAll}
                  className={({ isActive }) =>
                    isActive ? "ums-more-item active" : "ums-more-item"
                  }
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}

          <div className="ums-more-group">
            <div className="ums-more-heading">Account</div>
            <NavLink
              to="/profile"
              onClick={closeAll}
              className={({ isActive }) =>
                isActive ? "ums-more-item active" : "ums-more-item"
              }
            >
              <NavIcon name="profile" />
              <span>My Profile &amp; Password</span>
            </NavLink>
            <button
              type="button"
              className="ums-more-item"
              onClick={handleLogout}
            >
              <NavIcon name="logout" />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

export default Navbar;
