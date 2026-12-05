function StudentTable({ students, onEdit, onDelete, deletingId, canEdit }) {
  if (students.length === 0) {
    return (
      <p className="empty-state">
        No students match your current search or filter. Clear the filters or add
        a new student record.
      </p>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="ledger-table">
        <thead>
          <tr>
            <th>Roll No</th>
            <th>Name</th>
            <th>Email</th>
            <th>Department</th>
            <th className="col-num">Semester</th>
            <th className="col-mono">Phone</th>
            {canEdit && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const studentId = student._id || student.id;
            const isDeleting = deletingId === studentId;

            return (
              <tr key={studentId}>
                <td className="col-mono">
                  <span className="badge badge-neutral">{student.rollNo}</span>
                </td>
                <td>{student.name}</td>
                <td>{student.email}</td>
                <td>{student.department}</td>
                <td className="col-num">{student.semester}</td>
                <td className="col-mono">{student.phone}</td>
                {canEdit && (
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="btn btn-small btn-secondary"
                      onClick={() => onEdit(student)}
                      disabled={isDeleting}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      onClick={() => onDelete(student)}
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

export default StudentTable;
