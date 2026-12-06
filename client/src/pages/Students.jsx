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
  const [showForm, setShowForm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
        setShowForm(false);
        setSuccess("Student saved.");
      } else {
        const response = await api.post("/students", formValues);
        const created =
          response.data?.student || response.data?.data || response.data;

        setStudents((prev) => [created, ...prev]);
        setShowForm(false);
        setSuccess("Student saved.");
      }
      return true;
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingStudent ? "Failed to update student." : "Failed to add student."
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

      if (editingStudent && (editingStudent._id || editingStudent.id) === id) {
        setEditingStudent(null);
        setShowForm(false);
      }
      setSuccess("Student deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete student."));
    } finally {
      setDeletingId(null);
    }
  }

  function openAddForm() {
    setEditingStudent(null);
    setShowForm(true);
    setError("");
  }

  function openEditForm(student) {
    setEditingStudent(student);
    setShowForm(true);
    setError("");
  }

  function closeForm() {
    setEditingStudent(null);
    setShowForm(false);
  }

  const departments = Array.from(
    new Set(students.map((s) => s.department).filter(Boolean))
  ).sort();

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
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Students</h1>
          <p>
            {isAdmin
              ? "Search, filter, enroll, and update student records."
              : "Browse enrolled students by department and semester."}
          </p>
        </div>
        {isAdmin && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddForm}
          >
            + Add student
          </button>
        )}
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading student directory...</div>
      )}
      {isSubmitting && (
        <div className="alert alert-info">Saving student record...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting student record...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && showForm && (
        <StudentForm
          key={editingStudent ? editingStudent._id || editingStudent.id : "add"}
          initialData={editingStudent}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
          isSubmitting={isSubmitting}
        />
      )}

      <section className="sheet">
        <div className="table-toolbar">
          <h2>Enrolled students ({filteredStudents.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
            >
              <option value="">All departments</option>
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
              <option value="">All semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="search-input"
              placeholder="Search name or roll no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search students by name or roll number"
            />
          </div>
        </div>

        <StudentTable
          students={filteredStudents}
          onEdit={openEditForm}
          onDelete={handleDelete}
          deletingId={deletingId}
          canEdit={isAdmin}
          hasFilters={Boolean(
            search.trim() || departmentFilter || semesterFilter
          )}
          onClearFilters={() => {
            setSearch("");
            setDepartmentFilter("");
            setSemesterFilter("");
          }}
          onAdd={() => {
            setEditingStudent(null);
            setShowForm(true);
            setError("");
          }}
        />
      </section>
    </div>
  );
}

export default Students;
