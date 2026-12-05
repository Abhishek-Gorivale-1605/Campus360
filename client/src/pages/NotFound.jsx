import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section className="card home-card">
      <h1>404 - Page Not Found</h1>
      <p className="muted-text">
        The page you requested does not exist in Campus360.
      </p>
      <div className="home-actions">
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    </section>
  );
}

export default NotFound;
