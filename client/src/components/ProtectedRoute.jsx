import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, isAuthLoading, user } = useAuth();

  if (isAuthLoading) {
    return <div className="alert alert-info">Checking session...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="card">
        <h2>Access Denied</h2>
        <p className="muted-text">
          You do not have permission to view this page as{" "}
          <strong>{user.role}</strong>.
        </p>
      </section>
    );
  }

  return children;
}

export default ProtectedRoute;
