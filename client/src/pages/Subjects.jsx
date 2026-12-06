import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import SubjectForm from "../components/SubjectForm";
import SubjectTable from "../components/SubjectTable";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function Subjects() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [subjects, setSubjects] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [editingSubject, setEditingSubject] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    // Automatically tick the student's onboarding checklist item when viewing Subjects
    if (user?._id && user?.role === "student") {
      localStorage.setItem(`campus360_chk_subjects_${user._id}`, "1");
    }
  }, [user?._id, user?.role]);

  useEffect(() => {
    async function fetchSubjects() {
      setIsLoading(true);
      setError("");
      setSuccess("");
      try {
        const requests = [api.get("/subjects")];
        if (isAdmin) {
          requests.push(api.get("/faculty"));
        }
        const [subjectsRes, facultyRes] = await Promise.all(requests);
        const list = Array.isArray(subjectsRes.data)
          ? subjectsRes.data
          : subjectsRes.data?.subjects || subjectsRes.data?.data || [];
        setSubjects(list);
        if (facultyRes) {
          setFacultyList(Array.isArray(facultyRes.data) ? facultyRes.data : []);
        }
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load subjects."));
      } finally {
        setIsLoading(false);
      }
    }

    fetchSubjects();
  }, [isAdmin]);

  async function handleFormSubmit(formValues) {
    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (editingSubject) {
        const id = editingSubject._id || editingSubject.id;
        const response = await api.put(`/subjects/${id}`, formValues);
        const updated =
          response.data?.subject || response.data?.data || response.data;

        setSubjects((prev) =>
          prev.map((item) => ((item._id || item.id) === id ? updated : item))
        );
        setEditingSubject(null);
        setShowForm(false);
        setSuccess("Subject saved.");
      } else {
        const response = await api.post("/subjects", formValues);
        const created =
          response.data?.subject || response.data?.data || response.data;

        setSubjects((prev) => [created, ...prev]);
        setShowForm(false);
        setSuccess("Subject saved.");
      }
      return true;
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingSubject ? "Failed to update subject." : "Failed to add subject."
        )
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(subject) {
    const id = subject._id || subject.id;
    const confirmed = window.confirm(
      `Delete subject "${subject.name}" (${subject.code})?`
    );
    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/subjects/${id}`);
      setSubjects((prev) =>
        prev.filter((item) => (item._id || item.id) !== id)
      );

      if (editingSubject && (editingSubject._id || editingSubject.id) === id) {
        setEditingSubject(null);
        setShowForm(false);
      }
      setSuccess("Subject deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete subject."));
    } finally {
      setDeletingId(null);
    }
  }

  const departments = Array.from(
    new Set(subjects.map((s) => s.department).filter(Boolean))
  ).sort();

  const query = search.trim().toLowerCase();
  const filteredSubjects = subjects.filter((subject) => {
    const matchesSearch =
      !query ||
      (subject.name || "").toLowerCase().includes(query) ||
      (subject.code || "").toLowerCase().includes(query);
    const matchesDept =
      !departmentFilter || subject.department === departmentFilter;
    const matchesSem =
      !semesterFilter || String(subject.semester) === semesterFilter;
    return matchesSearch && matchesDept && matchesSem;
  });

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Subjects</h1>
          <p>
            {isAdmin
              ? "Manage course subjects, credits, and assigned faculty."
              : "Browse registered subjects by department and semester."}
          </p>
        </div>
        {isAdmin && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingSubject(null);
              setShowForm(true);
              setError("");
            }}
          >
            + Add subject
          </button>
        )}
      </div>

      {isLoading && <div className="alert alert-info">Loading subjects...</div>}
      {isSubmitting && (
        <div className="alert alert-info">Saving subject record...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting subject record...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && showForm && (
        <SubjectForm
          key={editingSubject ? editingSubject._id || editingSubject.id : "add"}
          facultyList={facultyList}
          initialData={editingSubject}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setEditingSubject(null);
            setShowForm(false);
          }}
          isSubmitting={isSubmitting}
        />
      )}

      <section className="sheet">
        <div className="table-toolbar">
          <h2>Course catalog ({filteredSubjects.length})</h2>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter subjects by department"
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
              aria-label="Filter subjects by semester"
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
              placeholder="Search name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search subjects by name or code"
            />
          </div>
        </div>

        <SubjectTable
          subjects={filteredSubjects}
          onEdit={(subject) => {
            setEditingSubject(subject);
            setShowForm(true);
            setError("");
          }}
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
            setEditingSubject(null);
            setShowForm(true);
            setError("");
          }}
        />
      </section>
    </div>
  );
}

export default Subjects;
