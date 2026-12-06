import { useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_LABELS = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
};

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function isSubjectAssignedToFaculty(subject, user) {
  if (!user || user.role !== "faculty") return false;
  if (!subject) return false;
  const facultyId = subject.faculty?._id || subject.faculty;
  if (user.profile && facultyId) {
    return String(facultyId) === String(user.profile);
  }
  return (
    Boolean(subject.facultyName) &&
    Boolean(user.name) &&
    subject.facultyName.trim().toLowerCase() === user.name.trim().toLowerCase()
  );
}

const EMPTY_FORM = {
  department: "",
  semester: "1",
  day: "Mon",
  startTime: "09:00",
  endTime: "10:00",
  subject: "",
  room: "",
};

function Timetable() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isFaculty = user?.role === "faculty";
  const isStudent = user?.role === "student";

  const [entries, setEntries] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [studentProfile, setStudentProfile] = useState(null);

  const [departmentFilter, setDepartmentFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTimetable() {
      setIsLoading(true);
      setError("");
      try {
        const requests = [api.get("/timetable")];
        if (isAdmin) {
          requests.push(api.get("/subjects"));
        } else if (isStudent && user?.profile) {
          requests.push(api.get(`/students/${user.profile}`));
        }
        const [ttRes, secondRes] = await Promise.all(requests);
        if (cancelled) return;

        setEntries(Array.isArray(ttRes.data) ? ttRes.data : []);
        if (isAdmin && Array.isArray(secondRes?.data)) {
          setSubjects(secondRes.data);
        } else if (isStudent && secondRes?.data) {
          setStudentProfile(secondRes.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load timetable."));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadTimetable();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, isStudent, user?.profile]);

  function validateForm() {
    const next = {};
    if (!formData.department.trim()) next.department = "Enter a department.";
    const semNum = Number(formData.semester);
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      next.semester = "Semester must be 1 to 8.";
    }
    if (!DAYS.includes(formData.day)) next.day = "Select a day.";
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.startTime)) {
      next.startTime = "Use HH:MM format.";
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.endTime)) {
      next.endTime = "Use HH:MM format.";
    } else if (formData.endTime <= formData.startTime) {
      next.endTime = "End time must be after start time.";
    }
    if (!formData.subject) next.subject = "Select a subject.";
    if (!formData.room.trim()) next.room = "Enter a room or lab.";

    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSaveSlot(event) {
    event.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        department: formData.department.trim(),
        semester: Number(formData.semester),
        day: formData.day,
        startTime: formData.startTime,
        endTime: formData.endTime,
        subject: formData.subject,
        room: formData.room.trim(),
      };

      if (editingId) {
        const res = await api.put(`/timetable/${editingId}`, payload);
        setEntries((prev) =>
          prev.map((e) => (e._id === editingId ? res.data : e))
        );
        setSuccess("Timetable slot updated.");
      } else {
        const res = await api.post("/timetable", payload);
        setEntries((prev) => [...prev, res.data]);
        setSuccess("Timetable slot added.");
      }

      setShowForm(false);
      setEditingId("");
      setFormData(EMPTY_FORM);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save timetable slot."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteSlot(entry) {
    const ok = window.confirm(
      `Delete ${entry.subject?.code || "class"} slot on ${entry.day} (${entry.startTime}–${entry.endTime})?`
    );
    if (!ok) return;

    setDeletingId(entry._id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/timetable/${entry._id}`);
      setEntries((prev) => prev.filter((e) => e._id !== entry._id));
      setSuccess("Timetable slot deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete timetable slot."));
    } finally {
      setDeletingId("");
    }
  }

  function startEdit(entry) {
    setEditingId(entry._id);
    setFormData({
      department: entry.department || "",
      semester: String(entry.semester || "1"),
      day: entry.day || "Mon",
      startTime: entry.startTime || "09:00",
      endTime: entry.endTime || "10:00",
      subject: entry.subject?._id || "",
      room: entry.room || "",
    });
    setFormErrors({});
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  // Filter displayed entries by user role and active filters
  let visibleEntries = entries;
  if (isStudent) {
    if (!studentProfile) {
      visibleEntries = [];
    } else {
      const deptNorm = String(studentProfile.department || "")
        .trim()
        .toLowerCase();
      visibleEntries = entries.filter(
        (e) =>
          String(e.department || "")
            .trim()
            .toLowerCase() === deptNorm &&
          Number(e.semester) === Number(studentProfile.semester)
      );
    }
  } else if (isFaculty) {
    visibleEntries = entries.filter((e) =>
      isSubjectAssignedToFaculty(e.subject, user)
    );
  } else if (isAdmin) {
    visibleEntries = entries.filter((e) => {
      const matchesDept =
        !departmentFilter ||
        String(e.department || "")
          .trim()
          .toLowerCase() === departmentFilter.trim().toLowerCase();
      const matchesSem =
        !semesterFilter || Number(e.semester) === Number(semesterFilter);
      return matchesDept && matchesSem;
    });
  }

  const departmentOptions = Array.from(
    new Set(
      [...entries.map((e) => e.department), ...subjects.map((s) => s.department)]
        .filter(Boolean)
    )
  ).sort();

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <h1>Timetable</h1>
          <p>
            {isAdmin
              ? "Manage weekly class schedules and room allocations without overlapping slots."
              : isFaculty
                ? "Your weekly teaching timetable for assigned subjects."
                : studentProfile
                  ? `Weekly class timetable for ${studentProfile.department} · Semester ${studentProfile.semester}.`
                  : "Weekly class timetable for your department and semester."}
          </p>
        </div>

        {isAdmin && !showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingId("");
              setFormData({
                ...EMPTY_FORM,
                department: subjects[0]?.department || "",
                semester: String(subjects[0]?.semester || "1"),
                subject: subjects[0]?._id || "",
              });
              setFormErrors({});
              setShowForm(true);
              setError("");
              setSuccess("");
            }}
          >
            + Add slot
          </button>
        )}
      </div>

      {isLoading && <div className="alert alert-info">Loading timetable...</div>}
      {isSubmitting && (
        <div className="alert alert-info">Saving timetable slot...</div>
      )}
      {deletingId && (
        <div className="alert alert-info">Deleting timetable slot...</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {isAdmin && showForm && (
        <form
          className="sheet sheet-official"
          onSubmit={handleSaveSlot}
          noValidate
        >
          <div className="sheet-header">
            <h2>{editingId ? "Edit timetable slot" : "Add timetable slot"}</h2>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId("");
              }}
              disabled={isSubmitting}
            >
              Close
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="tt-subject">Subject</label>
              <select
                id="tt-subject"
                className={
                  formErrors.subject
                    ? "filter-select input-invalid"
                    : "filter-select"
                }
                value={formData.subject}
                onChange={(e) => {
                  const chosen = subjects.find((s) => s._id === e.target.value);
                  setFormData((prev) => ({
                    ...prev,
                    subject: e.target.value,
                    department: chosen?.department || prev.department,
                    semester: chosen?.semester
                      ? String(chosen.semester)
                      : prev.semester,
                  }));
                  if (formErrors.subject) {
                    setFormErrors((prev) => ({ ...prev, subject: "" }));
                  }
                }}
              >
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name} ({s.department}, Sem {s.semester})
                  </option>
                ))}
              </select>
              {formErrors.subject && (
                <span className="field-error">{formErrors.subject}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="tt-dept">Department</label>
              <input
                id="tt-dept"
                type="text"
                className={formErrors.department ? "input-invalid" : ""}
                value={formData.department}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    department: e.target.value,
                  }));
                  if (formErrors.department) {
                    setFormErrors((prev) => ({ ...prev, department: "" }));
                  }
                }}
                placeholder="e.g. Computer Science"
              />
              {formErrors.department && (
                <span className="field-error">{formErrors.department}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="tt-sem">Semester (1–8)</label>
              <select
                id="tt-sem"
                className="filter-select"
                value={formData.semester}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, semester: e.target.value }))
                }
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tt-day">Day</label>
              <select
                id="tt-day"
                className="filter-select"
                value={formData.day}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, day: e.target.value }))
                }
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {DAY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tt-start">Start time</label>
              <input
                id="tt-start"
                type="time"
                className={formErrors.startTime ? "input-invalid" : ""}
                value={formData.startTime}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    startTime: e.target.value,
                  }));
                  if (formErrors.startTime) {
                    setFormErrors((prev) => ({ ...prev, startTime: "" }));
                  }
                }}
              />
              {formErrors.startTime && (
                <span className="field-error">{formErrors.startTime}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="tt-end">End time</label>
              <input
                id="tt-end"
                type="time"
                className={formErrors.endTime ? "input-invalid" : ""}
                value={formData.endTime}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, endTime: e.target.value }));
                  if (formErrors.endTime) {
                    setFormErrors((prev) => ({ ...prev, endTime: "" }));
                  }
                }}
              />
              {formErrors.endTime && (
                <span className="field-error">{formErrors.endTime}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="tt-room">Room / Lab</label>
              <input
                id="tt-room"
                type="text"
                className={formErrors.room ? "input-invalid" : ""}
                value={formData.room}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, room: e.target.value }));
                  if (formErrors.room) {
                    setFormErrors((prev) => ({ ...prev, room: "" }));
                  }
                }}
                placeholder="e.g. Lab 204"
              />
              {formErrors.room && (
                <span className="field-error">{formErrors.room}</span>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Saving..."
                : editingId
                  ? "Update slot"
                  : "Save slot"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId("");
              }}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Weekly grid view */}
      <section className="sheet">
        <div className="table-toolbar">
          <h2>Weekly schedule ({visibleEntries.length} slots)</h2>
          {isAdmin && (
            <div className="filter-controls">
              <select
                className="filter-select"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Filter timetable by department"
              >
                <option value="">All departments</option>
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              <select
                className="filter-select"
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                aria-label="Filter timetable by semester"
              >
                <option value="">All semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {visibleEntries.length === 0 ? (
          isAdmin && (departmentFilter || semesterFilter) ? (
            <EmptyState
              title="No timetable slots match your filters"
              description="Clear the department or semester filter to view all scheduled class slots."
              actionLabel="Clear filters"
              onAction={() => {
                setDepartmentFilter("");
                setSemesterFilter("");
              }}
            />
          ) : (
            <EmptyState
              title="No timetable slots scheduled yet"
              description={
                isAdmin
                  ? "Weekly class slots appear here once you add timetable entries for departments and semesters."
                  : isFaculty
                    ? "Class slots for subjects assigned to you appear here once published by an administrator."
                    : "Your weekly class timetable appears here once published by the academic office."
              }
              actionLabel={isAdmin ? "+ Add slot" : undefined}
              onAction={
                isAdmin
                  ? () => {
                      setEditingId("");
                      setFormData(EMPTY_FORM);
                      setFormErrors({});
                      setShowForm(true);
                    }
                  : undefined
              }
            />
          )
        ) : (
          <div className="timetable-grid">
            {DAYS.map((day) => {
              const daySlots = visibleEntries
                .filter((e) => e.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));

              return (
                <div key={day} className="timetable-day-col">
                  <div className="timetable-day-head">
                    <strong>{DAY_LABELS[day]}</strong>
                    <span>{daySlots.length}</span>
                  </div>
                  {daySlots.length === 0 ? (
                    <p className="timetable-empty-day">No classes</p>
                  ) : (
                    <div className="timetable-slots">
                      {daySlots.map((slot) => (
                        <div key={slot._id} className="timetable-slot">
                          <div className="timetable-slot-time col-mono">
                            {slot.startTime}–{slot.endTime}
                          </div>
                          <div className="timetable-slot-title">
                            <span className="badge tone-teal">
                              {slot.subject?.code}
                            </span>{" "}
                            {slot.subject?.name}
                          </div>
                          <div className="timetable-slot-meta">
                            Room {slot.room}
                            {isFaculty || isAdmin
                              ? ` · ${slot.department} Sem ${slot.semester}`
                              : slot.subject?.facultyName
                                ? ` · ${slot.subject.facultyName}`
                                : ""}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {isAdmin && visibleEntries.length > 0 && (
        <section className="sheet">
          <div className="table-toolbar">
            <h2>Manage timetable entries ({visibleEntries.length})</h2>
          </div>
          <div className="table-wrapper">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th className="col-mono">Time</th>
                  <th>Subject</th>
                  <th>Department / Sem</th>
                  <th>Room</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((entry) => (
                  <tr key={entry._id}>
                    <td>{DAY_LABELS[entry.day] || entry.day}</td>
                    <td className="col-mono">
                      {entry.startTime}–{entry.endTime}
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {entry.subject?.code}
                      </span>{" "}
                      {entry.subject?.name}
                    </td>
                    <td>
                      {entry.department} · Sem {entry.semester}
                    </td>
                    <td>{entry.room}</td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => startEdit(entry)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeleteSlot(entry)}
                          disabled={deletingId === entry._id}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default Timetable;
