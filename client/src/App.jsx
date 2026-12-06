import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Navbar from "./components/Navbar";
import NotificationBell from "./components/NotificationBell";
import ThemeToggle from "./components/ThemeToggle";
import ProtectedRoute from "./components/ProtectedRoute";
import Landing from "./Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Subjects from "./pages/Subjects";
import Assignments from "./pages/Assignments";
import Timetable from "./pages/Timetable";
import Requests from "./pages/Requests";
import Attendance from "./pages/Attendance";
import Exams from "./pages/Exams";
import Marks from "./pages/Marks";
import Departments from "./pages/Departments";
import Faculty from "./pages/Faculty";
import Notices from "./pages/Notices";
import Users from "./pages/Users";
import Tools from "./pages/Tools";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

const TODAY_LABEL = new Date().toLocaleDateString("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const PAGE_LABELS = {
  "/": "Dashboard",
  "/students": "Students",
  "/subjects": "Subjects",
  "/assignments": "Assignments",
  "/timetable": "Timetable",
  "/requests": "Requests",
  "/attendance": "Attendance",
  "/exams": "Examinations",
  "/marks": "Marks & Results",
  "/departments": "Departments",
  "/faculty": "Faculty",
  "/notices": "Notices",
  "/users": "User Accounts",
  "/tools": "Student Tools",
  "/profile": "My Profile",
};

function AppShell() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const currentLabel = PAGE_LABELS[location.pathname] || "Campus360";

  if (!isAuthenticated && location.pathname === "/") {
    return <Landing />;
  }
  if (!isAuthenticated && location.pathname === "/login") {
    return <Login />;
  }

  return (
    <div className={isAuthenticated ? "app-shell" : ""} data-role={user?.role}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Navbar />
      <div className={isAuthenticated ? "workspace-area" : ""}>
        {isAuthenticated && (
          <div className="topbar no-print">
            <div className="topbar-breadcrumb">
              <span>Campus360</span>
              <span>/</span>
              <strong>{currentLabel}</strong>
            </div>
            <div className="topbar-meta">
              <span>{TODAY_LABEL}</span>
              <span>·</span>
              <span>{user?.email}</span>
              <NotificationBell />
              <ThemeToggle />
              <span className="role-chip">{user?.role}</span>
            </div>
          </div>
        )}

        <main
          id="main-content"
          className={isAuthenticated ? "main-content" : "auth-main"}
        >
          {!isAuthenticated && (
            <div className="auth-theme-bar">
              <ThemeToggle />
            </div>
          )}
          <div
            className={isAuthenticated ? "page-container" : "auth-container"}
          >
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students"
                element={
                  <ProtectedRoute allowedRoles={["admin", "faculty"]}>
                    <Students />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/subjects"
                element={
                  <ProtectedRoute>
                    <Subjects />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assignments"
                element={
                  <ProtectedRoute>
                    <Assignments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/timetable"
                element={
                  <ProtectedRoute>
                    <Timetable />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/requests"
                element={
                  <ProtectedRoute>
                    <Requests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/attendance"
                element={
                  <ProtectedRoute>
                    <Attendance />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams"
                element={
                  <ProtectedRoute>
                    <Exams />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/marks"
                element={
                  <ProtectedRoute>
                    <Marks />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/departments"
                element={
                  <ProtectedRoute>
                    <Departments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <Faculty />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notices"
                element={
                  <ProtectedRoute>
                    <Notices />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <Users />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tools"
                element={
                  <ProtectedRoute>
                    <Tools />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
