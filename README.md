# HirePulse

A full-stack Placement & Applicant Tracking System (ATS) with resume-to-job matching.
Students upload a PDF resume and see a transparent match score and skill-gap report for every job.
Recruiters filter candidates in SQL, move them through a hiring pipeline, export CSVs and view funnel analytics.

## Tech stack

| Layer | Tools |
|---|---|
| Client | React (Vite), Tailwind CSS, React Router, Axios, Recharts |
| Server | Node.js, Express.js, JWT, bcryptjs, Zod, Multer, pdf-parse, Helmet |
| Database | MySQL 8 (normalized, foreign keys, indexes) |
| AI (optional) | Gemini API for resume parsing, with an automatic keyword fallback |
| Tests | Vitest (match scoring, keyword extraction, status machine) |

## Features

- **Roles:** STUDENT, RECRUITER, ADMIN with role-protected routes
- **Resume parsing:** PDF upload, text extraction, skill and experience detection (Gemini structured JSON, or keyword matching when no API key is set)
- **Transparent match score:** required skills 70, nice-to-have 20, experience 10, rescaled to 100 when a part does not apply. The full breakdown and the missing-skill gap report are returned with every score
- **Eligibility rules:** minimum CGPA blocks applications
- **Recruiter pipeline:** server-side SQL filtering (CGPA, branch, skills, score, status), bulk status updates, CSV export of shortlisted candidates (with spreadsheet formula-injection protection)
- **Status machine:** `APPLIED -> SHORTLISTED -> INTERVIEW -> OFFERED`, with `REJECTED` allowed before an offer. Every change is stored in a history table
- **Analytics:** hiring funnel, score distribution and most common missing skills
- **Security:** JWT auth, bcrypt password hashing, Zod validation, centralized error handling, ownership checks (recruiters manage only their own jobs)

## Screenshots

![Job match and skill gap](docs/jobs.png)
![Recruiter candidates](docs/candidates.png)
![Hiring analytics](docs/analytics.png)

## ER diagram

```mermaid
erDiagram
    users ||--o| student_profiles : "has one"
    users ||--o{ jobs : "posts"
    student_profiles ||--o{ student_skills : "has"
    skills ||--o{ student_skills : "listed in"
    jobs ||--o{ job_skills : "requires"
    skills ||--o{ job_skills : "listed in"
    jobs ||--o{ applications : "receives"
    student_profiles ||--o{ applications : "submits"
    applications ||--o{ application_status_history : "logs"
    users ||--o{ application_status_history : "changes"

    users {
        int id PK
        string name
        string email UK
        string password_hash
        enum role "STUDENT, RECRUITER, ADMIN"
    }
    student_profiles {
        int id PK
        int user_id FK
        decimal cgpa
        string branch
        int graduation_year
        decimal experience_years
        string resume_path
    }
    skills {
        int id PK
        string name UK
    }
    student_skills {
        int student_id PK, FK
        int skill_id PK, FK
    }
    jobs {
        int id PK
        int recruiter_id FK
        string title
        string company
        decimal min_cgpa
        decimal min_experience
        enum status "OPEN, CLOSED"
    }
    job_skills {
        int job_id PK, FK
        int skill_id PK, FK
        bool is_required
    }
    applications {
        int id PK
        int job_id FK
        int student_id FK
        enum status
        decimal match_score
        json matched_skills
        json missing_skills
    }
    application_status_history {
        int id PK
        int application_id FK
        string from_status
        string to_status
        int changed_by FK
        timestamp changed_at
    }
```

Design notes:

- Skills live in their own table with junction tables (3NF), so recruiter skill filtering is an indexed SQL query.
- `UNIQUE (job_id, student_id)` prevents duplicate applications at the database level.
- The composite index `(job_id, match_score)` speeds up "top candidates for this job" queries.
- `application_status_history` is the source for the funnel chart.

## Getting started

Requirements: Node.js 18+, MySQL 8.

```bash
# 1. Database
mysql -u root -p < server/sql/schema.sql

# 2. Server
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
# edit .env: DB_PASSWORD, JWT_SECRET (long random string), optional GEMINI_API_KEY
npm run dev               # http://localhost:5000

# 3. Client (new terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

Run the unit tests:

```bash
cd server
npm test
```

## API overview

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public | Sign up and log in |
| GET | `/api/auth/me` | any | Current user |
| PUT/GET | `/api/students/profile` | student | Save and read profile |
| POST | `/api/students/resume` | student | Upload and parse PDF resume |
| GET | `/api/jobs` | any | Open jobs (students also get match score and gaps) |
| POST | `/api/jobs` | recruiter | Post a job with skills |
| GET | `/api/jobs/:id/match` | student | Full score breakdown for one job |
| POST | `/api/jobs/:id/apply` | student | Apply |
| GET | `/api/applications/job/:jobId` | recruiter | Filter candidates (SQL) |
| GET | `/api/applications/job/:jobId/export` | recruiter | CSV export |
| PATCH | `/api/applications/:id/status`, `/bulk-status` | recruiter | Move candidates through the pipeline |
| GET | `/api/analytics/overview`, `/job/:jobId` | recruiter | Funnel and score analytics |

## Project structure

```
server/  sql/ (schema) | src/ (config, middleware, validators, routes, controllers, services) | tests/
client/  src/ (api, context, components, pages/student, pages/recruiter)
```
Built by Kanha Dhangar.
