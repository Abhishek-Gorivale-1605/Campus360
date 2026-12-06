import { Link } from "react-router-dom";

// Shared plain-language empty state explaining what appears here, who adds it, and an optional next step
function EmptyState({ title, description, actionLabel, actionTo, onAction }) {
  return (
    <div className="empty-state empty-state-box">
      {title && <strong className="empty-state-title">{title}</strong>}
      <p className="empty-state-desc">{description}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-small btn-secondary">
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button
          type="button"
          className="btn btn-small btn-secondary"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
