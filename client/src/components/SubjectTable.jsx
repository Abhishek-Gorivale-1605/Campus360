function SubjectTable({ subjects, onEdit, onDelete, deletingId, canEdit }) {
  if (subjects.length === 0) {
    return (
      <p className="empty-state">
        No subjects found. Add a subject or adjust your filters.
      </p>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="student-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Name</th>
            <th>Department</th>
            <th>Semester</th>
            <th>Credits</th>
            <th>Assigned Faculty</th>
            {canEdit && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {subjects.map((subject) => {
            const subjectId = subject._id || subject.id;
            const isDeleting = deletingId === subjectId;

            return (
              <tr key={subjectId}>
                <td>{subject.code}</td>
                <td>{subject.name}</td>
                <td>{subject.department}</td>
                <td>{subject.semester}</td>
                <td>{subject.credits}</td>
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
