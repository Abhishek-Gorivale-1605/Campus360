# Campus360 — Product Requirements Document (PRD)

## Phase 1: Core Academic & Examination Portal
Campus360 provides role-based academic management across **Admin**, **Faculty**, and **Student** accounts using MongoDB Atlas, Express.js, React (Vite), and JWT authentication:
- **Authentication & Profiles:** Direct student self-registration (creating a new `Student` record and `User`), JWT login, profile phone editing (`PUT /api/auth/me`), and password changes (`PUT /api/auth/change-password`).
- **Academic Setup:** Departments, Faculty directory, Student records, and Subject catalog with faculty assignment.
- **Attendance & Marks:** Subject-scoped attendance registers (highlighting `< 75%`), exam timetables, marks entry (`O/A/B/C/D/F` scale, pass/fail, SGPA), CSV exports, and printable student report cards.
- **Notices & Onboarding:** Audience-targeted notices (`all`, `department`, `semester`), student onboarding checklist, due-soon widgets, and client-side Attendance & SGPA calculators.

---

## Phase 2: Assignments & In-App Notifications

### A. Assignments & Submissions
- **Goal:** Let faculty publish coursework for their assigned subjects, collect online student submissions (text or link, no file uploads), flag late submissions, and provide review remarks.
- **Data Models:**
  - `Assignment`: `title`, `description`, `subject` (ref `Subject`), `dueDate` (`YYYY-MM-DD`), `createdBy` (ref `User`).
  - `Submission`: `assignment` (ref `Assignment`), `student` (ref `Student`), `answerText`, `link`, `submittedAt`, `isLate`, `status` (`submitted` | `reviewed`), `remarks`. Enforces a unique index on `{ assignment, student }`.
- **Role & Ownership Rules:**
  - **Faculty:** Can create, edit, and delete assignments only for their own assigned subjects; can view and review submissions (`PUT /api/assignments/submissions/:submissionId/review`) only for their own subjects.
  - **Student:** Can view assignments matching their `department` and `semester`, submit or update a submission before/on the due date, see late flags on overdue initial submissions, and view review status/remarks.
  - **Admin:** Read-only access to all assignments and submissions across departments.

### B. Notifications
- **Goal:** Give every signed-in user timely alerts in the topbar without leaving the current page.
- **Data Model (`Notification`):** `user` (ref `User`), `type`, `message`, `link`, `read` (`Boolean`), `createdAt`.
- **Automatic Triggers:** Notifications are created when a notice is posted to a user's audience, marks are saved for a student, an assignment is posted for a student's class, an assignment submission is reviewed, or a student's attendance for a subject drops below 75%.
- **API & UI:** `GET /api/notifications` (current user only, newest first), `PUT /api/notifications/:id/read` (owner check), `PUT /api/notifications/read-all`. Topbar bell polls every 60 seconds with cleanup, shows unread count, opens a dropdown list, and marks items read on click before navigating.

---

## Timetable & Student Requests

### A. Timetable
- **Goal:** Provide clash-free weekly class schedules and quick daily visibility.
- **Model (`TimetableEntry`):** `department`, `semester` (`1–8`), `day` (`Mon–Sat`), `startTime` & `endTime` (`HH:MM`), `subject` (ref `Subject`), `room`. Server rejects `endTime <= startTime` and overlapping intervals on the same `department`, `semester`, and `day`.
- **Role Rules & UI:** Admins perform full CRUD; faculty and students read schedules (`GET /api/timetable`). Students see a weekly grid for their department/semester, faculty see slots for their assigned subjects, and both see a **Today's classes** card on the dashboard.

### B. Student Requests (Leave, Re-evaluation, Bonafide)
- **Goal:** Track student administrative and academic requests with transparent status and remarks.
- **Model (`Request`):** `student` (ref `Student`), `type` (`leave | reevaluation | bonafide`), `subject` (ref `Subject`, required only for `reevaluation`), `fromDate` & `toDate` (required only for `leave`), `reason`, `status` (`pending | approved | rejected`), `remarks`, `decidedBy`, `decidedAt`.
- **Role & Ownership Rules:** Students create, edit, and cancel only their own `pending` requests (edits blocked after a decision). Admins decide all requests; faculty can decide only `reevaluation` requests for subjects assigned to them. Rejecting requires non-empty `remarks`, and decisions notify the student.

