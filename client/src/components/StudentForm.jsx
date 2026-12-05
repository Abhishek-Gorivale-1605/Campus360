import { useState } from "react";

function buildInitialState(initialData) {
  if (!initialData) {
    return {
      name: "",
      rollNo: "",
      email: "",
      department: "",
      semester: "",
      phone: "",
    };
  }

  return {
    name: initialData.name || "",
    rollNo: initialData.rollNo || "",
    email: initialData.email || "",
    department: initialData.department || "",
    semester:
      initialData.semester !== undefined && initialData.semester !== null
        ? String(initialData.semester)
        : "",
    phone: initialData.phone || "",
  };
}

function StudentForm({ initialData, onSubmit, onCancel, isSubmitting }) {
  const [formData, setFormData] = useState(() =>
    buildInitialState(initialData)
  );
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear the field error as soon as the user starts fixing it
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validate() {
    const nextErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Name is required.";
    }
    if (!formData.rollNo.trim()) {
      nextErrors.rollNo = "Roll number is required.";
    }
    if (!formData.email.trim()) {
      nextErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!formData.department.trim()) {
      nextErrors.department = "Department is required.";
    }

    const semesterValue = Number(formData.semester);
    if (!String(formData.semester).trim()) {
      nextErrors.semester = "Semester is required.";
    } else if (
      !Number.isInteger(semesterValue) ||
      semesterValue < 1 ||
      semesterValue > 8
    ) {
      nextErrors.semester = "Semester must be a whole number from 1 to 8.";
    }

    if (!formData.phone.trim()) {
      nextErrors.phone = "Phone number is required.";
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      nextErrors.phone = "Phone number must be exactly 10 digits.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      name: formData.name.trim(),
      rollNo: formData.rollNo.trim(),
      email: formData.email.trim(),
      department: formData.department.trim(),
      semester: Number(formData.semester),
      phone: formData.phone.trim(),
    };

    const succeeded = await onSubmit(payload);
    // Reset only after a successful Add; on failure, keep inputs so user can fix them
    if (succeeded && !initialData) {
      setFormData(buildInitialState(null));
      setErrors({});
    }
  }

  const isEditing = Boolean(initialData);

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <div className="card-header">
        <h2>{isEditing ? "Edit Student" : "Add Student"}</h2>
        {isEditing && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel Edit
          </button>
        )}
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Aarav Sharma"
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="rollNo">Roll No</label>
          <input
            id="rollNo"
            name="rollNo"
            type="text"
            value={formData.rollNo}
            onChange={handleChange}
            placeholder="e.g. CS2024001"
          />
          {errors.rollNo && <span className="field-error">{errors.rollNo}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="e.g. aarav@college.edu"
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="department">Department</label>
          <input
            id="department"
            name="department"
            type="text"
            value={formData.department}
            onChange={handleChange}
            placeholder="e.g. Computer Science"
          />
          {errors.department && (
            <span className="field-error">{errors.department}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="semester">Semester (1-8)</label>
          <input
            id="semester"
            name="semester"
            type="number"
            min="1"
            max="8"
            value={formData.semester}
            onChange={handleChange}
            placeholder="1 to 8"
          />
          {errors.semester && (
            <span className="field-error">{errors.semester}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="phone">Phone (10 digits)</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            maxLength="10"
            value={formData.phone}
            onChange={handleChange}
            placeholder="e.g. 9876543210"
          />
          {errors.phone && <span className="field-error">{errors.phone}</span>}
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
              ? "Updating..."
              : "Adding..."
            : isEditing
              ? "Update Student"
              : "Add Student"}
        </button>
      </div>
    </form>
  );
}

export default StudentForm;
