import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import StudentForm from "../components/StudentForm";
import StudentTable from "../components/StudentTable";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function Students() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [editingStudent, setEditingStudent] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch the student list once when the page mounts
  useEffect(() => {
    async function fetchStudents() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const response = await api.get("/students");
        const list = Array.isArray(response.data)
          ? response.data
          : response.data?.students || response.data?.data || [];
        setStudents(list);
        setSuccess(`Loaded ${list.length} student(s).`);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load students."));
      } finally {
        setIsLoading(false);
      }
    }

    fetchStudents();
  }, []);

  async function handleFormSubmit(formValues) {
    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (editingStudent) {
        const id = editingStudent._id || editingStudent.id;
        const response = await api.put(`/students/${id}`, formValues);
        const updated =
          response.data?.student || response.data?.data || response.data;

        setStudents((prev) =>
          prev.map((item) => ((item._id || item.id) === id ? updated : item))
        );
        setEditingStudent(null);
        setSuccess("Student updated successfully.");
      } else {
        const response = await api.post("/students", formValues);
        const created =
          response.data?.student || response.data?.data || response.data;

        setStudents((prev) => [created, ...prev]);
        setSuccess("Student added successfully.");
      }
      return true;
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingStudent
            ? "Failed to update student."
            : "Failed to add student."
        )
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(student) {
    const id = student._id || student.id;
    const confirmed = window.confirm(
      `Delete student "${student.name}" (${student.rollNo})?`
    );
    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/students/${id}`);
      setStudents((prev) =>
        prev.filter((item) => (item._id || item.id) !== id)
      );

      // Exit edit mode if the deleted student was loaded in the form
      if (editingStudent && (editingStudent._id || editingStudent.id) === id) {
        setEditingStudent(null);
      }
      setSuccess("Student deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete student."));
    } finally {
      setDeletingId(null);
    }
  }

  // Build a sorted list of unique departments present in the loaded students
  const departments = Array.from(
    new Set(students.map((s) => s.department).filter(Boolean))
  ).sort();

  // Case-insensitive search plus optional department and semester filters
  const query = search.trim().toLowerCase();
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      !query ||
      (student.name || "").toLowerCase().includes(query) ||
      (student.rollNo || "").toLowerCase().includes(query);
    const matchesDept =
      !departmentFilter || student.department === departmentFilter;
    const matchesSem =
      !semesterFilter || String(student.semester) === semesterFilter;
    return matchesSearch && matchesDept && matchesSem;
  });

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>Students</h1>
        <p>Add, search, update, and remove student records.</p>
      </div>

      {isLoading && <div className="alert alert-info">Loading students...</div>}
      {isSubmitting && (
        <div className="alert alert-info">
          {editingStudent ? "Updating student..." : "Adding student..."}
        </div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting student...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && (
        <StudentForm
          key={editingStudent ? editingStudent._id || editingStudent.id : "add"}
          initialData={editingStudent}
          onSubmit={handleFormSubmit}
          onCancel={() => setEditingStudent(null)}
          isSubmitting={isSubmitting}
        />
      )}

      <section className="card">
        <div className="table-toolbar">
          <h2>Student List ({filteredStudents.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              aria-label="Filter by semester"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="search-input"
              placeholder="Search by name or roll no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search students by name or roll number"
            />
          </div>
        </div>

        <StudentTable
          students={filteredStudents}
          onEdit={(student) => setEditingStudent(student)}
          onDelete={handleDelete}
          deletingId={deletingId}
          canEdit={isAdmin}
        />
      </section>
    </div>
  );
}

export default Students;
