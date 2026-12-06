const mongoose = require("mongoose");
const TimetableEntry = require("../models/TimetableEntry");
const Subject = require("../models/Subject");

const DAYS_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(hhmm) {
  const [hours, minutes] = String(hhmm).split(":").map(Number);
  return hours * 60 + minutes;
}

function sameDepartment(a, b) {
  return (
    String(a || "")
      .trim()
      .toLowerCase() ===
    String(b || "")
      .trim()
      .toLowerCase()
  );
}

function handleTimetableError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid timetable entry ID" });
  }
  return res.status(500).json({ message: "Server error" });
}

// Validate payload and check for overlapping slots in the same department, semester, and day
async function validateTimetablePayload(body, excludeId = null) {
  const { department, semester, day, startTime, endTime, subject, room } =
    body || {};

  if (
    !department ||
    semester === undefined ||
    semester === null ||
    String(semester).trim() === "" ||
    !day ||
    !startTime ||
    !endTime ||
    !subject ||
    !room
  ) {
    return {
      error:
        "Department, semester, day, start time, end time, subject, and room are required",
    };
  }

  const cleanDept = String(department).trim();
  const semNum = Number(semester);
  const cleanDay = String(day).trim();
  const cleanStart = String(startTime).trim();
  const cleanEnd = String(endTime).trim();
  const cleanRoom = String(room).trim();

  if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
    return { error: "Semester must be a whole number between 1 and 8" };
  }
  if (!DAYS_ORDER.includes(cleanDay)) {
    return { error: "Day must be one of Mon, Tue, Wed, Thu, Fri, or Sat" };
  }
  if (!TIME_RE.test(cleanStart) || !TIME_RE.test(cleanEnd)) {
    return { error: "Start and end times must be in HH:MM (24-hour) format" };
  }
  if (toMinutes(cleanEnd) <= toMinutes(cleanStart)) {
    return { error: "End time must be after start time" };
  }
  if (!mongoose.Types.ObjectId.isValid(subject)) {
    return { error: "Valid subject ID is required" };
  }

  const subjectDoc = await Subject.findById(subject);
  if (!subjectDoc) {
    return { notFound: "Subject not found" };
  }

  // Check overlapping slots for the same department, semester, and day
  const query = { semester: semNum, day: cleanDay };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  const sameDaySlots = await TimetableEntry.find(query).populate(
    "subject",
    "code name"
  );

  const newStart = toMinutes(cleanStart);
  const newEnd = toMinutes(cleanEnd);

  for (const existing of sameDaySlots) {
    if (!sameDepartment(existing.department, cleanDept)) continue;
    const exStart = toMinutes(existing.startTime);
    const exEnd = toMinutes(existing.endTime);

    if (newStart < exEnd && newEnd > exStart) {
      const code = existing.subject?.code || "Existing class";
      return {
        error: `Overlaps with ${code} (${existing.startTime}–${existing.endTime}) for ${cleanDept} Semester ${semNum} on ${cleanDay}`,
      };
    }
  }

  return {
    data: {
      department: cleanDept,
      semester: semNum,
      day: cleanDay,
      startTime: cleanStart,
      endTime: cleanEnd,
      subject: subjectDoc._id,
      room: cleanRoom,
    },
  };
}

// GET /api/timetable?department=&semester= (all authenticated users)
const getTimetable = async (req, res) => {
  try {
    const { department, semester } = req.query;
    const filter = {};

    if (semester !== undefined && semester !== "") {
      const semNum = Number(semester);
      if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
        return res
          .status(400)
          .json({ message: "Semester filter must be between 1 and 8" });
      }
      filter.semester = semNum;
    }

    let entries = await TimetableEntry.find(filter).populate(
      "subject",
      "name code department semester faculty facultyName"
    );

    if (department && String(department).trim()) {
      entries = entries.filter((item) =>
        sameDepartment(item.department, department)
      );
    }

    entries.sort((a, b) => {
      const dayDiff =
        DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return toMinutes(a.startTime) - toMinutes(b.startTime);
    });

    return res.status(200).json(entries);
  } catch (err) {
    return handleTimetableError(res, err);
  }
};

// POST /api/timetable (Admin only)
const createTimetableEntry = async (req, res) => {
  try {
    const result = await validateTimetablePayload(req.body);
    if (result.notFound) {
      return res.status(404).json({ message: result.notFound });
    }
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    const created = await TimetableEntry.create(result.data);
    const populated = await created.populate(
      "subject",
      "name code department semester faculty facultyName"
    );

    return res.status(201).json(populated);
  } catch (err) {
    return handleTimetableError(res, err);
  }
};

// PUT /api/timetable/:id (Admin only)
const updateTimetableEntry = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid timetable entry ID" });
    }

    const existing = await TimetableEntry.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Timetable entry not found" });
    }

    const result = await validateTimetablePayload(req.body, req.params.id);
    if (result.notFound) {
      return res.status(404).json({ message: result.notFound });
    }
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    const updated = await TimetableEntry.findByIdAndUpdate(
      req.params.id,
      result.data,
      { returnDocument: "after", runValidators: true }
    ).populate("subject", "name code department semester faculty facultyName");

    return res.status(200).json(updated);
  } catch (err) {
    return handleTimetableError(res, err);
  }
};

// DELETE /api/timetable/:id (Admin only)
const deleteTimetableEntry = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid timetable entry ID" });
    }

    const deleted = await TimetableEntry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Timetable entry not found" });
    }

    return res
      .status(200)
      .json({ message: "Timetable entry deleted successfully" });
  } catch (err) {
    return handleTimetableError(res, err);
  }
};

module.exports = {
  getTimetable,
  createTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
};
