# Campus360 — College Academic and Examination Management System

A full-stack MERN (MongoDB Atlas, Express.js, React, Node.js) web application for managing students, departments, faculty, subjects, attendance, examinations, marks/grades, and notices with JWT authentication and role-based access control.

## Tech Stack

- **Frontend:** React (Vite, JavaScript), React Router DOM, Axios, plain responsive CSS
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, CORS, `dotenv`
- **Database:** MongoDB Atlas

## Project Structure

```text
Campus360/
├── client/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── components/ (Navbar, NotificationBell, EmptyState, ProtectedRoute, StudentForm, StudentTable, SubjectForm, SubjectTable, ExamForm)
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/ (Dashboard, Login, Register, Students, Subjects, Assignments, Timetable, Requests, Attendance, Exams, Marks, Departments, Faculty, Notices, Users, Tools, Profile, NotFound)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── theme.css
│   │   └── main.jsx
│   └── package.json
└── server/
    ├── config/db.js
    ├── controllers/
    ├── middleware/auth.js
    ├── models/
    ├── routes/
    ├── seedAdmin.js
    ├── seedDemo.js
    ├── server.js
    └── package.json
```

## Setup & Installation

### 1. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment Variables

Create `server/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret_key
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed Demo Data (Optional, Recommended for Testing)

```bash
cd server
npm run seed:demo
```

Or seed only the default Admin user:

```bash
cd server
npm run seed:admin
```

### 4. Run the Application

Start the backend in one terminal:

```bash
cd server
npm run dev
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Open http://localhost:5173/ in your browser.

## Demo Login Credentials (after `npm run seed:demo`)

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@campus360.edu` | `admin123` | Full access to all modules and user management |
| **Faculty** | `meera@campus360.edu` | `password123` | View students, mark attendance, enter marks, post notices |
| **Student** | `aarav@campus360.edu` | `password123` | Full attendance, marks, and reviewed assignment sample |
| **Student** | `priya@campus360.edu` | `password123` | Includes a `< 75%` low-attendance warning + unread notification |
| **Student** | `rohan@campus360.edu` | `password123` | Attendance only (no marks yet) |
| **Student** | `sneha@campus360.edu` | `password123` | Brand-new student state (no attendance or marks yet) |

## Features & Role Permissions

| Module | Endpoints | Admin | Faculty | Student |
|---|---|---|---|---|
| **Auth & Profile** | `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/change-password`, `/api/auth/users` | Manage users, profile, password | Profile, change password | Direct student signup, profile, change password |
| **Students** | `/api/students` | Full CRUD | Read | Read own profile |
| **Departments** | `/api/departments` | Full CRUD | Read | Read |
| **Faculty** | `/api/faculty` | Full CRUD | — | — |
| **Subjects** | `/api/subjects` | Full CRUD | Read | Read |
| **Timetable** | `/api/timetable` | Full CRUD (overlap-checked) | Read weekly grid & today's classes | Read own dept/semester grid & today's classes |
| **Assignments & Submissions** | `/api/assignments`, `/api/assignments/:id/submit`, `/api/assignments/:id/submissions`, `/api/assignments/submissions/:submissionId/review` | View all assignments & submissions | Create, edit, delete & review for own subjects | View own class assignments, submit/resubmit, view remarks |
| **Requests** | `/api/requests`, `/api/requests/:id/decide` | View & decide all requests | View & decide assigned re-evaluation requests | Create, edit/cancel while pending, view own |
| **Attendance** | `/api/attendance` | Mark, edit, view summaries | Mark, edit & view for own subjects | View own attendance (`< 75%` flagged) |
| **Exams** | `/api/exams` | Full CRUD | Read | Read |
| **Marks & Grades** | `/api/marks` | Enter/edit marks, view results | Enter/edit & view for own subjects | View own results, SGPA & printable report card |
| **Notices** | `/api/notices` | Create, edit, delete, read | Create, edit, delete, read | Read relevant notices |
| **Notifications** | `/api/notifications`, `/api/notifications/:id/read`, `/api/notifications/read-all` | Read & mark own notifications read | Read & mark own notifications read | Read & mark own notifications read |
| **Student Tools** | `/tools` (client-side) | — | — | 75% Attendance calculator & SGPA calculator |

### Grading Scale (`server/controllers/marksController.js`)

| Percentage | Grade | Grade Points |
|---|---|---|
| `>= 90%` | `O` | `10` |
| `>= 80%` | `A` | `9` |
| `>= 70%` | `B` | `8` |
| `>= 60%` | `C` | `7` |
| `>= 50%` | `D` | `6` |
| `< 50%` | `F` | `0` |
