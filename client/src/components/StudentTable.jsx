const AVATAR_TONES = [
  "tone-indigo",
  "tone-teal",
  "tone-amber",
  "tone-sky",
  "tone-violet",
  "tone-rose",
];

function getAvatarTone(name) {
  let sum = 0;
  for (const ch of String(name || "")) {
    sum += ch.charCodeAt(0);
  }
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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
                <td>
                  <div className="person-cell">
                    <span
                      className={`monogram ${getAvatarTone(student.name)}`}
                      aria-hidden="true"
                    >
                      {getInitials(student.name)}
                    </span>
                    <span>{student.name}</span>
                  </div>
                </td>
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
