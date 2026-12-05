import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, isAuthLoading, user } = useAuth();

  if (isAuthLoading) {
    return <div className="alert alert-info">Verifying session...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="sheet sheet-official">
        <h2>Access denied</h2>
        <p className="muted-text" style={{ marginTop: "0.35rem", marginBottom: 0 }}>
          Your account role ({user.role}) does not have permission to open this
          section.
        </p>
      </section>
    );
  }

  return children;
}

export default ProtectedRoute;
