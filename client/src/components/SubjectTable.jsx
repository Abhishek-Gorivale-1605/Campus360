function SubjectTable({ subjects, onEdit, onDelete, deletingId, canEdit }) {
  if (subjects.length === 0) {
    return (
      <p className="empty-state">
        No subjects match your current search or filter. Adjust your filters or
        add a subject.
      </p>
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
                  <span className="badge badge-neutral">{subject.code}</span>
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
