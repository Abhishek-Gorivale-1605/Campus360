import EmptyState from "./EmptyState";

function SubjectTable({
  subjects,
  onEdit,
  onDelete,
  deletingId,
  canEdit,
  hasFilters,
  onClearFilters,
  onAdd,
}) {
  if (subjects.length === 0) {
    return hasFilters ? (
      <EmptyState
        title="No subjects match your filters"
        description="Adjust or clear your department, semester, and search filters to browse the full catalog."
        actionLabel="Clear filters"
        onAction={onClearFilters}
      />
    ) : (
      <EmptyState
        title="No subjects registered yet"
        description="Course subjects, credits, and assigned faculty appear here once created by an administrator."
        actionLabel={canEdit && onAdd ? "+ Add subject" : undefined}
        onAction={onAdd}
      />
    );
  }

  return (
    <div className="table-wrapper">
      <table className="ledger-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Subject name</th>
            <th>Department</th>
            <th className="col-num">Semester</th>
            <th className="col-num">Credits</th>
            <th>Assigned faculty</th>
            {canEdit && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {subjects.map((subject) => {
            const subjectId = subject._id || subject.id;
            const isDeleting = deletingId === subjectId;

            return (
              <tr key={subjectId}>
                <td className="col-mono">
                  <span className="badge tone-teal">{subject.code}</span>
                </td>
                <td>{subject.name}</td>
                <td>{subject.department}</td>
                <td className="col-num">{subject.semester}</td>
                <td className="col-num">{subject.credits}</td>
                <td>{subject.faculty?.name || subject.facultyName || "—"}</td>
                {canEdit && (
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="btn btn-small btn-secondary"
                      onClick={() => onEdit(subject)}
                      disabled={isDeleting}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      onClick={() => onDelete(subject)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default SubjectTable;
