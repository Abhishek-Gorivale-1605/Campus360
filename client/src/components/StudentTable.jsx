function StudentTable({ students, onEdit, onDelete, deletingId, canEdit }) {
  if (students.length === 0) {
    return (
      <p className="empty-state">
        No students found. Add a student or clear the search filter.
      </p>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="student-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Roll No</th>
            <th>Email</th>
            <th>Department</th>
            <th>Semester</th>
            <th>Phone</th>
            {canEdit && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const studentId = student._id || student.id;
            const isDeleting = deletingId === studentId;

            return (
              <tr key={studentId}>
                <td>{student.name}</td>
                <td>{student.rollNo}</td>
                <td>{student.email}</td>
                <td>{student.department}</td>
                <td>{student.semester}</td>
                <td>{student.phone}</td>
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
