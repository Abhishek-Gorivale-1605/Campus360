import { useState } from "react";

function buildInitialState(initialData) {
  if (!initialData) {
    return {
      title: "",
      subject: "",
      date: "",
      startTime: "10:00",
      durationMinutes: "120",
      maxMarks: "100",
      passMarks: "40",
    };
  }

  return {
    title: initialData.title || "",
    subject: initialData.subject?._id || initialData.subject || "",
    date: initialData.date || "",
    startTime: initialData.startTime || "",
    durationMinutes:
      initialData.durationMinutes !== undefined
        ? String(initialData.durationMinutes)
        : "",
    maxMarks:
      initialData.maxMarks !== undefined ? String(initialData.maxMarks) : "",
    passMarks:
      initialData.passMarks !== undefined ? String(initialData.passMarks) : "",
  };
}

function ExamForm({
  subjects,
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

    if (!formData.title.trim()) {
      nextErrors.title = "Enter an exam title, such as Midterm Examination.";
    }
    if (!formData.subject) {
      nextErrors.subject = "Select a subject for this exam.";
    }
    if (!formData.date || !/^\d{4}-\d{2}-\d{2}$/.test(formData.date)) {
      nextErrors.date = "Select a valid exam date.";
    }
    if (!formData.startTime.trim()) {
      nextErrors.startTime = "Enter the exam start time.";
    }

    const duration = Number(formData.durationMinutes);
    if (!String(formData.durationMinutes).trim()) {
      nextErrors.durationMinutes = "Enter the duration in minutes.";
    } else if (!Number.isInteger(duration) || duration < 1) {
      nextErrors.durationMinutes =
        "Duration must be a whole number of at least 1 minute.";
    }

    const max = Number(formData.maxMarks);
    if (!String(formData.maxMarks).trim()) {
      nextErrors.maxMarks = "Enter the maximum marks.";
    } else if (Number.isNaN(max) || max < 1) {
      nextErrors.maxMarks = "Maximum marks must be at least 1.";
    }

    const pass = Number(formData.passMarks);
    if (!String(formData.passMarks).trim()) {
      nextErrors.passMarks = "Enter the passing marks.";
    } else if (Number.isNaN(pass) || pass < 0) {
      nextErrors.passMarks = "Passing marks cannot be negative.";
    } else if (!Number.isNaN(max) && pass > max) {
      nextErrors.passMarks = "Passing marks cannot exceed maximum marks.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      title: formData.title.trim(),
      subject: formData.subject,
      date: formData.date,
      startTime: formData.startTime.trim(),
      durationMinutes: Number(formData.durationMinutes),
      maxMarks: Number(formData.maxMarks),
      passMarks: Number(formData.passMarks),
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
        <h2>{isEditing ? "Edit examination" : "Schedule examination"}</h2>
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
          <label htmlFor="exam-title">Exam title</label>
          <input
            id="exam-title"
            name="title"
            type="text"
            className={errors.title ? "input-invalid" : ""}
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Midterm Examination"
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="exam-subject">Subject</label>
          <select
            id="exam-subject"
            name="subject"
            className={
              errors.subject ? "filter-select input-invalid" : "filter-select"
            }
            value={formData.subject}
            onChange={handleChange}
          >
            <option value="">Select subject</option>
            {subjects.map((subj) => (
              <option key={subj._id} value={subj._id}>
                {subj.code} — {subj.name} ({subj.department}, Sem{" "}
                {subj.semester})
              </option>
            ))}
          </select>
          {errors.subject && (
            <span className="field-error">{errors.subject}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="exam-date">Exam date</label>
          <input
            id="exam-date"
            name="date"
            type="date"
            className={errors.date ? "input-invalid" : ""}
            value={formData.date}
            onChange={handleChange}
          />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="exam-time">Start time</label>
          <input
            id="exam-time"
            name="startTime"
            type="time"
            className={errors.startTime ? "input-invalid" : ""}
            value={formData.startTime}
            onChange={handleChange}
          />
          {errors.startTime && (
            <span className="field-error">{errors.startTime}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="exam-duration">Duration (minutes)</label>
          <input
            id="exam-duration"
            name="durationMinutes"
            type="number"
            min="1"
            className={errors.durationMinutes ? "input-invalid" : ""}
            value={formData.durationMinutes}
            onChange={handleChange}
          />
          {errors.durationMinutes && (
            <span className="field-error">{errors.durationMinutes}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="exam-max">Maximum marks</label>
          <input
            id="exam-max"
            name="maxMarks"
            type="number"
            min="1"
            className={errors.maxMarks ? "input-invalid" : ""}
            value={formData.maxMarks}
            onChange={handleChange}
          />
          {errors.maxMarks && (
            <span className="field-error">{errors.maxMarks}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="exam-pass">Passing marks</label>
          <input
            id="exam-pass"
            name="passMarks"
            type="number"
            min="0"
            className={errors.passMarks ? "input-invalid" : ""}
            value={formData.passMarks}
            onChange={handleChange}
          />
          {errors.passMarks && (
            <span className="field-error">{errors.passMarks}</span>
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
              : "Scheduling exam..."
            : isEditing
              ? "Save changes"
              : "Save exam"}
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

export default ExamForm;
