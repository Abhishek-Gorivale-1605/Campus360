import { useState } from "react";

function buildInitialState(initialData) {
  if (!initialData) {
    return {
      name: "",
      code: "",
      department: "",
      semester: "",
      credits: "",
      faculty: "",
      facultyName: "",
    };
  }

  return {
    name: initialData.name || "",
    code: initialData.code || "",
    department: initialData.department || "",
    semester:
      initialData.semester !== undefined && initialData.semester !== null
        ? String(initialData.semester)
        : "",
    credits:
      initialData.credits !== undefined && initialData.credits !== null
        ? String(initialData.credits)
        : "",
    faculty: initialData.faculty?._id || initialData.faculty || "",
    facultyName: initialData.facultyName || "",
  };
}

function SubjectForm({
  facultyList = [],
  initialData,
  onSubmit,
  onCancel,
  isSubmitting,
}) {
  const [formData, setFormData] = useState(() =>
    buildInitialState(initialData)
  );
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validate() {
    const nextErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Enter the subject name.";
    }
    if (!formData.code.trim()) {
      nextErrors.code = "Enter a unique subject code, such as CS501.";
    }
    if (!formData.department.trim()) {
      nextErrors.department = "Enter the department name.";
    }

    const semesterValue = Number(formData.semester);
    if (!String(formData.semester).trim()) {
      nextErrors.semester = "Enter a semester from 1 to 8.";
    } else if (
      !Number.isInteger(semesterValue) ||
      semesterValue < 1 ||
      semesterValue > 8
    ) {
      nextErrors.semester = "Semester must be a whole number from 1 to 8.";
    }

    const creditsValue = Number(formData.credits);
    if (!String(formData.credits).trim()) {
      nextErrors.credits = "Enter credits from 1 to 10.";
    } else if (
      !Number.isInteger(creditsValue) ||
      creditsValue < 1 ||
      creditsValue > 10
    ) {
      nextErrors.credits = "Credits must be a whole number from 1 to 10.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    const selectedFaculty = facultyList.find((f) => f._id === formData.faculty);
    const payload = {
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
      department: formData.department.trim(),
      semester: Number(formData.semester),
      credits: Number(formData.credits),
      faculty: formData.faculty || null,
      facultyName: selectedFaculty
        ? selectedFaculty.name
        : formData.facultyName.trim(),
    };

    const succeeded = await onSubmit(payload);
    if (succeeded && !initialData) {
      setFormData(buildInitialState(null));
      setErrors({});
    }
  }

  const isEditing = Boolean(initialData);

  return (
    <form className="sheet sheet-official" onSubmit={handleSubmit} noValidate>
      <div className="sheet-header">
        <h2>{isEditing ? "Edit subject" : "Add new subject"}</h2>
        <button
          type="button"
          className="btn btn-small btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Close
        </button>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="subject-name">Subject name</label>
          <input
            id="subject-name"
            name="name"
            type="text"
            className={errors.name ? "input-invalid" : ""}
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Web Technology"
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="subject-code">Subject code</label>
          <input
            id="subject-code"
            name="code"
            type="text"
            className={errors.code ? "input-invalid" : ""}
            value={formData.code}
            onChange={handleChange}
            placeholder="e.g. CS501"
          />
          {errors.code && <span className="field-error">{errors.code}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="subject-department">Department</label>
          <input
            id="subject-department"
            name="department"
            type="text"
            className={errors.department ? "input-invalid" : ""}
            value={formData.department}
            onChange={handleChange}
            placeholder="e.g. Computer Science"
          />
          {errors.department && (
            <span className="field-error">{errors.department}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="subject-semester">Semester (1–8)</label>
          <input
            id="subject-semester"
            name="semester"
            type="number"
            min="1"
            max="8"
            className={errors.semester ? "input-invalid" : ""}
            value={formData.semester}
            onChange={handleChange}
            placeholder="1 to 8"
          />
          {errors.semester && (
            <span className="field-error">{errors.semester}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="subject-credits">Credits (1–10)</label>
          <input
            id="subject-credits"
            name="credits"
            type="number"
            min="1"
            max="10"
            className={errors.credits ? "input-invalid" : ""}
            value={formData.credits}
            onChange={handleChange}
            placeholder="e.g. 4"
          />
          {errors.credits && (
            <span className="field-error">{errors.credits}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="subject-faculty">Assigned faculty</label>
          {facultyList.length > 0 ? (
            <select
              id="subject-faculty"
              name="faculty"
              className="filter-select"
              value={formData.faculty}
              onChange={handleChange}
            >
              <option value="">Unassigned (optional)</option>
              {facultyList.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name} ({member.department})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="subject-faculty"
              name="facultyName"
              type="text"
              value={formData.facultyName}
              onChange={handleChange}
              placeholder="e.g. Dr. Meera Nair (optional)"
            />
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
            ? isEditing
              ? "Saving changes..."
              : "Saving subject..."
            : isEditing
              ? "Save changes"
              : "Save subject"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default SubjectForm;
