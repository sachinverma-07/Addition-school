# School Admission Management System

A modern and secure web-based School Admission Management System designed to simplify the student admission process through a centralized digital platform.

## Overview

This project provides a digital solution for managing school admissions, student applications, employee activities, and admission status tracking.

The platform supports three types of users:

- **Administrator:** Manages admission applications, students, employees, reports, and system settings.
- **Teacher / Employee:** Submits admission applications and tracks their submitted records.
- **Public Applicant:** Fills out admission forms and checks application status without login.

## Features

### Admin Dashboard
- Secure administrator login.
- Manage admission applications.
- Approve, reject, review, and waitlist applications.
- Manage student records.
- Manage employee accounts.
- Manage academic sessions and classes.
- View uploaded documents.
- Generate and export reports.
- Monitor administrative activities.

### Employee Dashboard
- Employee ID-based login.
- Submit student admission applications.
- View personally submitted applications.
- Upload supporting documents.
- Track application status.
- Separate employee dashboard with restricted permissions.

### Public Admission Portal
- No-login admission application.
- Guided multi-step admission form.
- Form validation.
- Document uploads.
- Automatic application number generation.
- Application status tracking using application number and date of birth.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend |
| Vite | Development and build |
| Tailwind CSS | UI styling |
| Supabase | Backend |
| PostgreSQL | Database |
| Supabase Auth | Authentication |
| Row-Level Security | Data protection |
| Supabase Storage | Document management |
| Edge Functions | Server-side operations |

## Security

- Role-based access control.
- Database-level Row-Level Security.
- Restricted employee permissions.
- Private document storage.
- Protected administrative operations.
- Secure application status tracking.

## Application Modules

1. Administrator Authentication
2. Employee Authentication
3. Admin Dashboard
4. Employee Dashboard
5. Public Admission Form
6. Application Tracking
7. Student Management
8. Employee Management
9. Document Management
10. Reports and Analytics

## Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the project:

```bash
cd school-admission-system
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## Project Structure

```text
school-admission-system/
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── layouts/
│   ├── services/
│   ├── hooks/
│   └── utils/
├── supabase/
│   ├── migrations/
│   └── functions/
├── package.json
├── vite.config.js
└── README.md
```

## Project Goal

To make the school admission process simpler, faster, more transparent, and secure by reducing manual work and providing a centralized digital admission management platform.

## License

This project is available for educational and development purposes.

---

**School Admission Management System**  
*Simplifying Admissions Through Technology.*
