import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section
      className="sheet sheet-official"
      style={{ maxWidth: "520px", margin: "2rem auto" }}
    >
      <h1 style={{ marginBottom: "0.4rem" }}>Page not found</h1>
      <p className="muted-text">
        The requested Campus360 route does not exist or has moved.
      </p>
      <div className="home-actions">
        <Link to="/" className="btn btn-primary">
          Return to dashboard
        </Link>
      </div>
    </section>
  );
}

export default NotFound;
